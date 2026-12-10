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
  ownerReply?: string;
  ownerReplyAt?: string;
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
  specialOffer?: string;
  viewsCount?: number;
  callClicks?: number;
  whatsappClicks?: number;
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
  androidSha256Fingerprint?: string;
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

export type LeadStage = 'new' | 'contacted' | 'quoted' | 'won' | 'lost';

export interface InquiryThread {
  id: string;
  type: 'business_chat' | 'job_application' | 'property_visit' | 'support_ticket';
  targetId: string;
  targetName: string;
  customerName: string;
  customerPhone: string;
  status: 'open' | 'replied' | 'resolved';
  leadStage?: LeadStage;
  dealValueInr?: number;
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
  | 'revenue'
  | 'growth'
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

export type BillingItemType = 'plan' | 'whatsapp_credits' | 'sponsored_ad' | 'white_label';
export type BillingCycle = 'monthly' | 'yearly' | 'one_time';
export type PaymentMethod = 'upi_qr' | 'bank_transfer' | 'online_card';
export type OrderStatus = 'paid' | 'pending_verification' | 'rejected' | 'refunded';

export interface CreditPackDefinition {
  id: string;
  name: string;
  credits: number;
  priceInr: number;
  tagline: string;
  popular?: boolean;
}

export interface AdPackageDefinition {
  id: string;
  name: string;
  placement: 'top_banner' | 'directory_spotlight';
  durationDays: number;
  priceInr: number;
  description: string;
}

export interface WhiteLabelPackageDefinition {
  id: string;
  name: string;
  priceInr: number;
  validityDays: number;
  includedCredits: number;
  description: string;
}

export interface MonetizationSettings {
  businessLegalName: string;
  upiId: string;
  upiPayeeName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  bankIfsc: string;
  gstin: string;
  gstPercent: number;
  billingSupportEmail: string;
  razorpayConfigured?: boolean;
  stripeConfigured?: boolean;
}

export interface CouponCode {
  id: string;
  code: string;
  discountType: 'percent' | 'flat';
  value: number;
  minOrderInr: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  createdAt: string;
}

export interface BillingOrder {
  id: string;
  invoiceNumber: string;
  buyerUid: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail?: string;
  itemType: BillingItemType;
  itemId: string;
  itemName: string;
  billingCycle: BillingCycle;
  subtotalInr: number;
  discountInr: number;
  couponCode?: string;
  taxableInr: number;
  gstPercent: number;
  gstInr: number;
  totalInr: number;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  status: OrderStatus;
  fulfilled: boolean;
  adTitle?: string;
  adSubtitle?: string;
  generatedLicenseKey?: string;
  createdAt: string;
  verifiedAt?: string;
  refundedAt?: string;
  refundReason?: string;
}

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

export type DeviceCategory = 'mobile' | 'tablet' | 'desktop';

export interface ReferralPartner {
  id: string;
  code: string;
  partnerName: string;
  partnerPhone: string;
  city: string;
  commissionPercent: number;
  clicks: number;
  signups: number;
  paidConversions: number;
  earnedCommissionInr: number;
  active: boolean;
  createdAt: string;
}

export interface TrafficVisitLog {
  id: string;
  source: string;
  medium: string;
  campaign: string;
  referralCode?: string;
  device: DeviceCategory;
  landingView: string;
  createdAt: string;
}

export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface ServicePackageAddOn {
  id: string;
  label: string;
  priceInr: number;
}

export interface HomeServicePackage {
  id: string;
  title: string;
  category: string;
  subCategory: string;
  basePriceInr: number;
  durationLabel: string;
  warrantyLabel: string;
  summary: string;
  inclusions: string[];
  addOns: ServicePackageAddOn[];
  popular?: boolean;
}

export interface ServiceBooking {
  id: string;
  bookingCode: string;
  ownerId: string;
  packageId: string;
  packageTitle: string;
  category: string;
  businessId?: string;
  businessName: string;
  customerName: string;
  customerPhone: string;
  address: string;
  city: string;
  scheduledDate: string;
  timeSlot: string;
  quantity: number;
  selectedAddOns: string[];
  baseAmountInr: number;
  addOnsAmountInr: number;
  gstInr: number;
  totalAmountInr: number;
  paymentMode: 'pay_after_service' | 'upi_online';
  status: BookingStatus;
  assignedTechnician?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type QuoteUrgency = 'immediate' | 'within_3_days' | 'this_week' | 'flexible';
export type QuoteStatus = 'open' | 'matched' | 'quoted' | 'booked' | 'closed';

export interface QuoteRequest {
  id: string;
  quoteCode: string;
  ownerId: string;
  category: string;
  subService: string;
  propertyOrScope: string;
  budgetBand: string;
  urgency: QuoteUrgency;
  city: string;
  locality: string;
  customerName: string;
  customerPhone: string;
  requirements: string;
  matchedBusinessIds: string[];
  matchedBusinessNames: string[];
  status: QuoteStatus;
  createdAt: string;
  updatedAt: string;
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
  monetizationSettings: MonetizationSettings;
  coupons: CouponCode[];
  billingOrders: BillingOrder[];
  referrals?: ReferralPartner[];
  trafficLogs?: TrafficVisitLog[];
  serviceBookings?: ServiceBooking[];
  quoteRequests?: QuoteRequest[];
}


