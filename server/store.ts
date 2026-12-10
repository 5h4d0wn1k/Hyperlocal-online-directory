import fs from 'node:fs';
import path from 'node:path';
import type {
  ActivityLog,
  AdCampaign,
  BackendState,
  BillingCycle,
  BillingItemType,
  BillingOrder,
  BookingStatus,
  BusinessListing,
  BusinessReview,
  CouponCode,
  DeliveryReceipt,
  DeviceCategory,
  FeatureKey,
  FeatureLockConfig,
  InquiryThread,
  JobPost,
  KycRequest,
  LanguageCode,
  LeadStage,
  LicenseKey,
  ManagedUser,
  MonetizationSettings,
  NewsArticle,
  PaymentMethod,
  PlanKey,
  PlanTier,
  PlatformApiSettings,
  PropertyListing,
  QuoteRequest,
  QuoteStatus,
  QuoteUrgency,
  ReferralPartner,
  SearchKeywordLog,
  ServiceBooking,
  ServiceReminder,
  TrafficVisitLog,
  UserRole,
  WhiteLabelTenant,
} from '../src/types/directory.ts';
import {
  DEFAULT_SERVER_PROFILE,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_ADS,
  INITIAL_API_SETTINGS,
  INITIAL_BILLING_ORDERS,
  INITIAL_BUSINESSES,
  INITIAL_COUPONS,
  INITIAL_DELIVERY_RECEIPTS,
  INITIAL_FEATURE_LOCKS,
  INITIAL_INQUIRIES,
  INITIAL_JOBS,
  INITIAL_KYC_REQUESTS,
  INITIAL_LICENSE_KEYS,
  INITIAL_MANAGED_USERS,
  INITIAL_MONETIZATION_SETTINGS,
  INITIAL_NEWS,
  INITIAL_PROPERTIES,
  INITIAL_QUOTE_REQUESTS,
  INITIAL_REFERRALS,
  INITIAL_REMINDERS,
  INITIAL_SEARCH_LOGS,
  INITIAL_SERVICE_BOOKINGS,
  INITIAL_TRAFFIC_LOGS,
  INITIAL_WHITE_LABELS,
} from '../src/data/seedData.ts';
import {
  calculateBulkReminderDispatch,
  formatIsoDate,
  generateLicenseKey,
  normalizeDomain,
} from '../src/utils/domain.ts';
import { generateReferralCode } from '../src/utils/growth.ts';
import {
  calculateOrderQuote,
  isValidUpiId,
  resolveCatalogItem,
  type OrderQuote,
  type ResolvedCatalogItem,
} from '../src/utils/billing.ts';
import {
  calculateBookingTotal,
  findServicePackage,
  matchBusinessesForQuote,
} from '../src/utils/services.ts';
import {
  hashPassword,
  validateEmailFormat,
  validatePasswordStrength,
  verifyPassword,
} from './auth.ts';

const TIER_TO_PLAN_KEY: Record<PlanTier, PlanKey> = {
  Standard: 'standard',
  Royal: 'royal',
  Premium: 'premium',
  'Super Premium': 'super_premium',
};

export function createSeedState(): BackendState {
  return structuredClone({
    userProfile: DEFAULT_SERVER_PROFILE,
    businesses: INITIAL_BUSINESSES,
    jobs: INITIAL_JOBS,
    properties: INITIAL_PROPERTIES,
    news: INITIAL_NEWS,
    ads: INITIAL_ADS,
    reminders: INITIAL_REMINDERS,
    featureLocks: INITIAL_FEATURE_LOCKS,
    kycRequests: INITIAL_KYC_REQUESTS,
    searchLogs: INITIAL_SEARCH_LOGS,
    licenseKeys: INITIAL_LICENSE_KEYS,
    whiteLabels: INITIAL_WHITE_LABELS,
    activeWhiteLabelId: INITIAL_WHITE_LABELS[0].id,
    apiSettings: INITIAL_API_SETTINGS,
    activityLogs: INITIAL_ACTIVITY_LOGS,
    inquiries: INITIAL_INQUIRIES,
    managedUsers: INITIAL_MANAGED_USERS,
    deliveryReceipts: INITIAL_DELIVERY_RECEIPTS,
    monetizationSettings: INITIAL_MONETIZATION_SETTINGS,
    coupons: INITIAL_COUPONS,
    billingOrders: INITIAL_BILLING_ORDERS,
    referrals: INITIAL_REFERRALS,
    trafficLogs: INITIAL_TRAFFIC_LOGS,
    serviceBookings: INITIAL_SERVICE_BOOKINGS,
    quoteRequests: INITIAL_QUOTE_REQUESTS,
  });
}

export class DirectoryStore {
  private readonly filePath: string | null;
  private readonly credentialsFilePath: string | null;
  private state: BackendState;
  private passwordHashes: Record<string, string> = {};

  constructor(filePath: string | null = path.resolve(process.cwd(), 'data', 'bazaargrid-store.json')) {
    this.filePath = filePath;
    this.credentialsFilePath = filePath
      ? path.resolve(path.dirname(filePath), 'bazaargrid-credentials.json')
      : null;
    this.state = this.loadFromDisk();
    this.passwordHashes = this.loadCredentialsFromDisk();
  }

  private loadCredentialsFromDisk(): Record<string, string> {
    if (!this.credentialsFilePath) return {};
    try {
      if (fs.existsSync(this.credentialsFilePath)) {
        const raw = fs.readFileSync(this.credentialsFilePath, 'utf8');
        const parsed = JSON.parse(raw) as Record<string, string>;
        return parsed && typeof parsed === 'object' ? parsed : {};
      }
    } catch {
      return {};
    }
    return {};
  }

