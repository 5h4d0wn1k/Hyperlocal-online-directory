export type UserRole = 'super_owner' | 'owner' | 'admin' | 'sub_admin' | 'customer';

export type PlanTier = 'Standard' | 'Royal' | 'Premium' | 'Super Premium';
export type PlanKey = 'standard' | 'royal' | 'premium' | 'super_premium';

export type BusinessType = 'Service' | 'Product' | 'Both' | 'B2B' | 'B2C';
export type LanguageCode = 'en' | 'hi' | 'mr';

export type PublicVertical = 'directory' | 'jobs' | 'real_estate' | 'pg_hostel' | 'news' | 'plans' | 'help';

export type FeatureKey =
  | 'one_page_website'
  | 'custom_domain'
  | 'video_url'
  | 'verified_stamp'
  | 'whatsapp_reminders'
  | 'sms_api'
  | 'excel_bulk_upload'
  | 'job_posting'
  | 'real_estate_posting'
  | 'white_labeling'
  | 'key_generation';

export interface FeatureLockConfig {
  key: FeatureKey;
  label: string;
  description: string;
  minPlan: PlanTier;
  globallyLocked: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  role: UserRole;
  planTier: PlanKey;
  whatsappBalance: number;
  kycStatus: 'unsubmitted' | 'pending' | 'verified' | 'rejected';
  activeLicenseKey?: string;
  language?: LanguageCode;
  createdAt?: string;
  updatedAt?: string;
}

export interface BusinessReview {
  id: string;
  businessId: string;
  authorName: string;
  rating: number;
  comment: string;
  verifiedCustomer?: boolean;
  createdAt: string;
}

export interface BusinessListing {
  id: string;
  ownerId: string;
  businessName: string;
  businessType: BusinessType;
  category: string;
  subCategory: string;
  ownerName: string;
  address: string;
  village?: string;
  city: string;
  state: string;
  mobile: string;
  alternateNo?: string;
  whatsappNo: string;
  details: string;
  services: string[];
  experienceStartYear: number;
  openTime: string;
  closeTime: string;
  bigPhotoUrl: string;
  photos: string[];
  videoUrl?: string;
  verified: boolean;
  tier: PlanTier;
  customDomain?: string;
  domainVerified?: boolean;
  websiteEnabled: boolean;
  websiteTagline?: string;
  websiteTheme?: string;
  status: 'active' | 'pending' | 'suspended';
  reviews?: BusinessReview[];
  createdAt: string;
  updatedAt: string;
}

export interface JobPost {
  id: string;
  ownerId: string;
  title: string;
  company: string;
  category: string;
  jobType: 'Full-Time' | 'Part-Time' | 'Contract' | 'Remote';
  salaryRange: string;
  experience: string;
  city: string;
  state: string;
  contactPhone: string;
  whatsappNo?: string;
  description: string;
  status: 'open' | 'closed';
  createdAt: string;
}

export interface PropertyListing {
  id: string;
  ownerId: string;
  vertical: 'real_estate' | 'pg_hostel';
  title: string;
  listingMode: 'Buy' | 'Rent' | 'Commercial' | 'Plot' | 'Boys PG' | 'Girls PG' | 'Co-Living';
  priceLabel: string;
  areaOrSharing: string;
  address: string;
  city: string;
  state: string;
  ownerName: string;
  contactPhone: string;
  whatsappNo?: string;
  photoUrl: string;
  amenities: string[];
  verified: boolean;
  createdAt: string;
}

export type NewsFormat = 'text_only' | 'text_image' | 'text_youtube';

export interface NewsArticle {
  id: string;
  authorId: string;
  authorName: string;
  format: NewsFormat;
  headline: string;
  body: string;
  category: string;
  imageUrl?: string;
  youtubeUrl?: string;
  publishedAt: string;
}

export interface AdCampaign {
  id: string;
  ownerId: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetUrl?: string;
  placement: 'top_banner' | 'directory_spotlight' | 'sidebar';
  category?: string;
  active: boolean;
  clicks: number;
  createdAt: string;
}

export interface ServiceReminder {
  id: string;
  ownerId: string;
  businessName: string;
  customerName: string;
  customerPhone: string;
  serviceType: string;
  nextDueDate: string;
  channel: 'whatsapp_api' | 'sms_api' | 'both';
  message: string;
  status: 'scheduled' | 'sent' | 'completed';
  createdAt: string;
}

export interface SearchKeywordLog {
  id: string;
  keyword: string;
  vertical: 'directory' | 'jobs' | 'real_estate' | 'pg_hostel' | 'news';
  cityFilter?: string;
  resultCount: number;
  searchedDate: string;
  createdAt: string;
}

