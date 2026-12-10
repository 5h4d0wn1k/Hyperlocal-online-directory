import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import http from 'node:http';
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
} from './src/types/directory.ts';
import {
  aggregateTopKeywords,
  formatIsoDate,
  isSafeHttpUrl,
  normalizeDomain,
  validateDomainName,
} from './src/utils/domain.ts';
import { DirectoryStore } from './server/store.ts';
import { verifyCustomDomainDns } from './server/dns.ts';
import { dispatchMessageViaGateway, getGatewayStatus } from './server/messaging.ts';
import { buildOrdersCsv, computeRevenueMetrics } from './src/utils/billing.ts';
import {
  buildAssetLinksJson,
  buildPlayStoreTwaManifest,
  buildRobotsTxt,
  buildSitemapXml,
} from './src/utils/seo.ts';
import { computeGrowthMetrics } from './src/utils/growth.ts';
import type {
  BillingCycle,
  BillingItemType,
  BookingStatus,
  DeviceCategory,
  LeadStage,
  PaymentMethod,
  QuoteStatus,
  QuoteUrgency,
} from './src/types/directory.ts';
import { HOME_SERVICE_PACKAGES } from './src/utils/services.ts';
import {
  extractBearerToken,
  revokeSessionToken,
  signSessionToken,
  verifySessionToken,
} from './server/auth.ts';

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
        bookings: (store.getState().serviceBookings || []).length,
        quotes: (store.getState().quoteRequests || []).length,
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
  // Account Authentication (scrypt + HMAC-SHA256 Bearer Tokens)
  // ---------------------------------------------------------------------------
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      displayName?: string;
      email?: string;
      phone?: string;
      password?: string;
    };
    const result = store.registerAccount({
      displayName: String(body.displayName || ''),
      email: String(body.email || ''),
      phone: typeof body.phone === 'string' ? body.phone : undefined,
      password: String(body.password || ''),
    });
    if (!result.ok || !result.userProfile) {
      res.status(400).json({ error: result.error || 'Registration failed.' });
      return;
    }
    const token = signSessionToken({
      uid: result.userProfile.uid,
      email: result.userProfile.email,
      role: result.userProfile.role,
      displayName: result.userProfile.displayName,
      planTier: result.userProfile.planTier,
    });
    res.status(201).json({
      ok: true,
      token,
      userProfile: result.userProfile,
      managedUser: result.managedUser,
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const body = (req.body || {}) as { email?: string; password?: string };
    const result = store.authenticateAccount(String(body.email || ''), String(body.password || ''));
    if (!result.ok || !result.userProfile) {
      res.status(401).json({ error: result.error || 'Invalid email or password.' });
      return;
    }
    const token = signSessionToken({
      uid: result.userProfile.uid,
      email: result.userProfile.email,
      role: result.userProfile.role,
      displayName: result.userProfile.displayName,
      planTier: result.userProfile.planTier,
    });
    res.json({
      ok: true,
      token,
      userProfile: result.userProfile,
    });
  });

  app.get('/api/auth/me', (req: Request, res: Response) => {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const payload = verifySessionToken(token);
    if (!payload) {
      res.status(401).json({ error: 'Session expired or invalid.' });
      return;
    }
    const userProfile = store.getAccountProfileByUid(payload.uid);
    if (!userProfile) {
      res.status(401).json({ error: 'Account no longer active.' });
      return;
    }
    res.json({ ok: true, userProfile });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req.headers.authorization);
    if (token) {
      revokeSessionToken(token);
    }
    res.json({ ok: true });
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

  app.patch('/api/businesses/:id/reviews/:reviewId/reply', (req: Request, res: Response) => {
    const businessId = String(req.params.id || '');
    const reviewId = String(req.params.reviewId || '');
    const replyText = String(req.body?.replyText || '').trim();
    if (replyText.length < 2) {
      res.status(400).json({ error: 'Reply text must be at least 2 characters.' });
      return;
    }
    const review = store.replyToBusinessReview(businessId, reviewId, replyText);
    if (!review) {
      res.status(404).json({ error: 'Business or review not found.' });
      return;
    }
    res.json({ review });
  });

  app.post('/api/businesses/:id/engage', (req: Request, res: Response) => {
    const businessId = String(req.params.id || '');
    const rawMetric = String(req.body?.metric || 'view');
    const metric =
      rawMetric === 'call' || rawMetric === 'whatsapp' ? rawMetric : 'view';
    const business = store.recordBusinessEngagement(businessId, metric);
    if (!business) {
      res.status(404).json({ error: 'Business not found.' });
      return;
    }
    res.json({ business });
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

  app.patch('/api/inquiries/:id/stage', (req: Request, res: Response) => {
    const leadStage = String(req.body?.leadStage || '') as LeadStage;
    const rawDeal = req.body?.dealValueInr;
    const dealValueInr =
      rawDeal !== undefined && rawDeal !== null && rawDeal !== ''
        ? Number(rawDeal)
        : undefined;
    const thread = store.updateInquiryStage(
      String(req.params.id || ''),
      leadStage,
      dealValueInr,
    );
    if (!thread) {
      res.status(400).json({ error: 'Invalid lead stage or inquiry thread not found.' });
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

  app.patch('/api/white-labels/:id', (req: Request, res: Response) => {
    const updated = store.updateWhiteLabel(String(req.params.id || ''), req.body || {});
    if (!updated) {
      res.status(404).json({ error: 'White-label tenant not found.' });
      return;
    }
    res.json({ tenant: updated });
  });

  app.get('/api/whitelabel/:id/twa-manifest.json', (req: Request, res: Response) => {
    const tenant = store.getState().whiteLabels.find((w) => w.id === req.params.id);
    if (!tenant) {
      res.status(404).json({ error: 'White-label tenant not found.' });
      return;
    }
    const hostOrigin =
      process.env.APP_URL || `${req.protocol}://${req.get('host') || tenant.domain}`;
    const twa = buildPlayStoreTwaManifest({
      tenant,
      hostOrigin,
      sha256Fingerprint: tenant.androidSha256Fingerprint,
    });
    res.setHeader('Content-Disposition', `attachment; filename="${tenant.id}-twa-manifest.json"`);
    res.json(twa);
  });

  // ---------------------------------------------------------------------------
  // Website SEO & Google Play Store Digital Asset Links (TWA)
  // ---------------------------------------------------------------------------
  app.get('/.well-known/assetlinks.json', (_req: Request, res: Response) => {
    const state = store.getState();
    const activeTenant =
      state.whiteLabels.find((w) => w.id === state.activeWhiteLabelId) || state.whiteLabels[0];
    const links = buildAssetLinksJson({
      androidPackageId: activeTenant?.androidPackageId || 'com.bazaargrid.directory',
      sha256Fingerprints: activeTenant?.androidSha256Fingerprint
        ? [activeTenant.androidSha256Fingerprint]
        : [],
    });
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.json(links);
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const state = store.getState();
    const origin = process.env.APP_URL || `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const xml = buildSitemapXml({
      origin,
      businesses: state.businesses,
      jobs: state.jobs,
      properties: state.properties,
      news: state.news,
    });
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(xml);
  });

  app.get('/robots.txt', (req: Request, res: Response) => {
    const origin = process.env.APP_URL || `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(buildRobotsTxt(origin));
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

  app.delete('/api/users/:id', (req: Request, res: Response) => {
    const result = store.deleteManagedUser(String(req.params.id || ''));
    if (!result.ok) {
      res.status(result.error === 'User not found.' ? 404 : 400).json({ error: result.error });
      return;
    }
    res.json({ ok: true });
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

  // ---------------------------------------------------------------------------
  // SaaS Monetization, Checkout, Coupons, UPI Verification & Accounting CSV
  // ---------------------------------------------------------------------------
  app.post('/api/billing/quote', (req: Request, res: Response) => {
    const itemType = String(req.body?.itemType || '') as BillingItemType;
    const itemId = String(req.body?.itemId || '');
    const billingCycle = (req.body?.billingCycle as BillingCycle) || 'yearly';
    const couponCode = typeof req.body?.couponCode === 'string' ? req.body.couponCode : undefined;
    const quoted = store.quoteCheckout({ itemType, itemId, billingCycle, couponCode });
    if (!quoted.ok) {
      res.status(400).json({ error: quoted.error });
      return;
    }
    res.json({ item: quoted.item, quote: quoted.quote });
  });

  app.post('/api/billing/checkout', (req: Request, res: Response) => {
    const result = store.createCheckoutOrder({
      itemType: String(req.body?.itemType || '') as BillingItemType,
      itemId: String(req.body?.itemId || ''),
      billingCycle: (req.body?.billingCycle as BillingCycle) || 'yearly',
      couponCode: typeof req.body?.couponCode === 'string' ? req.body.couponCode : undefined,
      paymentMethod: (req.body?.paymentMethod as PaymentMethod) || 'upi_qr',
      paymentReference:
        typeof req.body?.paymentReference === 'string' ? req.body.paymentReference : undefined,
      buyerName: String(req.body?.buyerName || ''),
      buyerPhone: String(req.body?.buyerPhone || ''),
      buyerEmail: typeof req.body?.buyerEmail === 'string' ? req.body.buyerEmail : undefined,
      adTitle: typeof req.body?.adTitle === 'string' ? req.body.adTitle : undefined,
      adSubtitle: typeof req.body?.adSubtitle === 'string' ? req.body.adSubtitle : undefined,
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json(result);
  });

  app.patch('/api/billing/orders/:id/verify', (req: Request, res: Response) => {
    const decision = req.body?.decision;
    if (decision !== 'paid' && decision !== 'rejected') {
      res.status(400).json({ error: 'Decision must be paid or rejected.' });
      return;
    }
    const result = store.verifyBillingOrder(String(req.params.id || ''), decision);
    if (!result.ok) {
      res.status(result.error === 'Order not found.' ? 404 : 400).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  app.post('/api/billing/orders/:id/refund', (req: Request, res: Response) => {
    const reason = typeof req.body?.reason === 'string' ? req.body.reason : undefined;
    const result = store.refundBillingOrder(String(req.params.id || ''), reason);
    if (!result.ok) {
      res.status(result.error === 'Order not found.' ? 404 : 400).json({ error: result.error });
      return;
    }
    res.json(result);
  });

  app.put('/api/billing/settings', (req: Request, res: Response) => {
    const settings = store.updateMonetizationSettings(req.body || {});
    res.json({
      monetizationSettings: {
        ...settings,
        razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
        stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
      },
    });
  });

  app.post('/api/billing/coupons', (req: Request, res: Response) => {
    const discountType = req.body?.discountType === 'flat' ? 'flat' : 'percent';
    const result = store.addCoupon({
      code: String(req.body?.code || ''),
      discountType,
      value: Number(req.body?.value || 0),
      minOrderInr: Number(req.body?.minOrderInr || 0),
      maxUses: Number(req.body?.maxUses || 100),
    });
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ coupon: result.coupon });
  });

  app.patch('/api/billing/coupons/:id/toggle', (req: Request, res: Response) => {
    const coupon = store.toggleCoupon(String(req.params.id || ''));
    if (!coupon) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    res.json({ coupon });
  });

  app.delete('/api/billing/coupons/:id', (req: Request, res: Response) => {
    const ok = store.deleteCoupon(String(req.params.id || ''));
    if (!ok) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/billing/summary', (_req: Request, res: Response) => {
    const state = store.getState();
    res.json({
      metrics: computeRevenueMetrics(state.billingOrders),
      razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    });
  });

  app.get('/api/billing/export-csv', (_req: Request, res: Response) => {
    const csv = buildOrdersCsv(store.getState().billingOrders);
    const dateStamp = formatIsoDate();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="bazaargrid-revenue-${dateStamp}.csv"`);
    res.send(csv);
  });

  // ---------------------------------------------------------------------------
  // Growth, Affiliate Referrals & Multi-Device Traffic Attribution
  // ---------------------------------------------------------------------------
  app.get('/api/growth/analytics', (_req: Request, res: Response) => {
    const state = store.getState();
    res.json({
      metrics: computeGrowthMetrics(
        state.referrals || [],
        state.trafficLogs || [],
        state.billingOrders || [],
        state.businesses || [],
      ),
      referrals: state.referrals || [],
      trafficLogs: state.trafficLogs || [],
    });
  });

  app.post('/api/growth/referrals', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      partnerName?: string;
      partnerPhone?: string;
      city?: string;
      commissionPercent?: number;
      code?: string;
    };
    const result = store.createReferral({
      partnerName: String(body.partnerName || ''),
      partnerPhone: String(body.partnerPhone || ''),
      city: String(body.city || 'All India'),
      commissionPercent: Number(body.commissionPercent || 15),
      code: body.code ? String(body.code) : undefined,
    });
    if (!result.ok || !result.referral) {
      res.status(400).json({ error: result.error || 'Unable to create referral partner.' });
      return;
    }
    res.status(201).json({ referral: result.referral });
  });

  app.patch('/api/growth/referrals/:id/toggle', (req: Request, res: Response) => {
    const referral = store.toggleReferral(String(req.params.id || ''));
    if (!referral) {
      res.status(404).json({ error: 'Referral partner not found.' });
      return;
    }
    res.json({ referral });
  });

  app.delete('/api/growth/referrals/:id', (req: Request, res: Response) => {
    const ok = store.deleteReferral(String(req.params.id || ''));
    if (!ok) {
      res.status(404).json({ error: 'Referral partner not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/growth/visit', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      source?: string;
      medium?: string;
      campaign?: string;
      referralCode?: string;
      device?: DeviceCategory;
      landingView?: string;
    };
    const tracked = store.trackTrafficVisit({
      source: body.source ? String(body.source) : undefined,
      medium: body.medium ? String(body.medium) : undefined,
      campaign: body.campaign ? String(body.campaign) : undefined,
      referralCode: body.referralCode ? String(body.referralCode) : undefined,
      device: body.device,
      landingView: body.landingView ? String(body.landingView) : undefined,
    });
    res.status(201).json(tracked);
  });

  // ---------------------------------------------------------------------------
  // Home Services Rate Card Catalog, Instant Bookings & Sulekha Quotes
  // ---------------------------------------------------------------------------
  app.get('/api/services/catalog', (_req: Request, res: Response) => {
    res.json({ packages: HOME_SERVICE_PACKAGES });
  });

  app.get('/api/bookings', (req: Request, res: Response) => {
    const statusFilter = typeof req.query.status === 'string' ? req.query.status : '';
    const cityFilter = typeof req.query.city === 'string' ? req.query.city.toLowerCase() : '';
    let list = store.getState().serviceBookings || [];
    if (statusFilter && statusFilter !== 'all') {
      list = list.filter((b) => b.status === statusFilter);
    }
    if (cityFilter && cityFilter !== 'all') {
      list = list.filter((b) => b.city.toLowerCase() === cityFilter);
    }
    res.json({ bookings: list });
  });

  app.post('/api/bookings', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      ownerId?: string;
      packageId?: string;
      businessId?: string;
      customerName?: string;
      customerPhone?: string;
      address?: string;
      city?: string;
      scheduledDate?: string;
      timeSlot?: string;
      quantity?: number;
      selectedAddOnIds?: string[];
      paymentMode?: 'pay_after_service' | 'upi_online';
      notes?: string;
    };
    const result = store.createServiceBooking({
      ownerId: body.ownerId,
      packageId: String(body.packageId || ''),
      businessId: body.businessId ? String(body.businessId) : undefined,
      customerName: String(body.customerName || ''),
      customerPhone: String(body.customerPhone || ''),
      address: String(body.address || ''),
      city: String(body.city || ''),
      scheduledDate: String(body.scheduledDate || ''),
      timeSlot: String(body.timeSlot || ''),
      quantity: Number(body.quantity || 1),
      selectedAddOnIds: Array.isArray(body.selectedAddOnIds)
        ? body.selectedAddOnIds.map(String)
        : [],
      paymentMode: body.paymentMode === 'upi_online' ? 'upi_online' : 'pay_after_service',
      notes: body.notes ? String(body.notes) : undefined,
    });
    if (!result.ok || !result.booking) {
      res.status(400).json({ error: result.error || 'Unable to create service booking.' });
      return;
    }
    res.status(201).json({
      ok: true,
      booking: result.booking,
      inquiry: result.inquiry,
    });
  });

  app.patch('/api/bookings/:id/status', (req: Request, res: Response) => {
    const status = String(req.body?.status || '') as BookingStatus;
    const assignedTechnician =
      req.body?.assignedTechnician !== undefined ? String(req.body.assignedTechnician) : undefined;
    const updated = store.updateServiceBookingStatus(
      String(req.params.id || ''),
      status,
      assignedTechnician,
    );
    if (!updated) {
      res.status(400).json({ error: 'Booking not found or invalid booking status.' });
      return;
    }
    res.json({ booking: updated });
  });

  app.get('/api/quotes', (_req: Request, res: Response) => {
    res.json({ quotes: store.getState().quoteRequests || [] });
  });

  app.post('/api/quotes', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      ownerId?: string;
      category?: string;
      subService?: string;
      propertyOrScope?: string;
      budgetBand?: string;
      urgency?: QuoteUrgency;
      city?: string;
      locality?: string;
      customerName?: string;
      customerPhone?: string;
      requirements?: string;
    };
    const result = store.createQuoteRequest({
      ownerId: body.ownerId,
      category: String(body.category || ''),
      subService: String(body.subService || ''),
      propertyOrScope: String(body.propertyOrScope || ''),
      budgetBand: String(body.budgetBand || ''),
      urgency: (body.urgency || 'within_3_days') as QuoteUrgency,
      city: String(body.city || ''),
      locality: body.locality ? String(body.locality) : undefined,
      customerName: String(body.customerName || ''),
      customerPhone: String(body.customerPhone || ''),
      requirements: String(body.requirements || ''),
    });
    if (!result.ok || !result.quote) {
      res.status(400).json({ error: result.error || 'Unable to submit quote request.' });
      return;
    }
    res.status(201).json({
      ok: true,
      quote: result.quote,
      matchedBusinesses: result.matchedBusinesses || [],
      inquiry: result.inquiry,
    });
  });

  app.patch('/api/quotes/:id/status', (req: Request, res: Response) => {
    const status = String(req.body?.status || '') as QuoteStatus;
    const updated = store.updateQuoteRequestStatus(String(req.params.id || ''), status);
    if (!updated) {
      res.status(400).json({ error: 'Quote request not found or invalid quote status.' });
      return;
    }
    res.json({ quote: updated });
  });

  return app;
}

async function startServer() {
  const PORT = Number(process.env.PORT || 3000);
  const app = createApp();
  const httpServer = http.createServer(app);
  const distDir = path.resolve(process.cwd(), 'dist');
  const hasBuiltDist = fs.existsSync(path.join(distDir, 'index.html'));
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.NODE_ENV !== 'development' && hasBuiltDist);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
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

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`BazaarGrid full-stack server running on http://0.0.0.0:${PORT} (${isProd ? 'production' : 'development'})`);
  });
}

// Start only when executed directly (allows unit tests to import createApp cleanly)
const isDirectExecution =
  process.argv[1] &&
  (process.argv[1].endsWith('server.ts') || process.argv[1].endsWith('server.js'));

if (isDirectExecution) {
  startServer().catch((err) => {
    console.error('Fatal server startup error:', err);
    process.exit(1);
  });
}