  private saveCredentialsToDisk(): void {
    if (!this.credentialsFilePath) return;
    try {
      const dir = path.dirname(this.credentialsFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tempPath = `${this.credentialsFilePath}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.passwordHashes, null, 2), {
        encoding: 'utf8',
        mode: 0o600,
      });
      fs.renameSync(tempPath, this.credentialsFilePath);
    } catch (err) {
      console.error('Failed to persist credentials store:', err);
    }
  }

  private loadFromDisk(): BackendState {
    if (!this.filePath) {
      return createSeedState();
    }
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<BackendState>;
        const seed = createSeedState();
        return {
          ...seed,
          ...parsed,
          userProfile: parsed.userProfile ? { ...seed.userProfile, ...parsed.userProfile } : seed.userProfile,
          featureLocks: parsed.featureLocks ? { ...seed.featureLocks, ...parsed.featureLocks } : seed.featureLocks,
          apiSettings: parsed.apiSettings ? { ...seed.apiSettings, ...parsed.apiSettings } : seed.apiSettings,
          deliveryReceipts: Array.isArray(parsed.deliveryReceipts)
            ? parsed.deliveryReceipts
            : seed.deliveryReceipts,
          monetizationSettings: parsed.monetizationSettings
            ? { ...seed.monetizationSettings, ...parsed.monetizationSettings }
            : seed.monetizationSettings,
          coupons: Array.isArray(parsed.coupons) ? parsed.coupons : seed.coupons,
          billingOrders: Array.isArray(parsed.billingOrders)
            ? parsed.billingOrders
            : seed.billingOrders,
          referrals: Array.isArray(parsed.referrals) ? parsed.referrals : seed.referrals,
          trafficLogs: Array.isArray(parsed.trafficLogs) ? parsed.trafficLogs : seed.trafficLogs,
          serviceBookings: Array.isArray(parsed.serviceBookings)
            ? parsed.serviceBookings
            : seed.serviceBookings,
          quoteRequests: Array.isArray(parsed.quoteRequests)
            ? parsed.quoteRequests
            : seed.quoteRequests,
        };
      }
    } catch (err) {
      console.error('Could not load server store, initializing fresh seed:', err);
    }
    const fresh = createSeedState();
    this.saveToDisk(fresh);
    return fresh;
  }

  private saveToDisk(nextState: BackendState = this.state): void {
    if (!this.filePath) return;
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tempPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(nextState, null, 2), 'utf8');
      fs.renameSync(tempPath, this.filePath);
    } catch (err) {
      console.error('Failed to persist server store:', err);
    }
  }

  public getState(): BackendState {
    return this.state;
  }

  public resetState(): BackendState {
    this.state = createSeedState();
    this.saveToDisk();
    return this.state;
  }

  public appendActivity(
    module: string,
    action: string,
    details?: string,
    actorRole: UserRole = this.state.userProfile.role,
  ): ActivityLog {
    const entry: ActivityLog = {
      id: `act_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      actorUid: this.state.userProfile.uid,
      actorName: this.state.userProfile.displayName,
      actorRole,
      module: module.slice(0, 48),
      action: action.slice(0, 160),
      details: details?.slice(0, 400),
      createdAt: new Date().toISOString(),
    };
    this.state.activityLogs = [entry, ...this.state.activityLogs].slice(0, 200);
    this.saveToDisk();
    return entry;
  }

  public upsertBusiness(listing: BusinessListing): BusinessListing {
    const exists = this.state.businesses.some((b) => b.id === listing.id);
    if (exists) {
      this.state.businesses = this.state.businesses.map((b) =>
        b.id === listing.id
          ? { ...b, ...listing, reviews: listing.reviews ?? b.reviews ?? [], updatedAt: new Date().toISOString() }
          : b,
      );
    } else {
      this.state.businesses = [{ ...listing, reviews: listing.reviews ?? [] }, ...this.state.businesses];
    }
    this.appendActivity(
      'Directory',
      exists ? `Updated ${listing.businessName}` : `Published ${listing.businessName}`,
      `${listing.category} · ${listing.city}`,
    );
    return this.state.businesses.find((b) => b.id === listing.id)!;
  }

  public deleteBusiness(id: string): boolean {
    const target = this.state.businesses.find((b) => b.id === id);
    if (!target) return false;
    this.state.businesses = this.state.businesses.filter((b) => b.id !== id);
    this.appendActivity('Directory', `Removed business ${target.businessName}`);
    return true;
  }

  public bulkImportBusinesses(rows: BusinessListing[]): BusinessListing[] {
    const sanitized = rows.slice(0, 250).map((r) => ({ ...r, reviews: r.reviews ?? [] }));
    this.state.businesses = [...sanitized, ...this.state.businesses];
    this.appendActivity('Excel Import', `Imported ${sanitized.length} directory listings`);
    return sanitized;
  }

  public addBusinessReview(
    businessId: string,
    payload: { authorName: string; rating: number; comment: string },
  ): BusinessReview | null {
    const biz = this.state.businesses.find((b) => b.id === businessId);
    if (!biz) return null;
    const clampedRating = Math.max(1, Math.min(5, Math.round(payload.rating)));
    const review: BusinessReview = {
      id: `rev_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      businessId,
      authorName: payload.authorName.trim().slice(0, 80),
      rating: clampedRating,
      comment: payload.comment.trim().slice(0, 800),
      verifiedCustomer: true,
      createdAt: new Date().toISOString(),
    };
    this.state.businesses = this.state.businesses.map((b) =>
      b.id === businessId
        ? { ...b, reviews: [review, ...(b.reviews || [])].slice(0, 100) }
        : b,
    );
    this.appendActivity(
      'Reviews',
      `New ${clampedRating}-star review for ${biz.businessName}`,
      `By ${review.authorName}`,
    );
    return review;
  }

  public replyToBusinessReview(
    businessId: string,
    reviewId: string,
    replyText: string,
  ): BusinessReview | null {
    const biz = this.state.businesses.find((b) => b.id === businessId);
    if (!biz) return null;
    const cleanReply = replyText.trim().slice(0, 800);
    if (cleanReply.length < 2) return null;
    let updatedReview: BusinessReview | null = null;
    const now = new Date().toISOString();
    this.state.businesses = this.state.businesses.map((b) => {
      if (b.id !== businessId) return b;
      const nextReviews = (b.reviews || []).map((r) => {
        if (r.id !== reviewId) return r;
        updatedReview = { ...r, ownerReply: cleanReply, ownerReplyAt: now };
        return updatedReview;
      });
      return { ...b, reviews: nextReviews };
    });
    if (!updatedReview) return null;
    this.appendActivity('Reviews', `Owner replied to review on ${biz.businessName}`);
    return updatedReview;
  }

  public recordBusinessEngagement(
    businessId: string,
    metric: 'view' | 'call' | 'whatsapp',
  ): BusinessListing | null {
    const biz = this.state.businesses.find((b) => b.id === businessId);
    if (!biz) return null;
    const updated: BusinessListing = {
      ...biz,
      viewsCount: (biz.viewsCount || 0) + (metric === 'view' ? 1 : 0),
      callClicks: (biz.callClicks || 0) + (metric === 'call' ? 1 : 0),
      whatsappClicks: (biz.whatsappClicks || 0) + (metric === 'whatsapp' ? 1 : 0),
    };
    this.state.businesses = this.state.businesses.map((b) =>
      b.id === businessId ? updated : b,
    );
    this.saveToDisk();
    return updated;
  }

  public markDomainVerified(businessId: string, verified: boolean): BusinessListing | null {
    const biz = this.state.businesses.find((b) => b.id === businessId);
    if (!biz) return null;
    this.state.businesses = this.state.businesses.map((b) =>
      b.id === businessId ? { ...b, domainVerified: verified } : b,
    );
    this.saveToDisk();
    return this.state.businesses.find((b) => b.id === businessId) || null;
  }

  public addJob(job: JobPost): JobPost {
    this.state.jobs = [job, ...this.state.jobs];
    this.appendActivity('Job Portal', `Posted job: ${job.title}`, job.company);
    return job;
  }

  public toggleJobStatus(id: string): JobPost | null {
    const target = this.state.jobs.find((j) => j.id === id);
    if (!target) return null;
    const nextStatus = target.status === 'open' ? 'closed' : 'open';
    this.state.jobs = this.state.jobs.map((j) =>
      j.id === id ? { ...j, status: nextStatus } : j,
    );
    this.appendActivity('Job Portal', `${nextStatus === 'open' ? 'Reopened' : 'Closed'} job ${target.title}`);
    return this.state.jobs.find((j) => j.id === id) || null;
  }

  public deleteJob(id: string): boolean {
    const before = this.state.jobs.length;
    this.state.jobs = this.state.jobs.filter((j) => j.id !== id);
    if (this.state.jobs.length === before) return false;
    this.saveToDisk();
    return true;
  }

  public addProperty(prop: PropertyListing): PropertyListing {
    this.state.properties = [prop, ...this.state.properties];
    this.appendActivity(
      prop.vertical === 'pg_hostel' ? 'PG / Hostel' : 'Real Estate',
      `Posted listing: ${prop.title}`,
      prop.city,
    );
    return prop;
  }

  public toggleVerifyProperty(id: string): PropertyListing | null {
    const target = this.state.properties.find((p) => p.id === id);
    if (!target) return null;
    this.state.properties = this.state.properties.map((p) =>
      p.id === id ? { ...p, verified: !p.verified } : p,
    );
    this.saveToDisk();
    return this.state.properties.find((p) => p.id === id) || null;
  }

  public deleteProperty(id: string): boolean {
    const before = this.state.properties.length;
    this.state.properties = this.state.properties.filter((p) => p.id !== id);
    if (this.state.properties.length === before) return false;
    this.saveToDisk();
    return true;
  }

  public addNews(article: NewsArticle): NewsArticle {
    this.state.news = [article, ...this.state.news];
    this.appendActivity('News', `Published: ${article.headline}`, article.format);
    return article;
  }

  public deleteNews(id: string): boolean {
    const before = this.state.news.length;
    this.state.news = this.state.news.filter((n) => n.id !== id);
    if (this.state.news.length === before) return false;
    this.saveToDisk();
    return true;
  }

  public addAd(ad: AdCampaign): AdCampaign {
    this.state.ads = [ad, ...this.state.ads];
    this.appendActivity('Ads', `Created ad campaign: ${ad.title}`);
    return ad;
  }

  public toggleAd(id: string): AdCampaign | null {
    const target = this.state.ads.find((a) => a.id === id);
    if (!target) return null;
    this.state.ads = this.state.ads.map((a) =>
      a.id === id ? { ...a, active: !a.active } : a,
    );
    this.saveToDisk();
    return this.state.ads.find((a) => a.id === id) || null;
  }

  public incrementAdClick(id: string): AdCampaign | null {
    const target = this.state.ads.find((a) => a.id === id);
    if (!target) return null;
    this.state.ads = this.state.ads.map((a) =>
      a.id === id ? { ...a, clicks: a.clicks + 1 } : a,
    );
    this.saveToDisk();
    return this.state.ads.find((a) => a.id === id) || null;
  }

  public addReminder(rem: ServiceReminder): ServiceReminder {
    this.state.reminders = [rem, ...this.state.reminders];
    this.appendActivity('Reminders', `Scheduled reminder for ${rem.customerName}`, rem.nextDueDate);
    return rem;
  }

  public completeReminder(id: string): ServiceReminder | null {
    const target = this.state.reminders.find((r) => r.id === id);
    if (!target) return null;
    this.state.reminders = this.state.reminders.map((r) =>
      r.id === id ? { ...r, status: 'completed' } : r,
    );
    this.saveToDisk();
    return this.state.reminders.find((r) => r.id === id) || null;
  }

  public deleteReminder(id: string): boolean {
    const before = this.state.reminders.length;
    this.state.reminders = this.state.reminders.filter((r) => r.id !== id);
    if (this.state.reminders.length === before) return false;
    this.saveToDisk();
    return true;
  }

  public recordSingleReminderDispatch(
    reminderId: string,
    receipt: DeliveryReceipt,
  ): { ok: boolean; balance: number; reminder?: ServiceReminder; error?: string } {
    const target = this.state.reminders.find((r) => r.id === reminderId);
    if (!target) return { ok: false, balance: this.state.userProfile.whatsappBalance, error: 'Reminder not found' };
    if (this.state.userProfile.whatsappBalance < 1) {
      return { ok: false, balance: 0, error: 'Insufficient WhatsApp message balance' };
    }
    this.state.userProfile = {
      ...this.state.userProfile,
      whatsappBalance: Math.max(0, this.state.userProfile.whatsappBalance - 1),
    };
    this.state.reminders = this.state.reminders.map((r) =>
      r.id === reminderId ? { ...r, status: 'sent' } : r,
    );
    this.state.deliveryReceipts = [receipt, ...this.state.deliveryReceipts].slice(0, 100);
    this.appendActivity(
      'WhatsApp API',
      `Dispatched reminder to ${target.customerName} (${target.customerPhone})`,
      `${receipt.messageId} · 1 credit deducted`,
    );
    return {
      ok: true,
      balance: this.state.userProfile.whatsappBalance,
      reminder: this.state.reminders.find((r) => r.id === reminderId),
    };
  }

  public planBulkDispatch(): {
    scheduled: ServiceReminder[];
    dispatchable: number;
    remainingBalance: number;
    shortfall: number;
  } {
    const scheduled = this.state.reminders.filter((r) => r.status === 'scheduled');
    const plan = calculateBulkReminderDispatch(scheduled.length, this.state.userProfile.whatsappBalance);
    return { scheduled: scheduled.slice(0, plan.dispatchable), ...plan };
  }

  public commitBulkDispatch(
    sentIds: string[],
    receipt: DeliveryReceipt,
  ): { dispatched: number; balance: number } {
    const idSet = new Set(sentIds);
    this.state.reminders = this.state.reminders.map((r) =>
      idSet.has(r.id) ? { ...r, status: 'sent' } : r,
    );
    this.state.userProfile = {
      ...this.state.userProfile,
      whatsappBalance: Math.max(0, this.state.userProfile.whatsappBalance - sentIds.length),
    };
    this.state.deliveryReceipts = [receipt, ...this.state.deliveryReceipts].slice(0, 100);
    this.appendActivity(
      'WhatsApp API',
      `Bulk dispatched ${sentIds.length} service reminders`,
      `${receipt.messageId} · Remaining: ${this.state.userProfile.whatsappBalance}`,
    );
    return { dispatched: sentIds.length, balance: this.state.userProfile.whatsappBalance };
  }

  public recordGatewayTestReceipt(receipt: DeliveryReceipt): DeliveryReceipt {
    this.state.deliveryReceipts = [receipt, ...this.state.deliveryReceipts].slice(0, 100);
    this.appendActivity('API Config', 'Tested WhatsApp/SMS Gateway connection', receipt.messageId);
    return receipt;
  }

  public topUpWhatsappBalance(amount: number): number {
    const safeAmount = Math.max(1, Math.min(100000, Math.floor(amount)));
    this.state.userProfile = {
      ...this.state.userProfile,
      whatsappBalance: this.state.userProfile.whatsappBalance + safeAmount,
    };
    this.appendActivity('WhatsApp Balance', `Added ${safeAmount} message credits`);
    return this.state.userProfile.whatsappBalance;
  }

  public upsertInquiry(payload: {
    type: InquiryThread['type'];
    targetId: string;
    targetName: string;
    customerName: string;
    customerPhone: string;
    text: string;
  }): InquiryThread {
    const now = new Date().toISOString();
    const msg = {
      id: `msg_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      sender: 'customer' as const,
      senderName: payload.customerName.trim().slice(0, 100),
      text: payload.text.trim().slice(0, 1500),
      createdAt: now,
    };

    const existing =
      payload.type === 'business_chat'
        ? this.state.inquiries.find(
            (t) =>
              t.type === 'business_chat' &&
              t.targetId === payload.targetId &&
              t.customerPhone.replace(/\D/g, '') === payload.customerPhone.replace(/\D/g, ''),
          )
        : undefined;

    if (existing) {
      const updated: InquiryThread = {
        ...existing,
        status: 'open',
        updatedAt: now,
        messages: [...existing.messages, msg],
      };
      this.state.inquiries = [
        updated,
        ...this.state.inquiries.filter((t) => t.id !== existing.id),
      ];
      this.appendActivity('Business Chat', `Message sent to ${payload.targetName}`, payload.customerName);
      return updated;
    }

    const thread: InquiryThread = {
      id: `inq_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      type: payload.type,
      targetId: payload.targetId.slice(0, 80),
      targetName: payload.targetName.slice(0, 160),
      customerName: payload.customerName.trim().slice(0, 100),
      customerPhone: payload.customerPhone.trim().slice(0, 32),
      status: 'open',
      messages: [msg],
      updatedAt: now,
    };
    this.state.inquiries = [thread, ...this.state.inquiries];
    this.appendActivity('Inquiries', `New ${payload.type.replace('_', ' ')} for ${payload.targetName}`, payload.customerName);
    return thread;
  }

  public replyInquiry(threadId: string, text: string, responderName?: string): InquiryThread | null {
    const target = this.state.inquiries.find((t) => t.id === threadId);
    if (!target) return null;
    const now = new Date().toISOString();
    const updated: InquiryThread = {
      ...target,
      status: 'replied',
      updatedAt: now,
      messages: [
        ...target.messages,
        {
          id: `msg_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          sender: 'business',
          senderName: (responderName || this.state.userProfile.displayName).slice(0, 100),
          text: text.trim().slice(0, 1500),
          createdAt: now,
        },
      ],
    };
    this.state.inquiries = this.state.inquiries.map((t) => (t.id === threadId ? updated : t));
    this.appendActivity('Inquiries', `Replied to inquiry thread ${threadId}`);
    return updated;
  }

  public resolveInquiry(threadId: string): InquiryThread | null {
    const target = this.state.inquiries.find((t) => t.id === threadId);
    if (!target) return null;
    const updated: InquiryThread = {
      ...target,
      status: 'resolved',
      leadStage: target.leadStage === 'lost' ? 'lost' : 'won',
      updatedAt: new Date().toISOString(),
    };
    this.state.inquiries = this.state.inquiries.map((t) => (t.id === threadId ? updated : t));
    this.appendActivity('Inquiries', `Marked thread ${threadId} as resolved`);
    return updated;
  }

  public updateInquiryStage(
    threadId: string,
    leadStage: LeadStage,
    dealValueInr?: number,
  ): InquiryThread | null {
    const allowed: LeadStage[] = ['new', 'contacted', 'quoted', 'won', 'lost'];
    if (!allowed.includes(leadStage)) return null;
    const target = this.state.inquiries.find((t) => t.id === threadId);
    if (!target) return null;
    const nextDeal =
      typeof dealValueInr === 'number' && Number.isFinite(dealValueInr)
        ? Math.max(0, Math.min(100000000, Math.round(dealValueInr)))
        : target.dealValueInr || 0;
    const nextStatus: InquiryThread['status'] =
      leadStage === 'won' || leadStage === 'lost'
        ? 'resolved'
        : leadStage === 'new'
          ? 'open'
          : 'replied';
    const updated: InquiryThread = {
      ...target,
      leadStage,
      dealValueInr: nextDeal,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };
    this.state.inquiries = this.state.inquiries.map((t) => (t.id === threadId ? updated : t));
    this.appendActivity(
      'Mini-CRM',
      `Moved lead ${target.customerName} to ${leadStage.toUpperCase()}`,
      nextDeal > 0 ? `Est. Deal ₹${nextDeal.toLocaleString('en-IN')}` : undefined,
    );
    return updated;
  }

  public submitKyc(req: KycRequest): KycRequest {
    this.state.kycRequests = [req, ...this.state.kycRequests];
    this.state.userProfile = { ...this.state.userProfile, kycStatus: 'pending' };
    this.appendActivity('KYC', `Submitted ${req.documentType} for ${req.businessName}`);
    return req;
  }

  public decideKyc(id: string, status: 'verified' | 'rejected'): KycRequest | null {
    const target = this.state.kycRequests.find((k) => k.id === id);
    if (!target) return null;
    this.state.kycRequests = this.state.kycRequests.map((k) =>
      k.id === id ? { ...k, status } : k,
    );
    if (status === 'verified') {
      this.state.businesses = this.state.businesses.map((b) =>
        b.id === target.businessId ? { ...b, verified: true } : b,
      );
      this.appendActivity('KYC', `Approved KYC for ${target.businessName}`, 'Verified & Trusted stamp granted');
    } else {
      this.appendActivity('KYC', `Rejected KYC for ${target.businessName}`);
    }
    return this.state.kycRequests.find((k) => k.id === id) || null;
  }

  public addSearchLog(payload: {
    keyword: string;
    vertical: SearchKeywordLog['vertical'];
    cityFilter?: string;
    resultCount: number;
  }): SearchKeywordLog {
    const entry: SearchKeywordLog = {
      id: `slog_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      keyword: payload.keyword.trim().slice(0, 120),
      vertical: payload.vertical,
      cityFilter: (payload.cityFilter || 'All').slice(0, 80),
      resultCount: Math.max(0, Math.floor(payload.resultCount)),
      searchedDate: formatIsoDate(),
      createdAt: new Date().toISOString(),
    };
    this.state.searchLogs = [entry, ...this.state.searchLogs].slice(0, 500);
    this.saveToDisk();
    return entry;
  }

  public addLicenseKey(key: LicenseKey): LicenseKey {
    this.state.licenseKeys = [key, ...this.state.licenseKeys];
    this.appendActivity('License Keys', `Generated ${key.planTier} key ${key.keyCode}`);
    return key;
  }

  public revokeLicenseKey(id: string): LicenseKey | null {
    const target = this.state.licenseKeys.find((k) => k.id === id);
    if (!target) return null;
    this.state.licenseKeys = this.state.licenseKeys.map((k) =>
      k.id === id ? { ...k, status: 'revoked' } : k,
    );
    this.appendActivity('License Keys', `Revoked license key ${target.keyCode}`);
    return this.state.licenseKeys.find((k) => k.id === id) || null;
  }

  public redeemLicenseKey(code: string): {
    ok: boolean;
    message: string;
    userProfile?: BackendState['userProfile'];
    licenseKey?: LicenseKey;
  } {
    const normalized = code.trim().toUpperCase();
    const found = this.state.licenseKeys.find((k) => k.keyCode.toUpperCase() === normalized);
    if (!found) {
      return { ok: false, message: 'License key not found. Check the code and try again.' };
    }
    if (found.status !== 'active') {
      return { ok: false, message: `This key is already ${found.status}.` };
    }
    this.state.licenseKeys = this.state.licenseKeys.map((k) =>
      k.id === found.id ? { ...k, status: 'redeemed' } : k,
    );
    const nextPlanKey: PlanKey =
      found.planTier === 'White-Label' ? 'super_premium' : TIER_TO_PLAN_KEY[found.planTier];
    this.state.userProfile = {
      ...this.state.userProfile,
      planTier: nextPlanKey,
      whatsappBalance: this.state.userProfile.whatsappBalance + found.whatsappCredits,
      activeLicenseKey: found.keyCode,
    };
    this.appendActivity(
      'License Keys',
      `Redeemed key ${found.keyCode}`,
      `Upgraded to ${found.planTier} (+${found.whatsappCredits} WhatsApp credits)`,
    );
    return {
      ok: true,
      message: `Success! Activated ${found.planTier} plan with +${found.whatsappCredits} WhatsApp credits.`,
      userProfile: this.state.userProfile,
      licenseKey: this.state.licenseKeys.find((k) => k.id === found.id),
    };
  }

  public createWhiteLabel(tenant: WhiteLabelTenant): WhiteLabelTenant {
    this.state.whiteLabels = [tenant, ...this.state.whiteLabels];
    this.state.activeWhiteLabelId = tenant.id;
    this.appendActivity('White Label', `Created white-label brand ${tenant.brandName}`, tenant.domain);
    return tenant;
  }

  public activateWhiteLabel(id: string): WhiteLabelTenant | null {
    const found = this.state.whiteLabels.find((w) => w.id === id);
    if (!found) return null;
    this.state.activeWhiteLabelId = id;
    this.saveToDisk();
    return found;
  }

  public updateWhiteLabel(
    id: string,
    patch: Partial<
      Pick<
        WhiteLabelTenant,
        'brandName' | 'domain' | 'accentHex' | 'supportPhone' | 'androidPackageId' | 'androidSha256Fingerprint' | 'iosBundleId' | 'webviewUrl'
      >
    >,
  ): WhiteLabelTenant | null {
    const found = this.state.whiteLabels.find((w) => w.id === id);
    if (!found) return null;
    const updated: WhiteLabelTenant = {
      ...found,
      ...(typeof patch.brandName === 'string' && patch.brandName.trim()
        ? { brandName: patch.brandName.trim().slice(0, 80) }
        : {}),
      ...(typeof patch.domain === 'string' && patch.domain.trim()
        ? { domain: normalizeDomain(patch.domain) }
        : {}),
      ...(typeof patch.accentHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(patch.accentHex)
        ? { accentHex: patch.accentHex }
        : {}),
      ...(typeof patch.supportPhone === 'string'
        ? { supportPhone: patch.supportPhone.trim().slice(0, 32) }
        : {}),
      ...(typeof patch.androidPackageId === 'string' && patch.androidPackageId.trim()
        ? { androidPackageId: patch.androidPackageId.trim().slice(0, 120) }
        : {}),
      ...(typeof patch.androidSha256Fingerprint === 'string'
        ? { androidSha256Fingerprint: patch.androidSha256Fingerprint.trim().toUpperCase().slice(0, 120) }
        : {}),
      ...(typeof patch.iosBundleId === 'string' && patch.iosBundleId.trim()
        ? { iosBundleId: patch.iosBundleId.trim().slice(0, 120) }
        : {}),
      ...(typeof patch.webviewUrl === 'string' && patch.webviewUrl.trim()
        ? { webviewUrl: patch.webviewUrl.trim().slice(0, 240) }
        : {}),
    };
    this.state.whiteLabels = this.state.whiteLabels.map((w) => (w.id === id ? updated : w));
    this.appendActivity('Launch Center', `Updated app & Play Store config for ${updated.brandName}`);
    return updated;
  }

  public addManagedUser(user: ManagedUser): ManagedUser {
    this.state.managedUsers = [user, ...this.state.managedUsers];
    this.appendActivity('Team & Users', `Provisioned ${user.role} account for ${user.displayName}`, user.email);
    return user;
  }

  public updateManagedUser(id: string, patch: Partial<ManagedUser>): ManagedUser | null {
    const found = this.state.managedUsers.find((u) => u.id === id);
    if (!found) return null;
    this.state.managedUsers = this.state.managedUsers.map((u) =>
      u.id === id ? { ...u, ...patch } : u,
    );
    this.saveToDisk();
    return this.state.managedUsers.find((u) => u.id === id) || null;
  }

  public deleteManagedUser(id: string): { ok: boolean; error?: string } {
    const found = this.state.managedUsers.find((u) => u.id === id);
    if (!found) return { ok: false, error: 'User not found.' };
    if (found.role === 'super_owner') {
      return { ok: false, error: 'Cannot delete a Super Owner account.' };
    }
    this.state.managedUsers = this.state.managedUsers.filter((u) => u.id !== id);
    this.appendActivity('Team & Users', `Removed user account ${found.displayName}`, found.email);
    return { ok: true };
  }

  public updateFeatureLock(key: FeatureKey, patch: Partial<FeatureLockConfig>): FeatureLockConfig | null {
    if (!this.state.featureLocks[key]) return null;
    this.state.featureLocks = {
      ...this.state.featureLocks,
      [key]: { ...this.state.featureLocks[key], ...patch },
    };
    this.appendActivity(
      'Feature Locks',
      `Updated lock policy for ${this.state.featureLocks[key].label}`,
      patch.globallyLocked !== undefined
        ? patch.globallyLocked
          ? 'Locked globally'
          : 'Unlocked'
        : `Min plan: ${patch.minPlan}`,
    );
    return this.state.featureLocks[key];
  }

  public updateApiSettings(next: PlatformApiSettings): PlatformApiSettings {
    this.state.apiSettings = {
      whatsappProvider: next.whatsappProvider.slice(0, 80),
      whatsappEndpoint: next.whatsappEndpoint.slice(0, 240),
      smsProvider: next.smsProvider.slice(0, 80),
      smsSenderId: next.smsSenderId.slice(0, 32),
    };
    this.appendActivity('API Config', 'Updated WhatsApp & SMS gateway settings', this.state.apiSettings.smsSenderId);
    return this.state.apiSettings;
  }

  public updateProfile(patch: {
    displayName?: string;
    phone?: string;
    language?: LanguageCode;
    planTier?: PlanKey;
  }): BackendState['userProfile'] {
    this.state.userProfile = {
      ...this.state.userProfile,
      ...(patch.displayName !== undefined ? { displayName: patch.displayName.trim().slice(0, 100) } : {}),
      ...(patch.phone !== undefined ? { phone: patch.phone.trim().slice(0, 24) } : {}),
      ...(patch.language !== undefined ? { language: patch.language } : {}),
      ...(patch.planTier !== undefined ? { planTier: patch.planTier } : {}),
    };
    this.appendActivity('My Profile', 'Updated account profile details', this.state.userProfile.displayName);
    return this.state.userProfile;
  }

  // ---------------------------------------------------------------------------
  // SaaS Monetization: Payout Settings, Coupons, Checkout & Order Fulfillment
  // ---------------------------------------------------------------------------
  public updateMonetizationSettings(patch: Partial<MonetizationSettings>): MonetizationSettings {
    const cur = this.state.monetizationSettings;
    const nextUpi =
      typeof patch.upiId === 'string' && isValidUpiId(patch.upiId) ? patch.upiId.trim() : cur.upiId;
    const nextGst =
      typeof patch.gstPercent === 'number' && Number.isFinite(patch.gstPercent)
        ? Math.max(0, Math.min(28, Math.round(patch.gstPercent)))
        : cur.gstPercent;
    this.state.monetizationSettings = {
      ...cur,
      businessLegalName:
        typeof patch.businessLegalName === 'string' && patch.businessLegalName.trim()
          ? patch.businessLegalName.trim().slice(0, 120)
          : cur.businessLegalName,
      upiId: nextUpi,
      upiPayeeName:
        typeof patch.upiPayeeName === 'string' && patch.upiPayeeName.trim()
          ? patch.upiPayeeName.trim().slice(0, 80)
          : cur.upiPayeeName,
      bankAccountName:
        typeof patch.bankAccountName === 'string'
          ? patch.bankAccountName.trim().slice(0, 100)
          : cur.bankAccountName,
      bankAccountNumber:
        typeof patch.bankAccountNumber === 'string'
          ? patch.bankAccountNumber.replace(/[^a-zA-Z0-9]/g, '').slice(0, 32)
          : cur.bankAccountNumber,
      bankIfsc:
        typeof patch.bankIfsc === 'string'
          ? patch.bankIfsc.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16)
          : cur.bankIfsc,
      gstin:
        typeof patch.gstin === 'string'
          ? patch.gstin.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20)
          : cur.gstin,
      gstPercent: nextGst,
      billingSupportEmail:
        typeof patch.billingSupportEmail === 'string'
          ? patch.billingSupportEmail.trim().slice(0, 120)
          : cur.billingSupportEmail,
    };
    this.appendActivity(
      'Monetization',
      'Updated owner payout & GST settings',
      `UPI: ${this.state.monetizationSettings.upiId} · GST: ${this.state.monetizationSettings.gstPercent}%`,
    );
    return this.state.monetizationSettings;
  }

  public addCoupon(payload: {
    code: string;
    discountType: 'percent' | 'flat';
    value: number;
    minOrderInr?: number;
    maxUses?: number;
  }): { ok: boolean; coupon?: CouponCode; error?: string } {
    const cleanCode = payload.code.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
    if (cleanCode.length < 3) {
      return { ok: false, error: 'Coupon code must be at least 3 alphanumeric characters.' };
    }
    if (this.state.coupons.some((c) => c.code.toUpperCase() === cleanCode)) {
      return { ok: false, error: `Coupon "${cleanCode}" already exists.` };
    }
    const safeValue =
      payload.discountType === 'percent'
        ? Math.max(1, Math.min(90, Math.round(payload.value)))
        : Math.max(1, Math.min(50000, Math.round(payload.value)));
    const coupon: CouponCode = {
      id: `cpn_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      code: cleanCode,
      discountType: payload.discountType,
      value: safeValue,
      minOrderInr: Math.max(0, Math.round(payload.minOrderInr || 0)),
      maxUses: Math.max(0, Math.round(payload.maxUses || 100)),
      usedCount: 0,
      active: true,
      createdAt: new Date().toISOString(),
    };
    this.state.coupons = [coupon, ...this.state.coupons];
    this.appendActivity('Monetization', `Created promo coupon ${coupon.code}`);
    return { ok: true, coupon };
  }

  public toggleCoupon(id: string): CouponCode | null {
    const target = this.state.coupons.find((c) => c.id === id);
    if (!target) return null;
    this.state.coupons = this.state.coupons.map((c) =>
      c.id === id ? { ...c, active: !c.active } : c,
    );
    this.saveToDisk();
    return this.state.coupons.find((c) => c.id === id) || null;
  }

  public deleteCoupon(id: string): boolean {
    const before = this.state.coupons.length;
    this.state.coupons = this.state.coupons.filter((c) => c.id !== id);
    if (this.state.coupons.length === before) return false;
    this.saveToDisk();
    return true;
  }

  public quoteCheckout(params: {
    itemType: BillingItemType;
    itemId: string;
    billingCycle?: BillingCycle;
    couponCode?: string;
  }): { ok: boolean; item?: ResolvedCatalogItem; quote?: OrderQuote; error?: string } {
    const item = resolveCatalogItem(params.itemType, params.itemId, params.billingCycle);
    if (!item) {
      return { ok: false, error: 'Selected plan or package was not found in the catalog.' };
    }
    const cleanCode = params.couponCode?.trim().toUpperCase() || '';
    const matchedCoupon = cleanCode
      ? this.state.coupons.find((c) => c.code.toUpperCase() === cleanCode) || null
      : null;
    const quote = calculateOrderQuote({
      subtotalInr: item.subtotalInr,
      gstPercent: this.state.monetizationSettings.gstPercent,
      coupon: matchedCoupon,
      requestedCouponCode: cleanCode || undefined,
    });
    return { ok: true, item, quote };
  }

  private fulfillOrderInternal(order: BillingOrder): BillingOrder {
    if (order.fulfilled) return order;
    const resolved = resolveCatalogItem(order.itemType, order.itemId, order.billingCycle);
    let generatedLicenseKey = order.generatedLicenseKey;

    if (order.itemType === 'plan' && resolved?.planTier) {
      const nextPlanKey = TIER_TO_PLAN_KEY[resolved.planTier];
      const bonusCredits = resolved.creditsIncluded || 0;
      this.state.userProfile = {
        ...this.state.userProfile,
        planTier: nextPlanKey,
        whatsappBalance: this.state.userProfile.whatsappBalance + bonusCredits,
      };
    } else if (order.itemType === 'whatsapp_credits' && resolved?.creditsIncluded) {
      this.state.userProfile = {
        ...this.state.userProfile,
        whatsappBalance: this.state.userProfile.whatsappBalance + resolved.creditsIncluded,
      };
    } else if (order.itemType === 'sponsored_ad' && resolved?.adPlacement) {
      const newAd: AdCampaign = {
        id: `ad_paid_${Date.now()}`,
        ownerId: order.buyerUid,
        title: (order.adTitle || `${order.buyerName} — Featured Sponsor`).slice(0, 100),
        subtitle: (
          order.adSubtitle ||
          `Verified sponsor campaign booked via ${order.invoiceNumber}.`
        ).slice(0, 220),
        ctaLabel: 'Explore Offer',
        targetUrl: '#plans',
        placement: resolved.adPlacement,
        category: 'All',
        active: true,
        clicks: 0,
        createdAt: new Date().toISOString(),
      };
      this.state.ads = [newAd, ...this.state.ads];
    } else if (order.itemType === 'white_label') {
      const keyCode = generateLicenseKey('White-Label');
      const licenseKey: LicenseKey = {
        id: `key_wl_${Date.now()}`,
        keyCode,
        planTier: 'White-Label',
        validityDays: 365,
        whatsappCredits: resolved?.creditsIncluded || 10000,
        assignedBrand: order.buyerName.slice(0, 60),
        status: 'active',
        createdBy: 'billing_engine',
        createdAt: new Date().toISOString(),
      };
      this.state.licenseKeys = [licenseKey, ...this.state.licenseKeys];
      generatedLicenseKey = keyCode;
    }

    return {
      ...order,
      status: 'paid',
      fulfilled: true,
      generatedLicenseKey,
      verifiedAt: new Date().toISOString(),
    };
  }

  public createCheckoutOrder(payload: {
    itemType: BillingItemType;
    itemId: string;
    billingCycle?: BillingCycle;
    couponCode?: string;
    paymentMethod: PaymentMethod;
    paymentReference?: string;
    buyerName: string;
    buyerPhone: string;
    buyerEmail?: string;
    adTitle?: string;
    adSubtitle?: string;
  }): {
    ok: boolean;
    order?: BillingOrder;
    error?: string;
    userProfile?: BackendState['userProfile'];
    ads?: AdCampaign[];
    licenseKeys?: LicenseKey[];
    coupons?: CouponCode[];
  } {
    const quoted = this.quoteCheckout({
      itemType: payload.itemType,
      itemId: payload.itemId,
      billingCycle: payload.billingCycle,
      couponCode: payload.couponCode,
    });
    if (!quoted.ok || !quoted.item || !quoted.quote) {
      return { ok: false, error: quoted.error || 'Invalid catalog item.' };
    }

    const buyerName = payload.buyerName.trim().slice(0, 100);
    const buyerPhone = payload.buyerPhone.trim().slice(0, 24);
    if (buyerName.length < 2 || buyerPhone.replace(/\D/g, '').length < 7) {
      return { ok: false, error: 'Provide a valid buyer name and phone number.' };
    }

    const requiresManualUpiRef =
      quoted.quote.totalInr > 0 &&
      (payload.paymentMethod === 'upi_qr' || payload.paymentMethod === 'bank_transfer');
    const cleanRef = (payload.paymentReference || '').trim().slice(0, 48);
    if (requiresManualUpiRef && cleanRef.length < 6) {
      return {
        ok: false,
        error: 'Enter your 12-digit UPI UTR / Bank transaction reference number (min 6 chars).',
      };
    }

    const nextSeq = 1001 + this.state.billingOrders.length;
    const invoiceNumber = `INV-2026-${nextSeq}`;
    const isInstantPaid = quoted.quote.totalInr === 0 || payload.paymentMethod === 'online_card';

    let order: BillingOrder = {
      id: `ord_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      invoiceNumber,
      buyerUid: this.state.userProfile.uid,
      buyerName,
      buyerPhone,
      buyerEmail: payload.buyerEmail?.trim().slice(0, 120),
      itemType: quoted.item.itemType,
      itemId: quoted.item.itemId,
      itemName: quoted.item.itemName,
      billingCycle: quoted.item.billingCycle,
      subtotalInr: quoted.quote.subtotalInr,
      discountInr: quoted.quote.discountInr,
      couponCode: quoted.quote.couponApplied ? quoted.quote.couponCode : undefined,
      taxableInr: quoted.quote.taxableInr,
      gstPercent: quoted.quote.gstPercent,
      gstInr: quoted.quote.gstInr,
      totalInr: quoted.quote.totalInr,
      paymentMethod: payload.paymentMethod,
      paymentReference: isInstantPaid
        ? cleanRef || `PAY-ONLINE-${Math.floor(100000 + Math.random() * 899999)}`
        : cleanRef,
      status: isInstantPaid ? 'paid' : 'pending_verification',
      fulfilled: false,
      adTitle: payload.adTitle?.trim().slice(0, 100),
      adSubtitle: payload.adSubtitle?.trim().slice(0, 220),
      createdAt: new Date().toISOString(),
    };

    if (quoted.quote.couponApplied && quoted.quote.couponCode) {
      this.state.coupons = this.state.coupons.map((c) =>
        c.code === quoted.quote!.couponCode ? { ...c, usedCount: c.usedCount + 1 } : c,
      );
    }

    if (isInstantPaid) {
      order = this.fulfillOrderInternal(order);
    }

    this.state.billingOrders = [order, ...this.state.billingOrders];
    this.appendActivity(
      'Revenue & Billing',
      isInstantPaid
        ? `Paid order ${order.invoiceNumber} (${order.itemName})`
        : `Submitted UPI/Bank order ${order.invoiceNumber} awaiting approval`,
      `₹${order.totalInr.toLocaleString('en-IN')} · ${order.buyerName}`,
    );

    return {
      ok: true,
      order,
      userProfile: this.state.userProfile,
      ads: this.state.ads,
      licenseKeys: this.state.licenseKeys,
      coupons: this.state.coupons,
    };
  }

  public verifyBillingOrder(
    orderId: string,
    decision: 'paid' | 'rejected',
  ): {
    ok: boolean;
    order?: BillingOrder;
    error?: string;
    userProfile?: BackendState['userProfile'];
    ads?: AdCampaign[];
    licenseKeys?: LicenseKey[];
  } {
    const existing = this.state.billingOrders.find((o) => o.id === orderId);
    if (!existing) return { ok: false, error: 'Order not found.' };
    if (existing.status !== 'pending_verification') {
      return { ok: false, error: `Order ${existing.invoiceNumber} is already ${existing.status}.` };
    }

    const updated: BillingOrder =
      decision === 'paid'
        ? this.fulfillOrderInternal(existing)
        : { ...existing, status: 'rejected', verifiedAt: new Date().toISOString() };

    this.state.billingOrders = this.state.billingOrders.map((o) =>
      o.id === orderId ? updated : o,
    );
    this.appendActivity(
      'Revenue & Billing',
      decision === 'paid'
        ? `Verified UPI/Bank payment ${updated.invoiceNumber} and unlocked entitlements`
        : `Rejected payment ${updated.invoiceNumber}`,
      `₹${updated.totalInr.toLocaleString('en-IN')} · ${updated.buyerName}`,
    );

    return {
      ok: true,
      order: updated,
      userProfile: this.state.userProfile,
      ads: this.state.ads,
      licenseKeys: this.state.licenseKeys,
    };
  }

  public refundBillingOrder(
    orderId: string,
    reason?: string,
  ): {
    ok: boolean;
    order?: BillingOrder;
    error?: string;
    userProfile?: BackendState['userProfile'];
  } {
    const existing = this.state.billingOrders.find((o) => o.id === orderId);
    if (!existing) return { ok: false, error: 'Order not found.' };
    if (existing.status !== 'paid') {
      return {
        ok: false,
        error: `Only paid orders can be refunded (order ${existing.invoiceNumber} is ${existing.status}).`,
      };
    }

    const cleanReason =
      String(reason || 'Customer requested refund').trim().slice(0, 180) ||
      'Customer requested refund';
    const updated: BillingOrder = {
      ...existing,
      status: 'refunded',
      refundedAt: new Date().toISOString(),
      refundReason: cleanReason,
    };

    if (existing.itemType === 'whatsapp_credits') {
      const item = resolveCatalogItem(existing.itemType, existing.itemId, existing.billingCycle);
      if (item?.creditsIncluded) {
        this.state.userProfile = {
          ...this.state.userProfile,
          whatsappBalance: Math.max(0, this.state.userProfile.whatsappBalance - item.creditsIncluded),
        };
      }
    }

    this.state.billingOrders = this.state.billingOrders.map((o) =>
      o.id === orderId ? updated : o,
    );
    this.appendActivity(
      'Revenue & Billing',
      `Issued refund for ${updated.invoiceNumber} (₹${updated.totalInr.toLocaleString('en-IN')})`,
      cleanReason,
    );

    return {
      ok: true,
      order: updated,
      userProfile: this.state.userProfile,
    };
  }

  // ---------------------------------------------------------------------------
  // Server-Side Account Authentication (scrypt + constant-time comparison)
  // ---------------------------------------------------------------------------
  private managedUserToProfile(user: ManagedUser): BackendState['userProfile'] {
    return {
      uid: user.id,
      email: user.email,
      displayName: user.displayName,
      phone: user.phone,
      role: user.role,
      planTier: TIER_TO_PLAN_KEY[user.planTier] || 'standard',
      whatsappBalance: user.whatsappBalance,
      language: this.state.userProfile.language || 'en',
      kycStatus: user.kycStatus,
    };
  }

  public registerAccount(payload: {
    displayName: string;
    email: string;
    phone?: string;
    password: string;
  }): { ok: boolean; error?: string; userProfile?: BackendState['userProfile']; managedUser?: ManagedUser } {
    const displayName = String(payload.displayName || '').trim().slice(0, 80);
    const email = String(payload.email || '').trim().toLowerCase().slice(0, 160);
    const phone = String(payload.phone || '').trim().slice(0, 24);
    const password = String(payload.password || '');

    if (displayName.length < 2) {
      return { ok: false, error: 'Please enter your full name (at least 2 characters).' };
    }
    if (!validateEmailFormat(email)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    const pwdCheck = validatePasswordStrength(password);
    if (!pwdCheck.ok) {
      return { ok: false, error: pwdCheck.error };
    }

    const existing = this.state.managedUsers.find((u) => u.email.toLowerCase() === email);
    if (existing && this.passwordHashes[email]) {
      return { ok: false, error: 'An account with this email already exists. Please sign in.' };
    }

    const hashed = hashPassword(password);
    this.passwordHashes[email] = hashed;
    this.saveCredentialsToDisk();

    if (existing) {
      // Attach password credential to pre-existing managed user (keeps their assigned role)
      this.appendActivity('Auth', `Activated password login for ${existing.displayName}`, email);
      return {
        ok: true,
        userProfile: this.managedUserToProfile(existing),
        managedUser: existing,
      };
    }

    const newUser: ManagedUser = {
      id: `usr_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      displayName,
      email,
      phone: phone || '+91 90000 00000',
      role: 'customer',
      planTier: 'Standard',
      whatsappBalance: 100,
      kycStatus: 'unsubmitted',
      active: true,
      createdAt: new Date().toISOString(),
    };
    this.state.managedUsers = [newUser, ...this.state.managedUsers];
    this.appendActivity('Auth', `Registered new account for ${displayName}`, email);

    return {
      ok: true,
      userProfile: this.managedUserToProfile(newUser),
      managedUser: newUser,
    };
  }

  public authenticateAccount(
    emailRaw: string,
    passwordRaw: string,
  ): { ok: boolean; error?: string; userProfile?: BackendState['userProfile'] } {
    const email = String(emailRaw || '').trim().toLowerCase();
    const password = String(passwordRaw || '');
    if (!validateEmailFormat(email) || password.length === 0) {
      return { ok: false, error: 'Invalid email or password.' };
    }

    const storedHash = this.passwordHashes[email];
    const user = this.state.managedUsers.find((u) => u.email.toLowerCase() === email);
    if (!storedHash || !user || !verifyPassword(password, storedHash)) {
      return { ok: false, error: 'Invalid email or password.' };
    }
    if (!user.active) {
      return { ok: false, error: 'This account has been suspended. Contact support.' };
    }

    return {
      ok: true,
      userProfile: this.managedUserToProfile(user),
    };
  }

  public getAccountProfileByUid(uid: string): BackendState['userProfile'] | null {
    const managed = this.state.managedUsers.find((u) => u.id === uid);
    if (managed && managed.active) {
      return this.managedUserToProfile(managed);
    }
    if (this.state.userProfile.uid === uid) {
      return this.state.userProfile;
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // Growth, Affiliate Referrals & Multi-Device Traffic Attribution
  // ---------------------------------------------------------------------------
  public createReferral(payload: {
    partnerName: string;
    partnerPhone: string;
    city: string;
    commissionPercent: number;
    code?: string;
  }): { ok: boolean; referral?: ReferralPartner; error?: string } {
    const partnerName = payload.partnerName.trim().slice(0, 80);
    if (partnerName.length < 2) {
      return { ok: false, error: 'Partner name is required.' };
    }
    const cleanCode = (payload.code?.trim()
      ? payload.code.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24)
      : generateReferralCode(partnerName)
    );
    const list = this.state.referrals || [];
    if (list.some((r) => r.code.toUpperCase() === cleanCode)) {
      return { ok: false, error: `Referral code "${cleanCode}" already exists.` };
    }
    const commissionPercent = Math.max(1, Math.min(50, Math.round(payload.commissionPercent || 15)));
    const referral: ReferralPartner = {
      id: `ref_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      code: cleanCode,
      partnerName,
      partnerPhone: payload.partnerPhone.trim().slice(0, 24),
      city: payload.city.trim().slice(0, 60) || 'All India',
      commissionPercent,
      clicks: 0,
      signups: 0,
      paidConversions: 0,
      earnedCommissionInr: 0,
      active: true,
      createdAt: new Date().toISOString(),
    };
    this.state.referrals = [referral, ...list];
    this.appendActivity(
      'Growth & Marketing',
      `Created referral partner ${referral.partnerName} (${referral.code})`,
      `${referral.commissionPercent}% commission · ${referral.city}`,
    );
    return { ok: true, referral };
  }

  public toggleReferral(id: string): ReferralPartner | null {
    const list = this.state.referrals || [];
    const found = list.find((r) => r.id === id);
    if (!found) return null;
    const updated = { ...found, active: !found.active };
    this.state.referrals = list.map((r) => (r.id === id ? updated : r));
    this.saveToDisk();
    return updated;
  }

  public deleteReferral(id: string): boolean {
    const list = this.state.referrals || [];
    if (!list.some((r) => r.id === id)) return false;
    this.state.referrals = list.filter((r) => r.id !== id);
    this.saveToDisk();
    return true;
  }

  public trackTrafficVisit(payload: {
    source?: string;
    medium?: string;
    campaign?: string;
    referralCode?: string;
    device?: DeviceCategory;
    landingView?: string;
  }): { visit: TrafficVisitLog; referrals: ReferralPartner[] } {
    const allowedDevices: DeviceCategory[] = ['mobile', 'tablet', 'desktop'];
    const device: DeviceCategory = allowedDevices.includes(payload.device as DeviceCategory)
      ? (payload.device as DeviceCategory)
      : 'desktop';
    const cleanRef = payload.referralCode
      ? payload.referralCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24)
      : undefined;

    const visit: TrafficVisitLog = {
      id: `trf_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      source: (payload.source || 'direct').trim().toLowerCase().slice(0, 48) || 'direct',
      medium: (payload.medium || 'organic').trim().toLowerCase().slice(0, 48) || 'organic',
      campaign: (payload.campaign || 'portal').trim().toLowerCase().slice(0, 64) || 'portal',
      referralCode: cleanRef || undefined,
      device,
      landingView: (payload.landingView || 'directory').trim().toLowerCase().slice(0, 48) || 'directory',
      createdAt: new Date().toISOString(),
    };

    const existingLogs = this.state.trafficLogs || [];
    this.state.trafficLogs = [visit, ...existingLogs].slice(0, 250);

    if (cleanRef) {
      this.state.referrals = (this.state.referrals || []).map((r) =>
        r.active && r.code.toUpperCase() === cleanRef
          ? { ...r, clicks: r.clicks + 1 }
          : r,
      );
    }

    this.saveToDisk();
    return { visit, referrals: this.state.referrals || [] };
  }

  // ---------------------------------------------------------------------------
  // Modern Home Service Instant Bookings (Urban Company style)
  // ---------------------------------------------------------------------------
  public createServiceBooking(payload: {
    ownerId?: string;
    packageId: string;
    businessId?: string;
    customerName: string;
    customerPhone: string;
    address: string;
    city: string;
    scheduledDate: string;
    timeSlot: string;
    quantity?: number;
    selectedAddOnIds?: string[];
    paymentMode?: 'pay_after_service' | 'upi_online';
    notes?: string;
  }): { ok: boolean; error?: string; booking?: ServiceBooking; inquiry?: InquiryThread } {
    const pkg = findServicePackage(String(payload.packageId || '').trim());
    if (!pkg) {
      return { ok: false, error: 'Selected service package was not found.' };
    }
    const customerName = String(payload.customerName || '').trim().slice(0, 100);
    const customerPhone = String(payload.customerPhone || '').trim().slice(0, 24);
    const address = String(payload.address || '').trim().slice(0, 240);
    const city = String(payload.city || '').trim().slice(0, 80);
    const scheduledDate = String(payload.scheduledDate || '').trim().slice(0, 32);
    const timeSlot = String(payload.timeSlot || '').trim().slice(0, 48);

    if (customerName.length < 2 || customerPhone.replace(/\D/g, '').length < 7) {
      return { ok: false, error: 'Valid customer name and phone number are required.' };
    }
    if (address.length < 4 || city.length < 2 || !scheduledDate || !timeSlot) {
      return { ok: false, error: 'Service address, city, preferred date, and time slot are required.' };
    }

    const gstPercent = this.state.monetizationSettings?.gstPercent ?? 18;
    const qty = Math.min(10, Math.max(1, Math.round(Number(payload.quantity || 1))));
    const pricing = calculateBookingTotal(
      pkg,
      Array.isArray(payload.selectedAddOnIds) ? payload.selectedAddOnIds.map(String) : [],
      qty,
      gstPercent,
    );

    const requestedBiz = payload.businessId
      ? this.state.businesses.find((b) => b.id === payload.businessId)
      : undefined;
    const autoMatched =
      requestedBiz ||
      matchBusinessesForQuote(this.state.businesses, {
        category: pkg.category,
        subService: pkg.subCategory,
        city,
        limit: 1,
      })[0];

    const now = new Date().toISOString();
    const bookingCode = `BG-SVC-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const booking: ServiceBooking = {
      id: `bk_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      bookingCode,
      ownerId: (payload.ownerId || this.state.userProfile.uid).slice(0, 128),
      packageId: pkg.id,
      packageTitle: pkg.title,
      category: pkg.category,
      businessId: autoMatched?.id,
      businessName: autoMatched?.businessName || 'BazaarGrid Verified Home Pro',
      customerName,
      customerPhone,
      address,
      city,
      scheduledDate,
      timeSlot,
      quantity: qty,
      selectedAddOns: pricing.selectedAddOnLabels,
      baseAmountInr: pricing.baseAmountInr,
      addOnsAmountInr: pricing.addOnsAmountInr,
      gstInr: pricing.gstInr,
      totalAmountInr: pricing.totalAmountInr,
      paymentMode: payload.paymentMode === 'upi_online' ? 'upi_online' : 'pay_after_service',
      status: 'confirmed',
      notes: payload.notes ? String(payload.notes).trim().slice(0, 500) : undefined,
      createdAt: now,
      updatedAt: now,
    };

    const existingBookings = this.state.serviceBookings || [];
    this.state.serviceBookings = [booking, ...existingBookings].slice(0, 200);

    // Auto-create linked CRM lead thread so the provider / admin can manage it immediately
    const inquiry: InquiryThread = {
      id: `inq_bk_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      type: 'business_chat',
      targetId: booking.businessId || booking.packageId,
      targetName: `${booking.businessName} — ${booking.packageTitle}`,
      customerName: booking.customerName,
      customerPhone: booking.customerPhone,
      status: 'open',
      leadStage: 'quoted',
      dealValueInr: booking.totalAmountInr,
      updatedAt: now,
      messages: [
        {
          id: `msg_${Date.now()}`,
          sender: 'customer',
          senderName: booking.customerName,
          text: `Instant Booking ${booking.bookingCode}: ${booking.packageTitle} (Qty ${booking.quantity}) on ${booking.scheduledDate} (${booking.timeSlot}) at ${booking.address}, ${booking.city}. Total: ₹${booking.totalAmountInr.toLocaleString('en-IN')}.`,
          createdAt: now,
        },
      ],
    };
    this.state.inquiries = [inquiry, ...this.state.inquiries];

    this.appendActivity(
      'Home Services',
      `Instant booking ${booking.bookingCode} confirmed for ${booking.packageTitle}`,
      `${booking.customerName} · ${booking.scheduledDate} (${booking.timeSlot}) · ₹${booking.totalAmountInr}`,
    );

    return { ok: true, booking, inquiry };
  }

  public updateServiceBookingStatus(
    id: string,
    status: BookingStatus,
    assignedTechnician?: string,
  ): ServiceBooking | null {
    const allowed: BookingStatus[] = [
      'pending',
      'confirmed',
      'assigned',
      'in_progress',
      'completed',
      'cancelled',
    ];
    if (!allowed.includes(status)) return null;
    const list = this.state.serviceBookings || [];
    const target = list.find((b) => b.id === id);
    if (!target) return null;

    const updated: ServiceBooking = {
      ...target,
      status,
      assignedTechnician:
        assignedTechnician !== undefined
          ? String(assignedTechnician).trim().slice(0, 100) || undefined
          : target.assignedTechnician,
      updatedAt: new Date().toISOString(),
    };
    this.state.serviceBookings = list.map((b) => (b.id === id ? updated : b));
    this.appendActivity(
      'Home Services',
      `Booking ${updated.bookingCode} moved to ${status.toUpperCase()}`,
      updated.assignedTechnician ? `Tech: ${updated.assignedTechnician}` : undefined,
    );
    return updated;
  }

  // ---------------------------------------------------------------------------
  // Sulekha-style Multi-Step Quote Requests & Algorithmic Provider Matching
  // ---------------------------------------------------------------------------
  public createQuoteRequest(payload: {
    ownerId?: string;
    category: string;
    subService: string;
    propertyOrScope: string;
    budgetBand: string;
    urgency: QuoteUrgency;
    city: string;
    locality?: string;
    customerName: string;
    customerPhone: string;
    requirements: string;
  }): {
    ok: boolean;
    error?: string;
    quote?: QuoteRequest;
    matchedBusinesses?: BusinessListing[];
    inquiry?: InquiryThread;
  } {
    const category = String(payload.category || '').trim().slice(0, 60);
    const subService = String(payload.subService || '').trim().slice(0, 80);
    const city = String(payload.city || '').trim().slice(0, 80);
    const customerName = String(payload.customerName || '').trim().slice(0, 100);
    const customerPhone = String(payload.customerPhone || '').trim().slice(0, 24);
    const requirements = String(payload.requirements || '').trim().slice(0, 1000);

    if (category.length < 2 || city.length < 2) {
      return { ok: false, error: 'Category and city are required.' };
    }
    if (customerName.length < 2 || customerPhone.replace(/\D/g, '').length < 7) {
      return { ok: false, error: 'Valid name and phone number are required to receive quotes.' };
    }

    const allowedUrgency: QuoteUrgency[] = ['immediate', 'within_3_days', 'this_week', 'flexible'];
    const urgency: QuoteUrgency = allowedUrgency.includes(payload.urgency)
      ? payload.urgency
      : 'within_3_days';

    const matchedBusinesses = matchBusinessesForQuote(this.state.businesses, {
      category,
      subService,
      city,
      limit: 3,
    });

    const now = new Date().toISOString();
    const quoteCode = `BG-QTE-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const quote: QuoteRequest = {
      id: `qt_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      quoteCode,
      ownerId: (payload.ownerId || this.state.userProfile.uid).slice(0, 128),
      category,
      subService: subService || category,
      propertyOrScope: String(payload.propertyOrScope || 'Standard Requirement').trim().slice(0, 100),
      budgetBand: String(payload.budgetBand || 'Flexible').trim().slice(0, 60),
      urgency,
      city,
      locality: String(payload.locality || '').trim().slice(0, 100),
      customerName,
      customerPhone,
      requirements: requirements || `Requesting competitive quotes for ${subService || category}.`,
      matchedBusinessIds: matchedBusinesses.map((b) => b.id),
      matchedBusinessNames: matchedBusinesses.map((b) => b.businessName),
      status: matchedBusinesses.length > 0 ? 'matched' : 'open',
      createdAt: now,
      updatedAt: now,
    };

    const existingQuotes = this.state.quoteRequests || [];
    this.state.quoteRequests = [quote, ...existingQuotes].slice(0, 200);

    const inquiry: InquiryThread = {
      id: `inq_qt_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      type: 'business_chat',
      targetId: matchedBusinesses[0]?.id || quote.id,
      targetName: `Quote ${quote.quoteCode} · ${quote.subService} (${quote.city})`,
      customerName: quote.customerName,
      customerPhone: quote.customerPhone,
      status: 'open',
      leadStage: 'new',
      updatedAt: now,
      messages: [
        {
          id: `msg_${Date.now()}`,
          sender: 'customer',
          senderName: quote.customerName,
          text: `Free Quote Request (${quote.quoteCode}) · Scope: ${quote.propertyOrScope} · Budget: ${quote.budgetBand} · Urgency: ${quote.urgency.replace(/_/g, ' ')} · Locality: ${quote.locality || quote.city}. Notes: ${quote.requirements}`,
          createdAt: now,
        },
      ],
    };
    this.state.inquiries = [inquiry, ...this.state.inquiries];

    this.appendActivity(
      'Sulekha Quotes',
      `Quote ${quote.quoteCode} matched with ${matchedBusinesses.length} verified experts`,
      `${quote.subService} in ${quote.city} (${quote.customerName})`,
    );

    return { ok: true, quote, matchedBusinesses, inquiry };
  }

  public updateQuoteRequestStatus(id: string, status: QuoteStatus): QuoteRequest | null {
    const allowed: QuoteStatus[] = ['open', 'matched', 'quoted', 'booked', 'closed'];
    if (!allowed.includes(status)) return null;
    const list = this.state.quoteRequests || [];
    const target = list.find((q) => q.id === id);
    if (!target) return null;

    const updated: QuoteRequest = {
      ...target,
      status,
      updatedAt: new Date().toISOString(),
    };
    this.state.quoteRequests = list.map((q) => (q.id === id ? updated : q));
    this.appendActivity('Sulekha Quotes', `Quote ${updated.quoteCode} updated to ${status.toUpperCase()}`);
    return updated;
  }
}