export interface KycRequest {
  id: string;
  ownerId: string;
  businessId: string;
  businessName: string;
  applicantName: string;
  documentType: 'Aadhaar' | 'PAN' | 'GST Certificate' | 'Trade License';
  documentNumber: string;
  status: 'pending' | 'verified' | 'rejected';
  submittedAt: string;
}

export interface LicenseKey {
  id: string;
  keyCode: string;
  planTier: 'Royal' | 'Premium' | 'Super Premium' | 'White-Label';
  validityDays: number;
  whatsappCredits: number;
  assignedBrand?: string;
  status: 'active' | 'redeemed' | 'revoked';
  createdBy: string;
  createdAt: string;
}

export interface WhiteLabelTenant {
  id: string;
  brandName: string;
  domain: string;
  accentHex: string;
  supportPhone: string;
  androidPackageId: string;
  iosBundleId: string;
  webviewUrl: string;
  active: boolean;
  createdBy: string;
  createdAt: string;
}

export interface PlatformApiSettings {
  whatsappProvider: string;
  whatsappEndpoint: string;
  smsProvider: string;
  smsSenderId: string;
}

export interface ActivityLog {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
  module: string;
  action: string;
  details?: string;
  createdAt: string;
}

export interface PlanDefinition {
  tier: PlanTier;
  key: PlanKey;
  audience: string;
  monthlyPriceInr: number;
  yearlyPriceInr: number;
  maxListings: number;
  maxPhotos: number;
  whatsappCredits: number;
  includesOnePageSite: boolean;
  includesCustomDomain: boolean;
  includesVideoUrl: boolean;
  includesVerifiedPriority: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'customer' | 'business';
  senderName: string;
  text: string;
  createdAt: string;
}

export interface InquiryThread {
  id: string;
  type: 'business_chat' | 'job_application' | 'property_visit' | 'support_ticket';
  targetId: string;
  targetName: string;
  customerName: string;
  customerPhone: string;
  status: 'open' | 'replied' | 'resolved';
  messages: ChatMessage[];
  updatedAt: string;
}

export interface ManagedUser {
  id: string;
  displayName: string;
  email: string;
  phone: string;
  role: UserRole;
  planTier: PlanTier;
  whatsappBalance: number;
  kycStatus: 'unsubmitted' | 'pending' | 'verified' | 'rejected';
  active: boolean;
  createdAt: string;
}

export type AdminTab =
  | 'overview'
  | 'my_businesses'
  | 'website_builder'
  | 'inquiries'
  | 'reminders'
  | 'feature_locks'
  | 'kyc'
  | 'search_logs'
  | 'ads_news'
  | 'excel'
  | 'users'
  | 'white_label'
  | 'license_keys'
  | 'activity_logs';

export type DirectorySortOption = 'featured' | 'rating' | 'experience' | 'newest' | 'name';

export interface DeliveryReceipt {
  id: string;
  messageId: string;
  gateway: string;
  mode: 'live_meta_api' | 'live_sms_api' | 'sandbox_gateway';
  channel: ServiceReminder['channel'];
  recipientName: string;
  recipientPhone: string;
  creditsDeducted: number;
  summary: string;
  status: 'delivered' | 'queued' | 'failed';
  createdAt: string;
}

export interface DomainDnsCheckResult {
  domain: string;
  valid: boolean;
  resolved: boolean;
  cnameRecords: string[];
  aRecords: string[];
  txtRecords: string[];
  recommendedTarget: string;
  checkedAt: string;
  message: string;
}

export interface GatewayStatus {
  whatsappLiveConfigured: boolean;
  smsLiveConfigured: boolean;
  serverPersistenceActive: boolean;
}

export interface BackendState {
  userProfile: UserProfile;
  businesses: BusinessListing[];
  jobs: JobPost[];
  properties: PropertyListing[];
  news: NewsArticle[];
  ads: AdCampaign[];
  reminders: ServiceReminder[];
  featureLocks: Record<FeatureKey, FeatureLockConfig>;
  kycRequests: KycRequest[];
  searchLogs: SearchKeywordLog[];
  licenseKeys: LicenseKey[];
  whiteLabels: WhiteLabelTenant[];
  activeWhiteLabelId: string;
  apiSettings: PlatformApiSettings;
  activityLogs: ActivityLog[];
  inquiries: InquiryThread[];
  managedUsers: ManagedUser[];
  deliveryReceipts: DeliveryReceipt[];
}
