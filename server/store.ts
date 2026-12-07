import fs from 'node:fs';
import path from 'node:path';
import type {
  ActivityLog,
  AdCampaign,
  BackendState,
  BusinessListing,
  BusinessReview,
  DeliveryReceipt,
  FeatureKey,
  FeatureLockConfig,
  InquiryThread,
  JobPost,
  KycRequest,
  LanguageCode,
  LicenseKey,
  ManagedUser,
  NewsArticle,
  PlanKey,
  PlanTier,
  PlatformApiSettings,
  PropertyListing,
  SearchKeywordLog,
  ServiceReminder,
  UserRole,
  WhiteLabelTenant,
} from '../src/types/directory';
import {
  DEFAULT_SERVER_PROFILE,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_ADS,
  INITIAL_API_SETTINGS,
  INITIAL_BUSINESSES,
  INITIAL_DELIVERY_RECEIPTS,
  INITIAL_FEATURE_LOCKS,
  INITIAL_INQUIRIES,
  INITIAL_JOBS,
  INITIAL_KYC_REQUESTS,
  INITIAL_LICENSE_KEYS,
  INITIAL_MANAGED_USERS,
  INITIAL_NEWS,
  INITIAL_PROPERTIES,
  INITIAL_REMINDERS,
  INITIAL_SEARCH_LOGS,
  INITIAL_WHITE_LABELS,
} from '../src/data/seedData';
import { calculateBulkReminderDispatch, formatIsoDate } from '../src/utils/domain';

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
  });
}

export class DirectoryStore {
  private readonly filePath: string | null;
  private state: BackendState;

  constructor(filePath: string | null = path.resolve(process.cwd(), 'data', 'bazaargrid-store.json')) {
    this.filePath = filePath;
    this.state = this.loadFromDisk();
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
      updatedAt: new Date().toISOString(),
    };
    this.state.inquiries = this.state.inquiries.map((t) => (t.id === threadId ? updated : t));
    this.appendActivity('Inquiries', `Marked thread ${threadId} as resolved`);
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
}
