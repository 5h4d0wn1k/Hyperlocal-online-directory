import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdCampaign,
  BusinessListing,
  FeatureKey,
  InquiryThread,
  JobPost,
  KycRequest,
  LicenseKey,
  ManagedUser,
  NewsArticle,
  PlanKey,
  PlanTier,
  PropertyListing,
  SearchKeywordLog,
  ServiceReminder,
  WhiteLabelTenant,
} from './src/types/directory';
import {
  aggregateTopKeywords,
  formatIsoDate,
  isSafeHttpUrl,
  normalizeDomain,
  validateDomainName,
} from './src/utils/domain';
import { DirectoryStore } from './server/store';
import { verifyCustomDomainDns } from './server/dns';
import { dispatchMessageViaGateway, getGatewayStatus } from './server/messaging';

export function createApp(store = new DirectoryStore()) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Baseline security headers (no wildcard CORS)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // ---------------------------------------------------------------------------
  // Health & Bootstrap
  // ---------------------------------------------------------------------------
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      timestamp: new Date().toISOString(),
      gatewayStatus: getGatewayStatus(),
      counts: {
        businesses: store.getState().businesses.length,
        jobs: store.getState().jobs.length,
        properties: store.getState().properties.length,
        inquiries: store.getState().inquiries.length,
        reminders: store.getState().reminders.length,
      },
    });
  });

  app.get('/api/bootstrap', (_req: Request, res: Response) => {
    const state = store.getState();
    res.json({
      state,
      gatewayStatus: getGatewayStatus(),
      analytics: {
        topKeywords: aggregateTopKeywords(state.searchLogs, 6),
        totalBusinesses: state.businesses.length,
        verifiedBusinesses: state.businesses.filter((b) => b.verified).length,
        liveMicrosites: state.businesses.filter((b) => b.websiteEnabled).length,
        openInquiries: state.inquiries.filter((i) => i.status !== 'resolved').length,
        deliveredReceipts: state.deliveryReceipts.length,
      },
    });
  });

  // ---------------------------------------------------------------------------
  // Businesses & Customer Reviews
  // ---------------------------------------------------------------------------
  app.post('/api/businesses', (req: Request, res: Response) => {
    const body = req.body as Partial<BusinessListing>;
    if (
      !body ||
      typeof body.businessName !== 'string' ||
      body.businessName.trim().length < 2 ||
      typeof body.city !== 'string' ||
      body.city.trim().length < 2 ||
      typeof body.mobile !== 'string' ||
      body.mobile.replace(/\D/g, '').length < 7
    ) {
      res.status(400).json({ error: 'Valid businessName, city, and mobile are required.' });
      return;
    }
    const cleanPhotos = Array.isArray(body.photos)
      ? body.photos.filter((p): p is string => typeof p === 'string' && isSafeHttpUrl(p)).slice(0, 8)
      : [];
    const safeBigPhoto =
      typeof body.bigPhotoUrl === 'string' && isSafeHttpUrl(body.bigPhotoUrl)
        ? body.bigPhotoUrl
        : '/src/assets/images/hero_business_district_1796622295162.jpg';
    const safeVideo =
      typeof body.videoUrl === 'string' && isSafeHttpUrl(body.videoUrl) ? body.videoUrl : '';
    const now = new Date().toISOString();
    const record: BusinessListing = {
      id: typeof body.id === 'string' && body.id.trim() ? body.id.trim().slice(0, 64) : `biz_${Date.now()}`,
      ownerId: typeof body.ownerId === 'string' ? body.ownerId.slice(0, 64) : store.getState().userProfile.uid,
      businessName: body.businessName.trim().slice(0, 120),
      businessType: body.businessType || 'Service',
      category: String(body.category || 'Home & Local Services').slice(0, 60),
      subCategory: String(body.subCategory || 'General').slice(0, 60),
      ownerName: String(body.ownerName || 'Owner').slice(0, 100),
      address: String(body.address || body.city).slice(0, 240),
      village: typeof body.village === 'string' ? body.village.slice(0, 80) : '',
      city: body.city.trim().slice(0, 80),
      state: String(body.state || 'Maharashtra').slice(0, 80),
      mobile: body.mobile.trim().slice(0, 24),
      alternateNo: typeof body.alternateNo === 'string' ? body.alternateNo.slice(0, 24) : '',
      whatsappNo: String(body.whatsappNo || body.mobile).trim().slice(0, 24),
      details: String(body.details || '').slice(0, 2000),
      services: Array.isArray(body.services) ? body.services.map(String).slice(0, 12) : [],
      experienceStartYear: Number(body.experienceStartYear) || 2020,
      openTime: String(body.openTime || '09:30 AM').slice(0, 16),
      closeTime: String(body.closeTime || '08:30 PM').slice(0, 16),
      bigPhotoUrl: safeBigPhoto,
      photos: cleanPhotos.length > 0 ? cleanPhotos : [safeBigPhoto],
      videoUrl: safeVideo,
      verified: Boolean(body.verified),
      tier: body.tier || 'Standard',
      customDomain:
        typeof body.customDomain === 'string' && validateDomainName(body.customDomain)
          ? normalizeDomain(body.customDomain)
          : '',
      domainVerified: Boolean(body.domainVerified),
      websiteEnabled: Boolean(body.websiteEnabled),
      websiteTagline: typeof body.websiteTagline === 'string' ? body.websiteTagline.slice(0, 180) : '',
      websiteTheme: typeof body.websiteTheme === 'string' ? body.websiteTheme.slice(0, 40) : '',
      status: body.status || 'active',
      reviews: Array.isArray(body.reviews) ? body.reviews : undefined,
      createdAt: typeof body.createdAt === 'string' ? body.createdAt : now,
      updatedAt: now,
    };
    const saved = store.upsertBusiness(record);
    res.status(201).json({ business: saved });
  });

  app.put('/api/businesses/:id', (req: Request, res: Response) => {
    const id = String(req.params.id || '').slice(0, 64);
    const existing = store.getState().businesses.find((b) => b.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Business not found.' });
      return;
    }
    const body = req.body as Partial<BusinessListing>;
    const updated: BusinessListing = {
      ...existing,
      ...body,
      id,
      customDomain:
        typeof body.customDomain === 'string'
          ? body.customDomain.trim() === ''
            ? ''
            : validateDomainName(body.customDomain)
              ? normalizeDomain(body.customDomain)
              : existing.customDomain
          : existing.customDomain,
      updatedAt: new Date().toISOString(),
    };
    const saved = store.upsertBusiness(updated);
    res.json({ business: saved });
  });

  app.delete('/api/businesses/:id', (req: Request, res: Response) => {
    const ok = store.deleteBusiness(String(req.params.id || ''));
    if (!ok) {
      res.status(404).json({ error: 'Business not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/businesses/bulk', (req: Request, res: Response) => {
    const rows = Array.isArray(req.body?.rows) ? (req.body.rows as BusinessListing[]) : [];
    if (rows.length === 0) {
      res.status(400).json({ error: 'No rows provided for bulk import.' });
      return;
    }
    const imported = store.bulkImportBusinesses(rows);
    res.status(201).json({ importedCount: imported.length, businesses: imported });
  });

  app.post('/api/businesses/:id/reviews', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const authorName = String(req.body?.authorName || '').trim();
    const rating = Number(req.body?.rating);
    const comment = String(req.body?.comment || '').trim();
    if (authorName.length < 2 || !Number.isFinite(rating) || rating < 1 || rating > 5 || comment.length < 4) {
      res.status(400).json({ error: 'Provide your name, rating (1-5), and a short review comment.' });
      return;
    }
    const review = store.addBusinessReview(id, { authorName, rating, comment });
    if (!review) {
      res.status(404).json({ error: 'Business not found.' });
      return;
    }
    res.status(201).json({ review });
  });

  // ---------------------------------------------------------------------------
  // Jobs
  // ---------------------------------------------------------------------------
  app.post('/api/jobs', (req: Request, res: Response) => {
    const job = req.body as JobPost;
    if (!job?.title || !job?.company || !job?.contactPhone) {
      res.status(400).json({ error: 'Title, company, and contactPhone are required.' });
      return;
    }
    res.status(201).json({ job: store.addJob(job) });
  });

  app.patch('/api/jobs/:id/toggle', (req: Request, res: Response) => {
    const job = store.toggleJobStatus(String(req.params.id || ''));
    if (!job) {
      res.status(404).json({ error: 'Job not found.' });
      return;
    }
    res.json({ job });
  });

  app.delete('/api/jobs/:id', (req: Request, res: Response) => {
    const ok = store.deleteJob(String(req.params.id || ''));
    if (!ok) {
      res.status(404).json({ error: 'Job not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // Properties & PG / Hostel
  // ---------------------------------------------------------------------------
  app.post('/api/properties', (req: Request, res: Response) => {
    const prop = req.body as PropertyListing;
    if (!prop?.title || !prop?.city || !prop?.contactPhone) {
      res.status(400).json({ error: 'Title, city, and contactPhone are required.' });
      return;
    }
    res.status(201).json({ property: store.addProperty(prop) });
  });

  app.patch('/api/properties/:id/verify', (req: Request, res: Response) => {
    const prop = store.toggleVerifyProperty(String(req.params.id || ''));
    if (!prop) {
      res.status(404).json({ error: 'Property not found.' });
      return;
    }
    res.json({ property: prop });
  });

  app.delete('/api/properties/:id', (req: Request, res: Response) => {
    const ok = store.deleteProperty(String(req.params.id || ''));
    if (!ok) {
      res.status(404).json({ error: 'Property not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // News & Ads
  // ---------------------------------------------------------------------------
  app.post('/api/news', (req: Request, res: Response) => {
    const article = req.body as NewsArticle;
    if (!article?.headline || !article?.body) {
      res.status(400).json({ error: 'Headline and body are required.' });
      return;
    }
    res.status(201).json({ article: store.addNews(article) });
  });

  app.delete('/api/news/:id', (req: Request, res: Response) => {
    const ok = store.deleteNews(String(req.params.id || ''));
    if (!ok) {
      res.status(404).json({ error: 'News item not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/ads', (req: Request, res: Response) => {
    const ad = req.body as AdCampaign;
    if (!ad?.title || !ad?.subtitle) {
      res.status(400).json({ error: 'Ad title and subtitle are required.' });
      return;
    }
    res.status(201).json({ ad: store.addAd(ad) });
  });

  app.patch('/api/ads/:id/toggle', (req: Request, res: Response) => {
    const ad = store.toggleAd(String(req.params.id || ''));
    if (!ad) {
      res.status(404).json({ error: 'Ad not found.' });
      return;
    }
    res.json({ ad });
  });

  app.post('/api/ads/:id/click', (req: Request, res: Response) => {
    const ad = store.incrementAdClick(String(req.params.id || ''));
    if (!ad) {
      res.status(404).json({ error: 'Ad not found.' });
      return;
    }
    res.json({ ad });
  });

  // ---------------------------------------------------------------------------
  // Service Reminders & Live/Sandbox WhatsApp/SMS Messaging API
  // ---------------------------------------------------------------------------
  app.post('/api/reminders', (req: Request, res: Response) => {
    const rem = req.body as ServiceReminder;
    if (!rem?.customerName || !rem?.customerPhone || !rem?.serviceType) {
      res.status(400).json({ error: 'Customer name, phone, and service type are required.' });
      return;
    }
    res.status(201).json({ reminder: store.addReminder(rem) });
  });

  app.patch('/api/reminders/:id/complete', (req: Request, res: Response) => {
    const rem = store.completeReminder(String(req.params.id || ''));
    if (!rem) {
      res.status(404).json({ error: 'Reminder not found.' });
      return;
    }
    res.json({ reminder: rem });
  });

  app.delete('/api/reminders/:id', (req: Request, res: Response) => {
    const ok = store.deleteReminder(String(req.params.id || ''));
    if (!ok) {
      res.status(404).json({ error: 'Reminder not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/messaging/dispatch/:reminderId', async (req: Request, res: Response) => {
    const reminderId = String(req.params.reminderId || '');
    const state = store.getState();
    const target = state.reminders.find((r) => r.id === reminderId);
    if (!target) {
      res.status(404).json({ error: 'Reminder not found.' });
      return;
    }
    if (state.userProfile.whatsappBalance < 1) {
      res.status(400).json({ error: 'Insufficient WhatsApp message balance.' });
      return;
    }
    const receipt = await dispatchMessageViaGateway({
      recipientName: target.customerName,
      recipientPhone: target.customerPhone,
      channel: target.channel,
      message: target.message,
      apiSettings: state.apiSettings,
      creditsDeducted: 1,
    });
    const result = store.recordSingleReminderDispatch(reminderId, receipt);
    res.json({ ...result, receipt });
  });

  app.post('/api/messaging/bulk-dispatch', async (_req: Request, res: Response) => {
    const state = store.getState();
    const plan = store.planBulkDispatch();
    if (plan.dispatchable === 0) {
      res.json({ dispatched: 0, shortfall: plan.shortfall, balance: state.userProfile.whatsappBalance });
      return;
    }
    const first = plan.scheduled[0];
    const receipt = await dispatchMessageViaGateway({
      recipientName: `${plan.dispatchable} Scheduled Customers`,
      recipientPhone: first.customerPhone,
      channel: first.channel,
      message: first.message,
      apiSettings: state.apiSettings,
      creditsDeducted: plan.dispatchable,
      summaryPrefix: `Bulk dispatched ${plan.dispatchable} due service reminder${plan.dispatchable === 1 ? '' : 's'}`,
    });
    const commit = store.commitBulkDispatch(
      plan.scheduled.map((r) => r.id),
      receipt,
    );
    res.json({
      dispatched: commit.dispatched,
      shortfall: plan.shortfall,
      balance: commit.balance,
      receipt,
      reminders: store.getState().reminders,
    });
  });

  app.post('/api/messaging/test', async (req: Request, res: Response) => {
    const phone = String(req.body?.phone || store.getState().userProfile.phone || '+91 98234 55110');
    const channel = (req.body?.channel as ServiceReminder['channel']) || 'whatsapp_api';
    const receipt = await dispatchMessageViaGateway({
      recipientName: 'Gateway Diagnostic Test',
      recipientPhone: phone,
      channel,
      message: 'BazaarGrid API gateway connectivity check succeeded.',
      apiSettings: store.getState().apiSettings,
      creditsDeducted: 0,
      summaryPrefix: `Gateway health ping verified for ${phone}`,
    });
    store.recordGatewayTestReceipt(receipt);
    res.json({ ok: true, receipt, gatewayStatus: getGatewayStatus() });
  });

  app.post('/api/messaging/topup', (req: Request, res: Response) => {
    const amount = Number(req.body?.amount || 250);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) {
      res.status(400).json({ error: 'Invalid credit top-up amount.' });
      return;
    }
    const balance = store.topUpWhatsappBalance(amount);
    res.json({ balance });
  });

  // ---------------------------------------------------------------------------
  // Inquiries, Chat, Applications & Support Tickets
  // ---------------------------------------------------------------------------
  app.post('/api/inquiries', (req: Request, res: Response) => {
    const { type, targetId, targetName, customerName, customerPhone, text } = req.body as {
      type?: InquiryThread['type'];
      targetId?: string;
      targetName?: string;
      customerName?: string;
      customerPhone?: string;
      text?: string;
    };
    if (!type || !targetName || !customerName || !customerPhone || !text) {
      res.status(400).json({ error: 'Missing required inquiry fields.' });
      return;
    }
    const thread = store.upsertInquiry({
      type,
      targetId: targetId || 'general',
      targetName,
      customerName,
      customerPhone,
      text,
    });
    res.status(201).json({ thread });
  });

  app.post('/api/inquiries/:id/reply', (req: Request, res: Response) => {
    const text = String(req.body?.text || '').trim();
    const responderName = typeof req.body?.responderName === 'string' ? req.body.responderName : undefined;
    if (!text) {
      res.status(400).json({ error: 'Reply text is required.' });
      return;
    }
    const thread = store.replyInquiry(String(req.params.id || ''), text, responderName);
    if (!thread) {
      res.status(404).json({ error: 'Inquiry thread not found.' });
      return;
    }
    res.json({ thread });
  });

  app.patch('/api/inquiries/:id/resolve', (req: Request, res: Response) => {
    const thread = store.resolveInquiry(String(req.params.id || ''));
    if (!thread) {
      res.status(404).json({ error: 'Inquiry thread not found.' });
      return;
    }
    res.json({ thread });
  });

  // ---------------------------------------------------------------------------
  // KYC, Search Logs, License Keys, White Labels, Team Users & Config
  // ---------------------------------------------------------------------------
  app.post('/api/kyc', (req: Request, res: Response) => {
    const kyc = req.body as KycRequest;
    if (!kyc?.businessId || !kyc?.documentNumber) {
      res.status(400).json({ error: 'Business ID and document number are required.' });
      return;
    }
    res.status(201).json({ kyc: store.submitKyc(kyc) });
  });

  app.patch('/api/kyc/:id/decide', (req: Request, res: Response) => {
    const status = req.body?.status;
    if (status !== 'verified' && status !== 'rejected') {
      res.status(400).json({ error: 'Decision must be verified or rejected.' });
      return;
    }
    const kyc = store.decideKyc(String(req.params.id || ''), status);
    if (!kyc) {
      res.status(404).json({ error: 'KYC request not found.' });
      return;
    }
    res.json({ kyc, businesses: store.getState().businesses });
  });

  app.post('/api/search-logs', (req: Request, res: Response) => {
    const keyword = String(req.body?.keyword || '').trim();
    const vertical = (req.body?.vertical || 'directory') as SearchKeywordLog['vertical'];
    const cityFilter = String(req.body?.cityFilter || 'All');
    const resultCount = Number(req.body?.resultCount || 0);
    if (!keyword) {
      res.status(400).json({ error: 'Search keyword is required.' });
      return;
    }
    const entry = store.addSearchLog({ keyword, vertical, cityFilter, resultCount });
    res.status(201).json({ log: entry });
  });

  app.post('/api/license-keys', (req: Request, res: Response) => {
    const key = req.body as LicenseKey;
    if (!key?.keyCode || !key?.planTier) {
      res.status(400).json({ error: 'Key code and plan tier are required.' });
      return;
    }
    res.status(201).json({ key: store.addLicenseKey(key) });
  });

  app.patch('/api/license-keys/:id/revoke', (req: Request, res: Response) => {
    const key = store.revokeLicenseKey(String(req.params.id || ''));
    if (!key) {
      res.status(404).json({ error: 'License key not found.' });
      return;
    }
    res.json({ key });
  });

  app.post('/api/license-keys/redeem', (req: Request, res: Response) => {
    const code = String(req.body?.code || '');
    const result = store.redeemLicenseKey(code);
    res.status(result.ok ? 200 : 400).json(result);
  });

  app.post('/api/white-labels', (req: Request, res: Response) => {
    const tenant = req.body as WhiteLabelTenant;
    if (!tenant?.brandName || !tenant?.domain) {
      res.status(400).json({ error: 'Brand name and domain are required.' });
      return;
    }
    res.status(201).json({ tenant: store.createWhiteLabel(tenant) });
  });

  app.patch('/api/white-labels/:id/activate', (req: Request, res: Response) => {
    const tenant = store.activateWhiteLabel(String(req.params.id || ''));
    if (!tenant) {
      res.status(404).json({ error: 'White-label tenant not found.' });
      return;
    }
    res.json({ tenant });
  });

  app.get('/api/whitelabel/:id/manifest.json', (req: Request, res: Response) => {
    const tenant = store.getState().whiteLabels.find((w) => w.id === req.params.id);
    if (!tenant) {
      res.status(404).json({ error: 'White-label tenant not found.' });
      return;
    }
    res.setHeader('Content-Disposition', `attachment; filename="${tenant.id}-app-config.json"`);
    res.json({
      schema: 'bazaargrid-mobile-wrapper/v1',
      generatedAt: new Date().toISOString(),
      brandName: tenant.brandName,
      portalDomain: tenant.domain,
      themeColor: tenant.accentHex,
      supportPhone: tenant.supportPhone,
      platforms: {
        webView: { entryUrl: tenant.webviewUrl || `https://${tenant.domain}` },
        android: {
          applicationId: tenant.androidPackageId,
          minSdk: 24,
          targetSdk: 35,
          deepLinkHost: tenant.domain,
        },
        ios: {
          bundleIdentifier: tenant.iosBundleId,
          minimumOsVersion: '15.0',
          associatedDomain: `applinks:${tenant.domain}`,
        },
      },
    });
  });

  app.post('/api/users', (req: Request, res: Response) => {
    const user = req.body as ManagedUser;
    if (!user?.displayName || !user?.email) {
      res.status(400).json({ error: 'Display name and email are required.' });
      return;
    }
    res.status(201).json({ user: store.addManagedUser(user) });
  });

  app.patch('/api/users/:id', (req: Request, res: Response) => {
    const updated = store.updateManagedUser(String(req.params.id || ''), req.body as Partial<ManagedUser>);
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: updated });
  });

  app.patch('/api/feature-locks/:key', (req: Request, res: Response) => {
    const key = String(req.params.key || '') as FeatureKey;
    const updated = store.updateFeatureLock(key, {
      ...(typeof req.body?.globallyLocked === 'boolean' ? { globallyLocked: req.body.globallyLocked } : {}),
      ...(typeof req.body?.minPlan === 'string' ? { minPlan: req.body.minPlan as PlanTier } : {}),
    });
    if (!updated) {
      res.status(404).json({ error: 'Feature key not found.' });
      return;
    }
    res.json({ lock: updated });
  });

  app.put('/api/api-settings', (req: Request, res: Response) => {
    const settings = store.updateApiSettings({
      whatsappProvider: String(req.body?.whatsappProvider || ''),
      whatsappEndpoint: String(req.body?.whatsappEndpoint || ''),
      smsProvider: String(req.body?.smsProvider || ''),
      smsSenderId: String(req.body?.smsSenderId || 'BZRGRD'),
    });
    res.json({ apiSettings: settings });
  });

  app.put('/api/profile', (req: Request, res: Response) => {
    const profile = store.updateProfile({
      ...(typeof req.body?.displayName === 'string' ? { displayName: req.body.displayName } : {}),
      ...(typeof req.body?.phone === 'string' ? { phone: req.body.phone } : {}),
      ...(req.body?.language === 'en' || req.body?.language === 'hi' || req.body?.language === 'mr'
        ? { language: req.body.language }
        : {}),
      ...(typeof req.body?.planTier === 'string' ? { planTier: req.body.planTier as PlanKey } : {}),
    });
    res.json({ userProfile: profile });
  });

  // ---------------------------------------------------------------------------
  // Live Custom Domain DNS Verification
  // ---------------------------------------------------------------------------
  app.post('/api/domains/verify', async (req: Request, res: Response) => {
    const domain = String(req.body?.domain || '');
    const businessId = typeof req.body?.businessId === 'string' ? req.body.businessId : '';
    const result = await verifyCustomDomainDns(domain);
    if (businessId && result.valid && result.resolved) {
      store.markDomainVerified(businessId, true);
    }
    res.json(result);
  });

  // ---------------------------------------------------------------------------
  // Full Database JSON Backup & Reset
  // ---------------------------------------------------------------------------
  app.get('/api/backup/export', (_req: Request, res: Response) => {
    const dateStamp = formatIsoDate();
    res.setHeader('Content-Disposition', `attachment; filename="bazaargrid-backup-${dateStamp}.json"`);
    res.json({
      exportedAt: new Date().toISOString(),
      version: '2.0',
      data: store.getState(),
    });
  });

  app.post('/api/backup/reset', (_req: Request, res: Response) => {
    const state = store.resetState();
    res.json({ ok: true, state });
  });

  return app;
}

async function startServer() {
  const PORT = Number(process.env.PORT || 3000);
  const app = createApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BazaarGrid full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

// Start only when executed directly (allows unit tests to import createApp cleanly)
const isDirectExecution =
  process.argv[1] &&
  (process.argv[1].endsWith('server.ts') || process.argv[1].endsWith('server.js'));

if (isDirectExecution) {
  void startServer();
}
