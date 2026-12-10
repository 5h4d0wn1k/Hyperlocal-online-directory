import type {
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
  DomainDnsCheckResult,
  FeatureKey,
  FeatureLockConfig,
  GatewayStatus,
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
  UserProfile,
  WhiteLabelTenant,
} from '../types/directory';
import type { OrderQuote, ResolvedCatalogItem } from '../utils/billing';

let inMemoryAuthToken: string | null = null;

export function setApiAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const authHeaders: Record<string, string> = inMemoryAuthToken
    ? { Authorization: `Bearer ${inMemoryAuthToken}` }
    : {};
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...(init?.headers || {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export interface BootstrapResponse {
  state: BackendState;
  gatewayStatus: GatewayStatus;
  analytics: {
    topKeywords: { keyword: string; count: number; lastDate: string }[];
    totalBusinesses: number;
    verifiedBusinesses: number;
    liveMicrosites: number;
    openInquiries: number;
    deliveredReceipts: number;
  };
}

export const api = {
  bootstrap: () => apiJson<BootstrapResponse>('/api/bootstrap'),

  // Account Auth (scrypt + in-memory Bearer session)
  registerAccount: (payload: {
    displayName: string;
    email: string;
    phone?: string;
    password: string;
  }) =>
    apiJson<{
      ok: boolean;
      token: string;
      userProfile: UserProfile;
      managedUser?: ManagedUser;
    }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  loginAccount: (payload: { email: string; password: string }) =>
    apiJson<{
      ok: boolean;
      token: string;
      userProfile: UserProfile;
    }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getCurrentSession: () =>
    apiJson<{ ok: boolean; userProfile: UserProfile }>('/api/auth/me'),
  logoutAccount: () =>
    apiJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  // Businesses & Reviews
  createBusiness: (business: BusinessListing) =>
    apiJson<{ business: BusinessListing }>('/api/businesses', {
      method: 'POST',
      body: JSON.stringify(business),
    }),
  updateBusiness: (id: string, business: BusinessListing) =>
    apiJson<{ business: BusinessListing }>(`/api/businesses/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(business),
    }),
  deleteBusiness: (id: string) =>
    apiJson<{ ok: boolean }>(`/api/businesses/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  bulkImportBusinesses: (rows: BusinessListing[]) =>
    apiJson<{ importedCount: number; businesses: BusinessListing[] }>('/api/businesses/bulk', {
      method: 'POST',
      body: JSON.stringify({ rows }),
    }),
  addBusinessReview: (
    businessId: string,
    payload: { authorName: string; rating: number; comment: string },
  ) =>
    apiJson<{ review: BusinessReview }>(`/api/businesses/${encodeURIComponent(businessId)}/reviews`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  replyBusinessReview: (businessId: string, reviewId: string, replyText: string) =>
    apiJson<{ review: BusinessReview }>(
      `/api/businesses/${encodeURIComponent(businessId)}/reviews/${encodeURIComponent(reviewId)}/reply`,
      {
        method: 'PATCH',
        body: JSON.stringify({ replyText }),
      },
    ),
  engageBusiness: (businessId: string, metric: 'view' | 'call' | 'whatsapp') =>
    apiJson<{ business: BusinessListing }>(
      `/api/businesses/${encodeURIComponent(businessId)}/engage`,
      {
        method: 'POST',
        body: JSON.stringify({ metric }),
      },
    ),

  // Jobs
  addJob: (job: JobPost) =>
    apiJson<{ job: JobPost }>('/api/jobs', { method: 'POST', body: JSON.stringify(job) }),
  toggleJob: (id: string) =>
    apiJson<{ job: JobPost }>(`/api/jobs/${encodeURIComponent(id)}/toggle`, { method: 'PATCH' }),
  deleteJob: (id: string) =>
    apiJson<{ ok: boolean }>(`/api/jobs/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Properties & PG/Hostel
  addProperty: (prop: PropertyListing) =>
    apiJson<{ property: PropertyListing }>('/api/properties', {
      method: 'POST',
      body: JSON.stringify(prop),
    }),
  toggleVerifyProperty: (id: string) =>
    apiJson<{ property: PropertyListing }>(`/api/properties/${encodeURIComponent(id)}/verify`, {
      method: 'PATCH',
    }),
  deleteProperty: (id: string) =>
    apiJson<{ ok: boolean }>(`/api/properties/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // News & Ads
  addNews: (article: NewsArticle) =>
    apiJson<{ article: NewsArticle }>('/api/news', { method: 'POST', body: JSON.stringify(article) }),
  deleteNews: (id: string) =>
    apiJson<{ ok: boolean }>(`/api/news/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  addAd: (ad: AdCampaign) =>
    apiJson<{ ad: AdCampaign }>('/api/ads', { method: 'POST', body: JSON.stringify(ad) }),
  toggleAd: (id: string) =>
    apiJson<{ ad: AdCampaign }>(`/api/ads/${encodeURIComponent(id)}/toggle`, { method: 'PATCH' }),
  clickAd: (id: string) =>
    apiJson<{ ad: AdCampaign }>(`/api/ads/${encodeURIComponent(id)}/click`, { method: 'POST' }),

  // Reminders & Messaging Gateway
  addReminder: (rem: ServiceReminder) =>
    apiJson<{ reminder: ServiceReminder }>('/api/reminders', {
      method: 'POST',
      body: JSON.stringify(rem),
    }),
  completeReminder: (id: string) =>
    apiJson<{ reminder: ServiceReminder }>(`/api/reminders/${encodeURIComponent(id)}/complete`, {
      method: 'PATCH',
    }),
  deleteReminder: (id: string) =>
    apiJson<{ ok: boolean }>(`/api/reminders/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  dispatchReminder: (reminderId: string) =>
    apiJson<{ ok: boolean; balance: number; reminder?: ServiceReminder; receipt: DeliveryReceipt }>(
      `/api/messaging/dispatch/${encodeURIComponent(reminderId)}`,
      { method: 'POST' },
    ),
  bulkDispatchReminders: () =>
    apiJson<{
      dispatched: number;
      shortfall: number;
      balance: number;
      receipt?: DeliveryReceipt;
      reminders?: ServiceReminder[];
    }>('/api/messaging/bulk-dispatch', { method: 'POST' }),
  testGateway: (phone: string, channel: ServiceReminder['channel']) =>
    apiJson<{ ok: boolean; receipt: DeliveryReceipt; gatewayStatus: GatewayStatus }>(
      '/api/messaging/test',
      { method: 'POST', body: JSON.stringify({ phone, channel }) },
    ),
  topUpBalance: (amount: number) =>
    apiJson<{ balance: number }>('/api/messaging/topup', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    }),

  // Inquiries & Chat
  upsertInquiry: (payload: {
    type: InquiryThread['type'];
    targetId: string;
    targetName: string;
    customerName: string;
    customerPhone: string;
    text: string;
  }) =>
    apiJson<{ thread: InquiryThread }>('/api/inquiries', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  replyInquiry: (threadId: string, text: string, responderName: string) =>
    apiJson<{ thread: InquiryThread }>(`/api/inquiries/${encodeURIComponent(threadId)}/reply`, {
      method: 'POST',
      body: JSON.stringify({ text, responderName }),
    }),
  resolveInquiry: (threadId: string) =>
    apiJson<{ thread: InquiryThread }>(`/api/inquiries/${encodeURIComponent(threadId)}/resolve`, {
      method: 'PATCH',
    }),
  updateInquiryStage: (threadId: string, leadStage: LeadStage, dealValueInr?: number) =>
    apiJson<{ thread: InquiryThread }>(`/api/inquiries/${encodeURIComponent(threadId)}/stage`, {
      method: 'PATCH',
      body: JSON.stringify({ leadStage, dealValueInr }),
    }),

  // KYC, Search Logs, License Keys, White Labels, Users, Config
  submitKyc: (req: KycRequest) =>
    apiJson<{ kyc: KycRequest }>('/api/kyc', { method: 'POST', body: JSON.stringify(req) }),
  decideKyc: (id: string, status: 'verified' | 'rejected') =>
    apiJson<{ kyc: KycRequest; businesses: BusinessListing[] }>(
      `/api/kyc/${encodeURIComponent(id)}/decide`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
    ),
  logSearch: (payload: {
    keyword: string;
    vertical: SearchKeywordLog['vertical'];
    cityFilter: string;
    resultCount: number;
  }) =>
    apiJson<{ log: SearchKeywordLog }>('/api/search-logs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  addLicenseKey: (key: LicenseKey) =>
    apiJson<{ key: LicenseKey }>('/api/license-keys', { method: 'POST', body: JSON.stringify(key) }),
  revokeLicenseKey: (id: string) =>
    apiJson<{ key: LicenseKey }>(`/api/license-keys/${encodeURIComponent(id)}/revoke`, {
      method: 'PATCH',
    }),
  redeemLicenseKey: (code: string) =>
    apiJson<{
      ok: boolean;
      message: string;
      userProfile?: UserProfile;
      licenseKey?: LicenseKey;
    }>('/api/license-keys/redeem', { method: 'POST', body: JSON.stringify({ code }) }),
  createWhiteLabel: (tenant: WhiteLabelTenant) =>
    apiJson<{ tenant: WhiteLabelTenant }>('/api/white-labels', {
      method: 'POST',
      body: JSON.stringify(tenant),
    }),
  activateWhiteLabel: (id: string) =>
    apiJson<{ tenant: WhiteLabelTenant }>(`/api/white-labels/${encodeURIComponent(id)}/activate`, {
      method: 'PATCH',
    }),
  updateWhiteLabel: (id: string, patch: Partial<WhiteLabelTenant>) =>
    apiJson<{ tenant: WhiteLabelTenant }>(`/api/white-labels/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  addManagedUser: (user: ManagedUser) =>
    apiJson<{ user: ManagedUser }>('/api/users', { method: 'POST', body: JSON.stringify(user) }),
  updateManagedUser: (id: string, patch: Partial<ManagedUser>) =>
    apiJson<{ user: ManagedUser }>(`/api/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteManagedUser: (id: string) =>
    apiJson<{ ok: boolean }>(`/api/users/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  updateFeatureLock: (key: FeatureKey, patch: Partial<FeatureLockConfig>) =>
    apiJson<{ lock: FeatureLockConfig }>(`/api/feature-locks/${encodeURIComponent(key)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  updateApiSettings: (settings: PlatformApiSettings) =>
    apiJson<{ apiSettings: PlatformApiSettings }>('/api/api-settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),
  updateProfile: (patch: {
    displayName?: string;
    phone?: string;
    language?: LanguageCode;
    planTier?: PlanKey;
  }) =>
    apiJson<{ userProfile: UserProfile }>('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),
  verifyDomainDns: (domain: string, businessId?: string) =>
    apiJson<DomainDnsCheckResult>('/api/domains/verify', {
      method: 'POST',
      body: JSON.stringify({ domain, businessId }),
    }),
  resetDatabase: () =>
    apiJson<{ ok: boolean; state: BackendState }>('/api/backup/reset', { method: 'POST' }),

  // SaaS Monetization & Billing
  quoteCheckout: (payload: {
    itemType: BillingItemType;
    itemId: string;
    billingCycle?: BillingCycle;
    couponCode?: string;
  }) =>
    apiJson<{ item: ResolvedCatalogItem; quote: OrderQuote }>('/api/billing/quote', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  createCheckoutOrder: (payload: {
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
  }) =>
    apiJson<{
      ok: boolean;
      order: BillingOrder;
      userProfile?: UserProfile;
      ads?: AdCampaign[];
      licenseKeys?: LicenseKey[];
      coupons?: CouponCode[];
    }>('/api/billing/checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  verifyBillingOrder: (id: string, decision: 'paid' | 'rejected') =>
    apiJson<{
      ok: boolean;
      order: BillingOrder;
      userProfile?: UserProfile;
      ads?: AdCampaign[];
      licenseKeys?: LicenseKey[];
    }>(`/api/billing/orders/${encodeURIComponent(id)}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ decision }),
    }),
  refundBillingOrder: (id: string, reason?: string) =>
    apiJson<{
      ok: boolean;
      order: BillingOrder;
      userProfile?: UserProfile;
    }>(`/api/billing/orders/${encodeURIComponent(id)}/refund`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  updateMonetizationSettings: (settings: Partial<MonetizationSettings>) =>
    apiJson<{ monetizationSettings: MonetizationSettings }>('/api/billing/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),
  addCoupon: (payload: {
    code: string;
    discountType: 'percent' | 'flat';
    value: number;
    minOrderInr: number;
    maxUses: number;
  }) =>
    apiJson<{ coupon: CouponCode }>('/api/billing/coupons', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  toggleCoupon: (id: string) =>
    apiJson<{ coupon: CouponCode }>(`/api/billing/coupons/${encodeURIComponent(id)}/toggle`, {
      method: 'PATCH',
    }),
  deleteCoupon: (id: string) =>
    apiJson<{ ok: boolean }>(`/api/billing/coupons/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Growth, Affiliate Referrals & Multi-Device Traffic Attribution
  createReferral: (payload: {
    partnerName: string;
    partnerPhone: string;
    city: string;
    commissionPercent: number;
    code?: string;
  }) =>
    apiJson<{ referral: ReferralPartner }>('/api/growth/referrals', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  toggleReferral: (id: string) =>
    apiJson<{ referral: ReferralPartner }>(`/api/growth/referrals/${encodeURIComponent(id)}/toggle`, {
      method: 'PATCH',
    }),
  deleteReferral: (id: string) =>
    apiJson<{ ok: boolean }>(`/api/growth/referrals/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  trackVisit: (payload: {
    source?: string;
    medium?: string;
    campaign?: string;
    referralCode?: string;
    device?: DeviceCategory;
    landingView?: string;
  }) =>
    apiJson<{ visit: TrafficVisitLog; referrals: ReferralPartner[] }>('/api/growth/visit', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Modern Home Services & Sulekha Quote Matching
  createServiceBooking: (payload: {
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
  }) =>
    apiJson<{ ok: boolean; booking: ServiceBooking; inquiry?: InquiryThread }>('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateServiceBookingStatus: (id: string, status: BookingStatus, assignedTechnician?: string) =>
    apiJson<{ booking: ServiceBooking }>(`/api/bookings/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, assignedTechnician }),
    }),
  createQuoteRequest: (payload: {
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
  }) =>
    apiJson<{
      ok: boolean;
      quote: QuoteRequest;
      matchedBusinesses: BusinessListing[];
      inquiry?: InquiryThread;
    }>('/api/quotes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateQuoteRequestStatus: (id: string, status: QuoteStatus) =>
    apiJson<{ quote: QuoteRequest }>(`/api/quotes/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};

