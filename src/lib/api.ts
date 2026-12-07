import type {
  AdCampaign,
  BackendState,
  BusinessListing,
  BusinessReview,
  DeliveryReceipt,
  DomainDnsCheckResult,
  FeatureKey,
  FeatureLockConfig,
  GatewayStatus,
  InquiryThread,
  JobPost,
  KycRequest,
  LanguageCode,
  LicenseKey,
  ManagedUser,
  NewsArticle,
  PlanKey,
  PlatformApiSettings,
  PropertyListing,
  SearchKeywordLog,
  ServiceReminder,
  UserProfile,
  WhiteLabelTenant,
} from '../types/directory';

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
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
  addManagedUser: (user: ManagedUser) =>
    apiJson<{ user: ManagedUser }>('/api/users', { method: 'POST', body: JSON.stringify(user) }),
  updateManagedUser: (id: string, patch: Partial<ManagedUser>) =>
    apiJson<{ user: ManagedUser }>(`/api/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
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
};
