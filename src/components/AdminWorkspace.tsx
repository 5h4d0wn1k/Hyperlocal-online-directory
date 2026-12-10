import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BadgeCheck,
  BarChart3,
  Bell,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  Globe,
  IndianRupee,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Server,
  Share2,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Unlock,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  ActivityLog,
  AdCampaign,
  AdminTab,
  BillingOrder,
  BookingStatus,
  BusinessListing,
  CouponCode,
  DeliveryReceipt,
  DomainDnsCheckResult,
  FeatureKey,
  FeatureLockConfig,
  GatewayStatus,
  InquiryThread,
  KycRequest,
  LanguageCode,
  LeadStage,
  LicenseKey,
  ManagedUser,
  MonetizationSettings,
  NewsArticle,
  NewsFormat,
  PlanTier,
  PlatformApiSettings,
  QuoteRequest,
  QuoteStatus,
  ReferralPartner,
  SearchKeywordLog,
  ServiceBooking,
  ServiceReminder,
  TrafficVisitLog,
  UserProfile,
  UserRole,
  WhiteLabelTenant,
} from '../types/directory';
import {
  aggregateTopKeywords,
  buildWhatsAppUrl,
  calculateBulkReminderDispatch,
  canAccessAdminTab,
  generateLicenseKey,
  getCategoryTemplate,
  isFeatureUnlocked,
  normalizeDomain,
  parseImportedBusinessRows,
  ROLE_LABELS,
  ROLE_RANK,
  validateDomainName,
} from '../utils/domain';
import {
  downloadBusinessTemplateExcel,
  exportBusinessesToExcel,
  exportSearchLogsToExcel,
  readExcelFileRows,
} from '../utils/excel';
import { LANGUAGE_LABELS, type Dictionary } from '../utils/i18n';
import { GENERATED_IMAGES } from '../data/seedData';
import { AdminGrowthPanel } from './AdminGrowthPanel';
import { AdminInquiriesPanel } from './AdminInquiriesPanel';
import { AdminLaunchCenterPanel } from './AdminLaunchCenterPanel';
import { AdminRevenuePanel } from './AdminRevenuePanel';
import { AdminTeamUsersPanel } from './AdminTeamUsersPanel';
import { BrandMark } from './BrandMark';
import { SafeImage } from './SafeImage';

interface AdminWorkspaceProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  onExitWorkspace: () => void;
  userProfile: UserProfile;
  effectiveRole: UserRole;
  onChangePreviewRole: (role: UserRole) => void;
  isFirebaseSignedIn: boolean;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  dict: Dictionary;
  businesses: BusinessListing[];
  reminders: ServiceReminder[];
  featureLocks: Record<FeatureKey, FeatureLockConfig>;
  kycRequests: KycRequest[];
  searchLogs: SearchKeywordLog[];
  ads: AdCampaign[];
  news: NewsArticle[];
  licenseKeys: LicenseKey[];
  whiteLabels: WhiteLabelTenant[];
  activeWhiteLabelId: string;
  apiSettings: PlatformApiSettings;
  activityLogs: ActivityLog[];
  inquiries: InquiryThread[];
  managedUsers: ManagedUser[];
  gatewayStatus: GatewayStatus;
  deliveryReceipts: DeliveryReceipt[];
  monetizationSettings: MonetizationSettings;
  coupons: CouponCode[];
  billingOrders: BillingOrder[];
  onSaveMonetizationSettings: (patch: Partial<MonetizationSettings>) => void;
  onVerifyBillingOrder: (orderId: string, decision: 'paid' | 'rejected') => void;
  onRefundBillingOrder?: (orderId: string, reason: string) => void;
  onAddCoupon: (payload: {
    code: string;
    discountType: 'percent' | 'flat';
    value: number;
    minOrderInr: number;
    maxUses: number;
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onToggleCoupon: (id: string) => void;
  onDeleteCoupon: (id: string) => void;
  onOpenAddBusiness: () => void;
  onOpenEditBusiness: (biz: BusinessListing) => void;
  onOpenWebsite: (biz: BusinessListing) => void;
  onCopyMicrositeLink: (biz: BusinessListing) => void;
  onVerifyDomainDns: (domain: string, businessId: string) => Promise<DomainDnsCheckResult>;
  onUpdateBusiness: (biz: BusinessListing) => void;
  onDeleteBusiness: (id: string) => void;
  onBulkImportBusinesses: (rows: BusinessListing[]) => void;
  onUpdateProfile: (patch: { displayName: string; phone: string; language: LanguageCode }) => void;
  onResetDemoData: () => void;
  onReplyInquiry: (threadId: string, text: string) => void;
  onResolveInquiry: (threadId: string) => void;
  onUpdateInquiryStage?: (threadId: string, leadStage: LeadStage, dealValueInr?: number) => void;
  serviceBookings?: ServiceBooking[];
  quoteRequests?: QuoteRequest[];
  onUpdateBookingStatus?: (
    bookingId: string,
    status: BookingStatus,
    assignedTechnician?: string,
  ) => void;
  onUpdateQuoteStatus?: (quoteId: string, status: QuoteStatus) => void;
  onAddReminder: (rem: ServiceReminder) => void;
  onSendReminderNow: (rem: ServiceReminder) => Promise<DeliveryReceipt | null> | void;
  onSendAllDueReminders: () =>
    | Promise<{ dispatched: number; shortfall: number; receipt?: DeliveryReceipt }>
    | { dispatched: number; shortfall: number; receipt?: DeliveryReceipt };
  onTestGateway: (phone: string, channel: ServiceReminder['channel']) => Promise<DeliveryReceipt | null>;
  onCompleteReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onTopUpWhatsappBalance: (amount: number) => void;
  onSaveApiSettings: (settings: PlatformApiSettings) => void;
  onUpdateFeatureLock: (key: FeatureKey, patch: Partial<FeatureLockConfig>) => void;
  onSubmitKyc: (req: KycRequest) => void;
  onDecideKyc: (id: string, status: 'verified' | 'rejected') => void;
  onAddAd: (ad: AdCampaign) => void;
  onToggleAd: (id: string) => void;
  onAddNews: (article: NewsArticle) => void;
  onAddManagedUser: (user: ManagedUser) => void;
  onUpdateManagedUser: (id: string, patch: Partial<ManagedUser>) => void;
  onDeleteManagedUser: (id: string) => void;
  onGenerateLicenseKey: (key: LicenseKey) => void;
  onRevokeLicenseKey: (id: string) => void;
  onRedeemLicenseKey: (
    code: string,
  ) => Promise<{ ok: boolean; message: string }> | { ok: boolean; message: string };
  onCreateWhiteLabel: (tenant: WhiteLabelTenant) => void;
  onActivateWhiteLabel: (id: string) => void;
  onUpdateWhiteLabel: (id: string, patch: Partial<WhiteLabelTenant>) => void;
  referrals: ReferralPartner[];
  trafficLogs: TrafficVisitLog[];
  onCreateReferral: (payload: {
    partnerName: string;
    partnerPhone: string;
    city: string;
    commissionPercent: number;
    code?: string;
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onToggleReferral: (id: string) => void;
  onDeleteReferral: (id: string) => void;
}

const PLAN_KEY_TO_TIER: Record<UserProfile['planTier'], PlanTier> = {
  standard: 'Standard',
  royal: 'Royal',
  premium: 'Premium',
  super_premium: 'Super Premium',
};

export function AdminWorkspace(props: AdminWorkspaceProps) {
  const {
    activeTab,
    onSelectTab,
    onExitWorkspace,
    userProfile,
    effectiveRole,
    onChangePreviewRole,
    isFirebaseSignedIn,
    onGoogleSignIn,
    onGoogleSignOut,
    language,
    onChangeLanguage,
    dict,
    businesses,
    reminders,
    featureLocks,
    kycRequests,
    searchLogs,
    ads,
    news,
    licenseKeys,
    whiteLabels,
    activeWhiteLabelId,
    apiSettings,
    activityLogs,
    inquiries,
    managedUsers,
    gatewayStatus,
    deliveryReceipts,
    monetizationSettings,
    coupons,
    billingOrders,
  } = props;

  const userPlanTier = PLAN_KEY_TO_TIER[userProfile.planTier];
  const isSubAdminOrUp = ROLE_RANK[effectiveRole] >= ROLE_RANK.sub_admin;
  const isAdminOrUp = ROLE_RANK[effectiveRole] >= ROLE_RANK.admin;
  const isOwnerOrUp = ROLE_RANK[effectiveRole] >= ROLE_RANK.owner;

  const openInquiriesCount = inquiries.filter((i) => i.status !== 'resolved').length;
  const pendingBillingCount = billingOrders.filter(
    (o) => o.status === 'pending_verification',
  ).length;

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: `Overview & ${dict.myProfile}`, icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      id: 'revenue',
      label: 'Revenue & Billing',
      icon: <IndianRupee className="w-4 h-4" />,
      badge: pendingBillingCount > 0 ? pendingBillingCount : undefined,
    },
    { id: 'growth', label: 'Growth & Marketing', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'my_businesses', label: dict.myBusinessList, icon: <Building2 className="w-4 h-4" /> },
    { id: 'website_builder', label: 'One-Page Website Builder', icon: <Globe className="w-4 h-4" /> },
    {
      id: 'inquiries',
      label: dict.inquiriesInbox,
      icon: <MessageSquare className="w-4 h-4" />,
      badge: openInquiriesCount > 0 ? openInquiriesCount : undefined,
    },
    { id: 'reminders', label: `${dict.serviceReminders} & API`, icon: <Bell className="w-4 h-4" /> },
    { id: 'kyc', label: dict.kycVerification, icon: <UserCheck className="w-4 h-4" /> },
    { id: 'search_logs', label: dict.searchLogs, icon: <Search className="w-4 h-4" /> },
    { id: 'ads_news', label: 'Ads & News Desk', icon: <Megaphone className="w-4 h-4" /> },
    { id: 'feature_locks', label: dict.featureLocks, icon: <Lock className="w-4 h-4" /> },
    { id: 'excel', label: dict.excelTools, icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'users', label: dict.teamUsers, icon: <Users className="w-4 h-4" /> },
    { id: 'white_label', label: 'App & Web Launch', icon: <Palette className="w-4 h-4" /> },
    { id: 'license_keys', label: dict.keyGeneration, icon: <KeyRound className="w-4 h-4" /> },
    { id: 'activity_logs', label: 'Activity Logs', icon: <Activity className="w-4 h-4" /> },
  ];

  const visibleNav = navItems.filter((item) => canAccessAdminTab(effectiveRole, item.id));
  const safeActiveTab = canAccessAdminTab(effectiveRole, activeTab) ? activeTab : 'overview';

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileNameDraft, setProfileNameDraft] = useState(userProfile.displayName);
  const [profilePhoneDraft, setProfilePhoneDraft] = useState(userProfile.phone || '');
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteBizId, setConfirmDeleteBizId] = useState<string>('');
  const [dispatchReceipt, setDispatchReceipt] = useState<{
    messageId: string;
    gateway: string;
    creditsDeducted: number;
    summary: string;
    timestamp: string;
  } | null>(null);

  // Local form states for workspace sub-panels
  const [selectedSiteBizId, setSelectedSiteBizId] = useState(businesses[0]?.id || '');
  const selectedSiteBiz = businesses.find((b) => b.id === selectedSiteBizId) || businesses[0] || null;
  const [domainDraft, setDomainDraft] = useState(selectedSiteBiz?.customDomain || '');
  const [taglineDraft, setTaglineDraft] = useState(selectedSiteBiz?.websiteTagline || '');
  const [siteSavedMsg, setSiteSavedMsg] = useState('');
  const [dnsCheckLoading, setDnsCheckLoading] = useState(false);
  const [dnsCheckResult, setDnsCheckResult] = useState<DomainDnsCheckResult | null>(null);

  // Reminder form
  const [remBizName, setRemBizName] = useState(businesses[0]?.businessName || 'My Business');
  const [remCustomer, setRemCustomer] = useState('');
  const [remPhone, setRemPhone] = useState('');
  const [remService, setRemService] = useState('');
  const [remDate, setRemDate] = useState('2026-12-15');
  const [remChannel, setRemChannel] = useState<ServiceReminder['channel']>('whatsapp_api');
  const [remMessage, setRemMessage] = useState('');
  const [apiDraft, setApiDraft] = useState<PlatformApiSettings>(apiSettings);
  const [apiSaved, setApiSaved] = useState(false);
  const [testingGateway, setTestingGateway] = useState(false);

  // Keep local drafts synced when backend hydration updates props
  useEffect(() => {
    setApiDraft(apiSettings);
  }, [apiSettings]);

  useEffect(() => {
    if (!editingProfile) {
      setProfileNameDraft(userProfile.displayName);
      setProfilePhoneDraft(userProfile.phone || '');
    }
  }, [userProfile.displayName, userProfile.phone, editingProfile]);

  useEffect(() => {
    if (selectedSiteBiz) {
      setDomainDraft(selectedSiteBiz.customDomain || '');
      setTaglineDraft(selectedSiteBiz.websiteTagline || '');
      setDnsCheckResult(null);
    }
  }, [selectedSiteBiz?.id]);

  // KYC form
  const [kycBizId, setKycBizId] = useState(businesses[0]?.id || '');
  const [kycApplicant, setKycApplicant] = useState(userProfile.displayName);
  const [kycDocType, setKycDocType] = useState<KycRequest['documentType']>('GST Certificate');
  const [kycDocNum, setKycDocNum] = useState('');

  // Search logs filter
  const [searchDateFilter, setSearchDateFilter] = useState('');
  const [searchKeywordQuery, setSearchKeywordQuery] = useState('');

  // Ads & News forms
  const [adTitle, setAdTitle] = useState('');
  const [adSubtitle, setAdSubtitle] = useState('');
  const [adCta, setAdCta] = useState('View Offer');
  const [adPlacement, setAdPlacement] = useState<AdCampaign['placement']>('top_banner');

  const [newsFormat, setNewsFormat] = useState<NewsFormat>('text_only');
  const [newsHeadline, setNewsHeadline] = useState('');
  const [newsBody, setNewsBody] = useState('');
  const [newsYoutube, setNewsYoutube] = useState('');

  // Excel upload state
  const [excelPreview, setExcelPreview] = useState<BusinessListing[]>([]);
  const [excelStatus, setExcelStatus] = useState('');

  // License Key generator state
  const [keyTier, setKeyTier] = useState<LicenseKey['planTier']>('Royal');
  const [keyDays, setKeyDays] = useState('365');
  const [keyCredits, setKeyCredits] = useState('1000');
  const [keyBrand, setKeyBrand] = useState('BazaarGrid Main');
  const [copiedKeyId, setCopiedKeyId] = useState('');
  const [redeemInput, setRedeemInput] = useState('');
  const [redeemStatus, setRedeemStatus] = useState('');

  const myBusinesses = useMemo(() => {
    if (isSubAdminOrUp) return businesses;
    return businesses.filter(
      (b) => b.ownerId === userProfile.uid || b.ownerId === 'demo_owner_1',
    );
  }, [businesses, isSubAdminOrUp, userProfile.uid]);

  const filteredSearchLogs = useMemo(() => {
    return searchLogs.filter((l) => {
      if (searchDateFilter && l.searchedDate !== searchDateFilter) return false;
      if (
        searchKeywordQuery.trim() &&
        !`${l.keyword} ${l.cityFilter || ''} ${l.vertical}`
          .toLowerCase()
          .includes(searchKeywordQuery.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [searchLogs, searchDateFilter, searchKeywordQuery]);

  const topKeywordStats = useMemo(() => aggregateTopKeywords(searchLogs, 6), [searchLogs]);
  const topKeywords = useMemo(
    () => topKeywordStats.map((k) => [k.keyword, k.count] as [string, number]),
    [topKeywordStats],
  );
  const categoryStats = useMemo(() => {
    const map = new Map<string, { category: string; count: number; verified: number }>();
    for (const b of businesses) {
      const existing = map.get(b.category) || { category: b.category, count: 0, verified: 0 };
      existing.count += 1;
      if (b.verified) existing.verified += 1;
      map.set(b.category, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [businesses]);
  const activeBrandAccent = useMemo(
    () => whiteLabels.find((w) => w.id === activeWhiteLabelId)?.accentHex || '#1D4ED8',
    [whiteLabels, activeWhiteLabelId],
  );

  const selectSiteBiz = (id: string) => {
    setSelectedSiteBizId(id);
    const found = businesses.find((b) => b.id === id);
    if (found) {
      setDomainDraft(found.customDomain || '');
      setTaglineDraft(found.websiteTagline || '');
      setSiteSavedMsg('');
    }
  };

  const handleSaveSiteConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSiteBiz) return;
    const domainCheck = isFeatureUnlocked('custom_domain', effectiveRole, userPlanTier, featureLocks);
    const cleanedDomain = domainDraft.trim() ? normalizeDomain(domainDraft) : '';
    if (cleanedDomain && !domainCheck.unlocked) {
      setSiteSavedMsg(domainCheck.reason || 'Custom domain is locked.');
      return;
    }
    if (cleanedDomain && !validateDomainName(cleanedDomain)) {
      setSiteSavedMsg('Please enter a valid domain name like mybusiness.in.');
      return;
    }
    props.onUpdateBusiness({
      ...selectedSiteBiz,
      customDomain: cleanedDomain,
      websiteTagline: taglineDraft.trim(),
      websiteEnabled: true,
      websiteTheme: selectedSiteBiz.category,
      updatedAt: new Date().toISOString(),
    });
    setSiteSavedMsg('One-page website settings & custom domain saved.');
  };

  const handleExcelFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await readExcelFileRows(file);
      const { valid, skipped } = parseImportedBusinessRows(rows, userProfile.uid);
      setExcelPreview(valid);
      setExcelStatus(
        `Parsed ${valid.length} valid listings (${skipped} skipped). Review below and click Commit Import.`,
      );
    } catch {
      setExcelStatus('Could not parse file. Please upload a valid .xlsx or .csv file.');
    }
  };

  const siteUnlocked = isFeatureUnlocked('one_page_website', effectiveRole, userPlanTier, featureLocks);
  const domainUnlocked = isFeatureUnlocked('custom_domain', effectiveRole, userPlanTier, featureLocks);
  const waUnlocked = isFeatureUnlocked('whatsapp_reminders', effectiveRole, userPlanTier, featureLocks);

  const scheduledCount = reminders.filter((r) => r.status === 'scheduled').length;
  const bulkPlan = calculateBulkReminderDispatch(scheduledCount, userProfile.whatsappBalance);

  const renderSidebarInner = (isMobileDrawer = false) => (
    <>
      <div className="px-4 py-4 border-b border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandMark accentHex={activeBrandAccent} size={26} />
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-slate-900 leading-tight">
                Control Panel
              </p>
              <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
                {ROLE_LABELS[effectiveRole]} View
              </p>
            </div>
          </div>
          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close workspace navigation"
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onExitWorkspace}
          className="w-full py-1.5 px-3 text-xs font-medium text-blue-700 bg-blue-50/70 border border-blue-200/80 rounded-lg hover:bg-blue-100/70 transition-colors text-center"
        >
          ← Back to Public Portal
        </button>
      </div>

      {/* 5-Role Switcher for RBAC verification */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
        <label
          htmlFor={isMobileDrawer ? 'role-switcher-mobile' : 'role-switcher'}
          className="block text-xs font-medium text-slate-600 mb-1"
        >
          Active Role Panel
        </label>
        <select
          id={isMobileDrawer ? 'role-switcher-mobile' : 'role-switcher'}
          value={effectiveRole}
          onChange={(e) => onChangePreviewRole(e.target.value as UserRole)}
          className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800"
        >
          <option value="super_owner">Super Owner</option>
          <option value="owner">Owner</option>
          <option value="admin">Admin</option>
          <option value="sub_admin">Sub Admin</option>
          <option value="customer">Customer Login</option>
        </select>
      </div>

      <nav className="p-3 flex flex-col gap-1 overflow-y-auto flex-1">
        {visibleNav.map((item) => {
          const active = safeActiveTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                setMobileNavOpen(false);
              }}
              className={`flex items-center justify-between gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap text-left ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 truncate">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span
                  className={`text-[11px] font-mono tabular-nums font-semibold ${
                    active ? 'text-emerald-300' : 'text-blue-700'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500">Language</span>
          <select
            aria-label={isMobileDrawer ? 'Mobile workspace language' : 'Workspace language'}
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
            className="px-2 py-1 border border-slate-200 rounded bg-white text-slate-800"
          >
            {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
              <option key={code} value={code}>
                {LANGUAGE_LABELS[code]}
              </option>
            ))}
          </select>
        </div>
        {isFirebaseSignedIn ? (
          <button
            type="button"
            onClick={onGoogleSignOut}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out ({userProfile.email.split('@')[0]})
          </button>
        ) : (
          <button
            type="button"
            onClick={onGoogleSignIn}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In with Google
          </button>
        )}
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Fixed Sidebar (260px) */}
      <aside className="hidden lg:flex w-64 bg-white border-r border-slate-200 flex-col shrink-0">
        {renderSidebarInner(false)}
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileNavOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation drawer"
        >
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[84vw] bg-white h-full flex flex-col shadow-2xl">
            {renderSidebarInner(true)}
          </aside>
        </div>
      )}

      {/* Main Workspace Canvas */}
      <main className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Top Bar (Desktop + Mobile Menu Trigger) */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open workspace navigation"
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 shrink-0"
            >
              <Menu className="w-4 h-4" />
              Menu
            </button>
            <div className="text-xs text-slate-500 truncate">
              <span className="hidden sm:inline">Workspace</span>
              <span className="hidden sm:inline mx-2">/</span>
              <span className="font-semibold text-slate-900">
                {visibleNav.find((n) => n.id === safeActiveTab)?.label || 'Overview'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden md:inline text-xs text-slate-600 tabular-nums">
              WhatsApp Balance:{' '}
              <strong className="text-slate-900 font-mono">
                {userProfile.whatsappBalance.toLocaleString('en-IN')}
              </strong>
            </span>
            <button
              type="button"
              onClick={onExitWorkspace}
              className="lg:hidden text-xs font-medium text-slate-700 hover:text-slate-950 whitespace-nowrap"
            >
              Portal
            </button>
            <button
              type="button"
              onClick={props.onOpenAddBusiness}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Add Business</span>
              <span className="sm:hidden">Add</span>
            </button>
          </div>
        </header>

        <div className="p-4 sm:p-6 max-w-6xl w-full space-y-6">
          {/* =========================================================
           * TAB 1: OVERVIEW & MY PROFILE
           * ========================================================= */}
          {safeActiveTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Directory Businesses</p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                    {businesses.length}
                  </p>
                  <p className="mt-1 text-xs text-emerald-700 tabular-nums">
                    {businesses.filter((b) => b.verified).length} Verified
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">{dict.whatsappBalance}</p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900 font-mono tabular-nums" data-testid="whatsapp-balance-value">
                    {userProfile.whatsappBalance.toLocaleString('en-IN')}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">WhatsApp & SMS credits</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Scheduled Reminders</p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                    {reminders.filter((r) => r.status === 'scheduled').length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    {reminders.filter((r) => r.status === 'sent').length} delivered
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Saved Search Words</p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
                    {searchLogs.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Tracked with date</p>
                </div>
              </div>

              {/* My Profile Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {dict.myProfile} & Account Status
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileNameDraft(userProfile.displayName);
                        setProfilePhoneDraft(userProfile.phone || '');
                        setEditingProfile((v) => !v);
                      }}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      {editingProfile ? 'Cancel' : 'Edit Profile'}
                    </button>
                  </div>

                  {editingProfile ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (profileNameDraft.trim().length < 2) return;
                        props.onUpdateProfile({
                          displayName: profileNameDraft.trim(),
                          phone: profilePhoneDraft.trim(),
                          language,
                        });
                        setEditingProfile(false);
                      }}
                      className="space-y-3 pt-1"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="prof-name" className="block text-xs text-slate-600 mb-1">
                            Display Name
                          </label>
                          <input
                            id="prof-name"
                            type="text"
                            required
                            value={profileNameDraft}
                            onChange={(e) => setProfileNameDraft(e.target.value)}
                            className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label htmlFor="prof-phone" className="block text-xs text-slate-600 mb-1">
                            Mobile / WhatsApp
                          </label>
                          <input
                            id="prof-phone"
                            type="tel"
                            value={profilePhoneDraft}
                            onChange={(e) => setProfilePhoneDraft(e.target.value)}
                            className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                      >
                        Save Profile
                      </button>
                    </form>
                  ) : (
                    <dl className="grid grid-cols-2 gap-4 text-xs pt-2">
                      <div>
                        <dt className="text-slate-500">Name</dt>
                        <dd className="font-semibold text-slate-900 mt-0.5">{userProfile.displayName}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Email</dt>
                        <dd className="font-mono text-slate-900 mt-0.5 truncate">{userProfile.email}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Phone</dt>
                        <dd className="font-mono text-slate-900 mt-0.5">
                          {userProfile.phone || 'Not set'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Role Level</dt>
                        <dd className="font-semibold text-slate-900 mt-0.5">
                          {ROLE_LABELS[effectiveRole]}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Active Plan</dt>
                        <dd className="font-semibold text-blue-700 mt-0.5">{userPlanTier}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Sync & Persistence</dt>
                        <dd className="font-medium text-emerald-700 mt-0.5">
                          {isFirebaseSignedIn
                            ? 'Server API + Cloud Firestore'
                            : 'Live Server API Persistence'}
                        </dd>
                      </div>
                    </dl>
                  )}
                </div>

                <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-slate-200 pt-4 lg:pt-0 lg:pl-6 space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900">Redeem Activation Key</h3>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!redeemInput.trim()) return;
                      const res = await props.onRedeemLicenseKey(redeemInput.trim().toUpperCase());
                      setRedeemStatus(res.message);
                      if (res.ok) setRedeemInput('');
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={redeemInput}
                      onChange={(e) => setRedeemInput(e.target.value)}
                      placeholder="BG-RYL-XXXX-XXXX-XXXX"
                      className="flex-1 min-w-0 px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg uppercase"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 shrink-0"
                    >
                      Apply
                    </button>
                  </form>
                  {redeemStatus && <p className="text-xs text-blue-700">{redeemStatus}</p>}

                  {isAdminOrUp && (
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-600">Top up WhatsApp Balance</span>
                      <button
                        type="button"
                        onClick={() => props.onTopUpWhatsappBalance(500)}
                        className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 whitespace-nowrap"
                      >
                        +500 Credits
                      </button>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">Restore starter dataset</span>
                    {confirmReset ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            props.onResetDemoData();
                            setConfirmReset(false);
                          }}
                          className="px-2.5 py-1 text-xs font-semibold text-white bg-red-700 rounded-md"
                        >
                          Confirm Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="text-xs text-slate-600 hover:underline"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmReset(true)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {dict.resetDemoData}
                      </button>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">Database snapshot</span>
                    <a
                      href="/api/backup/export"
                      download="bazaargrid-backup.json"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download JSON Backup
                    </a>
                  </div>
                </div>
              </div>

              {/* Analytics Row: Top Searched Keywords + Listings by Category */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                        <BarChart3 className="w-4 h-4 text-blue-700" />
                        Top Searched Directory Keywords
                      </h3>
                      <p className="text-xs text-slate-500">
                        Aggregated live from directory, job, property, and PG searches.
                      </p>
                    </div>
                    {canAccessAdminTab(effectiveRole, 'search_logs') && (
                      <button
                        type="button"
                        onClick={() => onSelectTab('search_logs')}
                        className="text-xs font-semibold text-blue-700 hover:underline"
                      >
                        View Full Log
                      </button>
                    )}
                  </div>
                  {topKeywordStats.length === 0 ? (
                    <p className="text-xs text-slate-500">No keyword searches recorded yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {(() => {
                        const maxCount = Math.max(...topKeywordStats.map((k) => k.count), 1);
                        return topKeywordStats.map((item) => (
                          <div key={item.keyword} className="space-y-1">
                            <div className="flex items-center justify-between text-xs gap-2">
                              <span className="font-medium text-slate-800 truncate">{item.keyword}</span>
                              <span className="font-mono text-slate-500 tabular-nums shrink-0">
                                {item.count} search{item.count > 1 ? 'es' : ''} · {item.lastDate}
                              </span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-700 rounded-full transition-all"
                                style={{ width: `${Math.max(8, Math.round((item.count / maxCount) * 100))}%` }}
                              />
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-emerald-700" />
                        Listings by Industry Category
                      </h3>
                      <p className="text-xs text-slate-500">
                        Live inventory breakdown and KYC verified coverage per category.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectTab('my_businesses')}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Manage Directory
                    </button>
                  </div>
                  {categoryStats.length === 0 ? (
                    <p className="text-xs text-slate-500">No directory listings published yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {(() => {
                        const maxCat = Math.max(...categoryStats.map((c) => c.count), 1);
                        return categoryStats.map((item) => (
                          <div key={item.category} className="space-y-1">
                            <div className="flex items-center justify-between text-xs gap-2">
                              <span className="font-medium text-slate-800 truncate">{item.category}</span>
                              <span className="font-mono text-slate-500 tabular-nums shrink-0">
                                {item.count} total · {item.verified} verified
                              </span>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-emerald-600 rounded-full transition-all"
                                style={{ width: `${Math.max(12, Math.round((item.count / maxCat) * 100))}%` }}
                              />
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
           * TAB 1B: OWNER REVENUE, UPI PAYOUTS, COUPONS & GST INVOICES
           * ========================================================= */}
          {safeActiveTab === 'revenue' && isOwnerOrUp && (
            <AdminRevenuePanel
              settings={monetizationSettings}
              coupons={coupons}
              orders={billingOrders}
              onSaveSettings={props.onSaveMonetizationSettings}
              onVerifyOrder={props.onVerifyBillingOrder}
              onRefundOrder={props.onRefundBillingOrder}
              onAddCoupon={props.onAddCoupon}
              onToggleCoupon={props.onToggleCoupon}
              onDeleteCoupon={props.onDeleteCoupon}
            />
          )}

          {/* =========================================================
           * TAB 1C: GROWTH, REFERRALS, UTM MARKETING & SEO OPTIMIZER
           * ========================================================= */}
          {safeActiveTab === 'growth' && isAdminOrUp && (
            <AdminGrowthPanel
              activeWhiteLabel={
                whiteLabels.find((w) => w.id === activeWhiteLabelId) || whiteLabels[0]
              }
              businesses={businesses}
              billingOrders={billingOrders}
              referrals={props.referrals}
              trafficLogs={props.trafficLogs}
              onCreateReferral={props.onCreateReferral}
              onToggleReferral={props.onToggleReferral}
              onDeleteReferral={props.onDeleteReferral}
              onOpenEditBusiness={props.onOpenEditBusiness}
            />
          )}

          {/* =========================================================
           * TAB 2: MY BUSINESS LIST
           * ========================================================= */}
          {safeActiveTab === 'my_businesses' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    {isSubAdminOrUp ? 'All Directory Businesses' : dict.myBusinessList}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Manage contact details, category websites, tiers, KYC stamps, and listings.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={props.onOpenAddBusiness}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Business
                </button>
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Business & Owner</th>
                      <th className="px-4 py-3 font-semibold">Category / City</th>
                      <th className="px-4 py-3 font-semibold">Tier & Stamp</th>
                      <th className="px-4 py-3 font-semibold">One-Page Domain</th>
                      <th className="px-5 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {myBusinesses.map((biz) => (
                      <tr key={biz.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">{biz.businessName}</p>
                          <p className="text-slate-500">
                            {biz.ownerName} · <span className="font-mono">{biz.mobile}</span>
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="text-slate-800">{biz.category}</p>
                          <p className="text-slate-500">
                            {biz.subCategory} · {biz.city}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 space-y-1">
                          {isAdminOrUp ? (
                            <select
                              aria-label={`Change tier for ${biz.businessName}`}
                              value={biz.tier}
                              onChange={(e) =>
                                props.onUpdateBusiness({
                                  ...biz,
                                  tier: e.target.value as PlanTier,
                                  updatedAt: new Date().toISOString(),
                                })
                              }
                              className="px-2 py-1 text-xs font-semibold border border-slate-300 rounded bg-white text-slate-900"
                            >
                              <option value="Standard">Standard</option>
                              <option value="Royal">Royal</option>
                              <option value="Premium">Premium</option>
                              <option value="Super Premium">Super Premium</option>
                            </select>
                          ) : (
                            <p className="font-semibold text-slate-900">{biz.tier}</p>
                          )}
                          <p className={biz.verified ? 'text-emerald-700' : 'text-amber-700'}>
                            {biz.verified ? 'Verified & Trusted' : 'Unverified'}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-slate-700">
                          {biz.customDomain || (biz.websiteEnabled ? 'Auto subdomain' : 'Disabled')}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => props.onOpenWebsite(biz)}
                            className="text-blue-700 font-semibold hover:underline"
                          >
                            Website
                          </button>
                          <button
                            type="button"
                            onClick={() => props.onOpenEditBusiness(biz)}
                            className="text-slate-700 font-medium hover:underline"
                          >
                            Edit
                          </button>
                          {!biz.verified && !isSubAdminOrUp && (
                            <button
                              type="button"
                              onClick={() => {
                                setKycBizId(biz.id);
                                onSelectTab('kyc');
                              }}
                              className="text-amber-700 font-medium hover:underline"
                            >
                              Submit KYC
                            </button>
                          )}
                          {isSubAdminOrUp && (
                            <button
                              type="button"
                              onClick={() =>
                                props.onUpdateBusiness({
                                  ...biz,
                                  verified: !biz.verified,
                                  updatedAt: new Date().toISOString(),
                                })
                              }
                              className="text-emerald-700 font-medium hover:underline"
                            >
                              {biz.verified ? 'Unverify' : 'Verify'}
                            </button>
                          )}
                          {confirmDeleteBizId === biz.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                props.onDeleteBusiness(biz.id);
                                setConfirmDeleteBizId('');
                              }}
                              className="text-white bg-red-700 px-2 py-0.5 rounded font-semibold"
                            >
                              Confirm?
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteBizId(biz.id)}
                              aria-label={`Delete ${biz.businessName}`}
                              className="text-red-700 hover:underline font-medium"
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card Stack */}
              <div className="md:hidden divide-y divide-slate-200">
                {myBusinesses.map((biz) => (
                  <div key={biz.id} className="p-4 space-y-2.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 text-sm truncate">{biz.businessName}</p>
                        <p className="text-slate-600">
                          {biz.ownerName} · {biz.city}
                        </p>
                      </div>
                      <span className="font-semibold text-blue-700 shrink-0">{biz.tier}</span>
                    </div>
                    <p className="text-slate-500">
                      {biz.category} / {biz.subCategory} ·{' '}
                      <span className={biz.verified ? 'text-emerald-700 font-semibold' : 'text-amber-700'}>
                        {biz.verified ? 'Verified' : 'Unverified'}
                      </span>
                    </p>
                    <p className="font-mono text-slate-600 truncate">
                      {biz.customDomain || (biz.websiteEnabled ? 'Auto subdomain' : 'Website disabled')}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => props.onOpenWebsite(biz)}
                        className="px-2.5 py-1.5 font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md"
                      >
                        Website
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onOpenEditBusiness(biz)}
                        className="px-2.5 py-1.5 font-medium text-slate-800 border border-slate-300 rounded-md"
                      >
                        Edit
                      </button>
                      {isSubAdminOrUp && (
                        <button
                          type="button"
                          onClick={() =>
                            props.onUpdateBusiness({
                              ...biz,
                              verified: !biz.verified,
                              updatedAt: new Date().toISOString(),
                            })
                          }
                          className="px-2.5 py-1.5 font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md"
                        >
                          {biz.verified ? 'Unverify' : 'Verify'}
                        </button>
                      )}
                      {confirmDeleteBizId === biz.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            props.onDeleteBusiness(biz.id);
                            setConfirmDeleteBizId('');
                          }}
                          className="px-2.5 py-1.5 font-semibold text-white bg-red-700 rounded-md"
                        >
                          Confirm Delete
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteBizId(biz.id)}
                          className="px-2.5 py-1.5 font-medium text-red-700 border border-red-200 rounded-md"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* =========================================================
           * TAB 3: CATEGORY ONE-PAGE WEBSITE BUILDER + CUSTOM DOMAIN
           * ========================================================= */}
          {safeActiveTab === 'website_builder' && (
            <div className="space-y-6">
              {!siteUnlocked.unlocked ? (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-sm text-amber-900">
                  <p className="font-semibold flex items-center gap-2">
                    <Lock className="w-4 h-4" />
                    One-Page Website Builder Locked
                  </p>
                  <p className="mt-1 text-xs">{siteUnlocked.reason}</p>
                </div>
              ) : selectedSiteBiz ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={handleSaveSiteConfig}
                    className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                  >
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Category One-Page Website Builder
                    </h2>
                    <p className="text-xs text-slate-600">
                      Each listing automatically receives a layout template tailored to its category
                      and can be published on its own custom domain name.
                    </p>

                    <div>
                      <label htmlFor="wb-biz" className="block text-xs font-medium text-slate-700 mb-1">
                        Select Business
                      </label>
                      <select
                        id="wb-biz"
                        value={selectedSiteBiz.id}
                        onChange={(e) => selectSiteBiz(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        {myBusinesses.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.businessName} ({b.category})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                      <p className="font-semibold text-slate-800">
                        Matched Template: {getCategoryTemplate(selectedSiteBiz.category).layoutStyle}
                      </p>
                      <p className="text-slate-600">
                        Primary CTA: {getCategoryTemplate(selectedSiteBiz.category).heroCta} · Section:{' '}
                        {getCategoryTemplate(selectedSiteBiz.category).sectionTitle}
                      </p>
                    </div>

                    <div>
                      <label htmlFor="wb-domain" className="block text-xs font-medium text-slate-700 mb-1">
                        Custom Domain Name {!domainUnlocked.unlocked && '(Locked)'}
                      </label>
                      <input
                        id="wb-domain"
                        type="text"
                        disabled={!domainUnlocked.unlocked}
                        value={domainDraft}
                        onChange={(e) => setDomainDraft(e.target.value)}
                        placeholder="e.g. suryagridsolar.in"
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-100"
                      />
                      {!domainUnlocked.unlocked && (
                        <p className="mt-1 text-xs text-amber-700">{domainUnlocked.reason}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="wb-tagline" className="block text-xs font-medium text-slate-700 mb-1">
                        Hero Tagline
                      </label>
                      <input
                        id="wb-tagline"
                        type="text"
                        value={taglineDraft}
                        onChange={(e) => setTaglineDraft(e.target.value)}
                        placeholder="Headline shown on your one-page website"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    {siteSavedMsg && <p className="text-xs font-medium text-emerald-700">{siteSavedMsg}</p>}

                    <div className="flex flex-wrap gap-2.5 pt-2">
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                      >
                        Save Domain & Theme
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onOpenWebsite(selectedSiteBiz)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        Launch Live Website
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onCopyMicrositeLink(selectedSiteBiz)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        Copy Live Website Link
                      </button>
                    </div>
                  </form>

                  <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">DNS & Live Preview Summary</h3>
                      <button
                        type="button"
                        disabled={dnsCheckLoading || !(domainDraft.trim() || selectedSiteBiz.customDomain)}
                        onClick={async () => {
                          const targetDomain = normalizeDomain(
                            domainDraft.trim() || selectedSiteBiz.customDomain || '',
                          );
                          if (!targetDomain) return;
                          setDnsCheckLoading(true);
                          try {
                            const res = await props.onVerifyDomainDns(targetDomain, selectedSiteBiz.id);
                            setDnsCheckResult(res);
                          } catch {
                            setDnsCheckResult({
                              domain: targetDomain,
                              valid: false,
                              resolved: false,
                              cnameRecords: [],
                              aRecords: [],
                              txtRecords: [],
                              recommendedTarget: 'cname.bazaargrid.in',
                              checkedAt: new Date().toISOString(),
                              message: 'Could not reach DNS verification endpoint.',
                            });
                          } finally {
                            setDnsCheckLoading(false);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${dnsCheckLoading ? 'animate-spin' : ''}`} />
                        {dnsCheckLoading ? 'Checking DNS...' : 'Verify Live DNS'}
                      </button>
                    </div>

                    {/* Live Interactive Mini-Browser Preview */}
                    <div
                      data-testid="website-builder-live-preview"
                      className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50 shadow-sm"
                    >
                      <div className="bg-slate-100 border-b border-slate-200 px-3 py-2 flex items-center gap-2">
                        <span className="flex items-center gap-1 shrink-0" aria-hidden="true">
                          <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                        </span>
                        <div className="flex-1 min-w-0 bg-white border border-slate-200 rounded px-2.5 py-0.5 text-[11px] font-mono text-slate-600 truncate">
                          https://{domainDraft.trim() || `${selectedSiteBiz.id}.bazaargrid.in`}
                        </div>
                      </div>
                      <div className="relative h-36 bg-slate-900 overflow-hidden">
                        <SafeImage
                          src={selectedSiteBiz.bigPhotoUrl}
                          alt={selectedSiteBiz.businessName}
                          className="w-full h-full object-cover opacity-55"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/45 to-transparent" />
                        <div className="absolute inset-x-4 bottom-3.5 text-white space-y-1">
                          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-200">
                            <span>{selectedSiteBiz.category}</span>
                            {selectedSiteBiz.verified && (
                              <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                                <BadgeCheck className="w-3.5 h-3.5" />
                                Verified
                              </span>
                            )}
                          </div>
                          <p className="font-display text-base font-bold leading-tight truncate">
                            {selectedSiteBiz.businessName}
                          </p>
                          <p className="text-xs text-slate-200 line-clamp-1">
                            {taglineDraft.trim() ||
                              selectedSiteBiz.websiteTagline ||
                              getCategoryTemplate(selectedSiteBiz.category).trustHighlight}
                          </p>
                        </div>
                      </div>
                      <div className="p-3.5 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-slate-600">
                          {selectedSiteBiz.city}, {selectedSiteBiz.state} · {selectedSiteBiz.services.length}{' '}
                          services
                        </span>
                        <span
                          className={`px-2.5 py-1 rounded-md text-white font-semibold text-[11px] ${
                            getCategoryTemplate(selectedSiteBiz.category).accentBg
                          }`}
                        >
                          {getCategoryTemplate(selectedSiteBiz.category).heroCta}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-950 text-slate-100 rounded-lg font-mono text-xs space-y-1.5">
                      <p className="text-slate-400">Domain Endpoint</p>
                      <p className="text-emerald-400">
                        https://{domainDraft || `${selectedSiteBiz.id}.bazaargrid.in`}
                      </p>
                      <p className="text-slate-400 pt-2">DNS Record (CNAME)</p>
                      <p>Host: @ / www → Target: sites.bazaargrid.in</p>
                      <p className="text-slate-400 pt-2">SSL Certificate</p>
                      <p>Auto-provisioned TLS 1.3</p>
                    </div>

                    {dnsCheckResult && (
                      <div
                        role="status"
                        data-testid="dns-verification-result"
                        className={`p-3.5 rounded-lg border text-xs space-y-1.5 ${
                          dnsCheckResult.resolved
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                            : 'bg-amber-50 border-amber-200 text-amber-950'
                        }`}
                      >
                        <p className="font-semibold">
                          DNS Check ({dnsCheckResult.domain}):{' '}
                          {dnsCheckResult.resolved ? 'Live DNS Records Found' : 'Pending DNS Propagation'}
                        </p>
                        <p>{dnsCheckResult.message}</p>
                        {(dnsCheckResult.aRecords.length > 0 ||
                          dnsCheckResult.cnameRecords.length > 0) && (
                          <p className="font-mono text-[11px] opacity-90">
                            {dnsCheckResult.cnameRecords.length > 0
                              ? `CNAME: ${dnsCheckResult.cnameRecords.join(', ')}`
                              : ''}
                            {dnsCheckResult.aRecords.length > 0
                              ? `${dnsCheckResult.cnameRecords.length > 0 ? ' · ' : ''}A: ${dnsCheckResult.aRecords.join(', ')}`
                              : ''}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="text-xs text-slate-600 space-y-1.5">
                      <p>
                        Included blocks: Big Hero Photo, {selectedSiteBiz.services.length} Service Cards,
                        Experience ({selectedSiteBiz.experienceStartYear}–Present), Open/Close Timings,
                        {selectedSiteBiz.videoUrl ? ' YouTube Video Embed,' : ''} Customer Reviews, Call
                        Now, WhatsApp Chat, and Direct Lead Form.
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* =========================================================
           * TAB 3B: INQUIRIES & DIRECT CHAT INBOX
           * ========================================================= */}
          {safeActiveTab === 'inquiries' && (
            <AdminInquiriesPanel
              inquiries={inquiries}
              serviceBookings={props.serviceBookings}
              quoteRequests={props.quoteRequests}
              responderName={userProfile.displayName}
              onReplyInquiry={props.onReplyInquiry}
              onResolveInquiry={props.onResolveInquiry}
              onUpdateInquiryStage={props.onUpdateInquiryStage}
              onUpdateBookingStatus={props.onUpdateBookingStatus}
              onUpdateQuoteStatus={props.onUpdateQuoteStatus}
            />
          )}

          {/* =========================================================
           * TAB 4: SERVICE NEXT REMINDER + WHATSAPP API & SMS API + BALANCE
           * ========================================================= */}
          {safeActiveTab === 'reminders' && (
            <div className="space-y-6">
              {dispatchReceipt && (
                <div
                  role="status"
                  className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-emerald-950"
                >
                  <div className="space-y-0.5">
                    <p className="font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      API Delivery Receipt · {dispatchReceipt.summary}
                    </p>
                    <p className="font-mono text-emerald-800">
                      Gateway: {dispatchReceipt.gateway} · Msg ID: {dispatchReceipt.messageId} ·
                      Credits Deducted: -{dispatchReceipt.creditsDeducted} ·{' '}
                      {dispatchReceipt.timestamp}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDispatchReceipt(null)}
                    aria-label="Dismiss delivery receipt"
                    className="text-emerald-800 hover:underline shrink-0 self-start sm:self-center"
                  >
                    Dismiss
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!remCustomer.trim() || remPhone.trim().length < 7 || !remService.trim()) return;
                    props.onAddReminder({
                      id: `rem_${Date.now()}`,
                      ownerId: userProfile.uid,
                      businessName: remBizName,
                      customerName: remCustomer.trim(),
                      customerPhone: remPhone.trim(),
                      serviceType: remService.trim(),
                      nextDueDate: remDate,
                      channel: remChannel,
                      message:
                        remMessage.trim() ||
                        `Reminder from ${remBizName}: Your next ${remService.trim()} is due on ${remDate}.`,
                      status: 'scheduled',
                      createdAt: new Date().toISOString(),
                    });
                    setRemCustomer('');
                    setRemPhone('');
                    setRemService('');
                    setRemMessage('');
                  }}
                  className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Schedule Service Next Reminder
                    </h2>
                    <span className="text-xs font-mono text-slate-700 tabular-nums">
                      Balance: {userProfile.whatsappBalance} credits
                    </span>
                  </div>

                  {!waUnlocked.unlocked && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                      {waUnlocked.reason}
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <select
                      aria-label="Business for reminder"
                      value={remBizName}
                      onChange={(e) => setRemBizName(e.target.value)}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      {businesses.map((b) => (
                        <option key={b.id} value={b.businessName}>
                          {b.businessName}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      required
                      placeholder="Customer Name *"
                      value={remCustomer}
                      onChange={(e) => setRemCustomer(e.target.value)}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Customer WhatsApp / Mobile *"
                      value={remPhone}
                      onChange={(e) => setRemPhone(e.target.value)}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Next Service Type (e.g. AC Servicing) *"
                      value={remService}
                      onChange={(e) => setRemService(e.target.value)}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <input
                      type="date"
                      value={remDate}
                      onChange={(e) => setRemDate(e.target.value)}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <select
                      aria-label="Delivery channel"
                      value={remChannel}
                      onChange={(e) => setRemChannel(e.target.value as ServiceReminder['channel'])}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="whatsapp_api">WhatsApp API</option>
                      <option value="sms_api">SMS API</option>
                      <option value="both">WhatsApp API + SMS API</option>
                    </select>
                  </div>

                  <textarea
                    rows={2}
                    placeholder="Custom reminder template message (optional)..."
                    value={remMessage}
                    onChange={(e) => setRemMessage(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />

                  <button
                    type="submit"
                    disabled={!waUnlocked.unlocked}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:bg-slate-300"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Schedule Reminder
                  </button>
                </form>

                {/* WhatsApp API & SMS API Gateway Settings */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    props.onSaveApiSettings(apiDraft);
                    setApiSaved(true);
                  }}
                  className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-3.5"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">WhatsApp & SMS API Config</h3>
                    {isAdminOrUp && (
                      <button
                        type="button"
                        onClick={() => props.onTopUpWhatsappBalance(250)}
                        className="text-xs font-semibold text-blue-700 hover:underline"
                      >
                        +250 Balance
                      </button>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">WhatsApp API Provider</label>
                    <input
                      type="text"
                      value={apiDraft.whatsappProvider}
                      onChange={(e) => setApiDraft({ ...apiDraft, whatsappProvider: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">WhatsApp Webhook / Endpoint</label>
                    <input
                      type="text"
                      value={apiDraft.whatsappEndpoint}
                      onChange={(e) => setApiDraft({ ...apiDraft, whatsappEndpoint: e.target.value })}
                      className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">SMS Gateway</label>
                      <input
                        type="text"
                        value={apiDraft.smsProvider}
                        onChange={(e) => setApiDraft({ ...apiDraft, smsProvider: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">DLT Sender ID</label>
                      <input
                        type="text"
                        value={apiDraft.smsSenderId}
                        onChange={(e) => setApiDraft({ ...apiDraft, smsSenderId: e.target.value })}
                        className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                    <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <Server className="w-3.5 h-3.5 text-blue-700" />
                      Gateway Mode:{' '}
                      <span
                        className={
                          gatewayStatus.whatsappLiveConfigured ? 'text-emerald-700' : 'text-slate-700'
                        }
                      >
                        {gatewayStatus.whatsappLiveConfigured
                          ? 'Live Meta Cloud API'
                          : 'Verified Sandbox Gateway'}
                      </span>
                    </p>
                    <p className="text-slate-500">
                      SMS Relay:{' '}
                      {gatewayStatus.smsLiveConfigured ? 'Live MSG91 API' : 'Built-in Sandbox'} ·
                      {gatewayStatus.whatsappLiveConfigured || gatewayStatus.smsLiveConfigured
                        ? ' Live provider credentials active on server.'
                        : ' Works out-of-the-box — connect live WhatsApp/SMS credentials anytime later.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {apiSaved ? (
                      <span className="text-xs text-emerald-700">Gateway settings saved</span>
                    ) : (
                      <span className="text-xs text-slate-500">1 credit deducted per dispatch</span>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={testingGateway}
                        onClick={async () => {
                          setTestingGateway(true);
                          try {
                            const receipt = await props.onTestGateway(
                              userProfile.phone || '+91 98234 55110',
                              'whatsapp_api',
                            );
                            if (receipt) {
                              setDispatchReceipt({
                                messageId: receipt.messageId,
                                gateway: `${receipt.gateway}`,
                                creditsDeducted: receipt.creditsDeducted,
                                summary: `Gateway test ping to ${receipt.recipientPhone}`,
                                timestamp: receipt.createdAt.slice(0, 19).replace('T', ' '),
                              });
                            }
                          } finally {
                            setTestingGateway(false);
                          }
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 disabled:opacity-50"
                      >
                        {testingGateway ? 'Pinging...' : 'Test Gateway Ping'}
                      </button>
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                      >
                        Save API
                      </button>
                    </div>
                  </div>
                </form>
              </div>

              {/* Reminders Queue (Desktop Table + Mobile Card Stack) */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 sm:px-6 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Reminder Dispatch Queue</h3>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {scheduledCount} scheduled · Balance: {userProfile.whatsappBalance} credits
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={bulkPlan.dispatchable === 0}
                    onClick={async () => {
                      const res = await props.onSendAllDueReminders();
                      if (res.dispatched > 0) {
                        setDispatchReceipt({
                          messageId:
                            res.receipt?.messageId ||
                            `WAMID-${Date.now().toString(36).toUpperCase()}`,
                          gateway:
                            res.receipt?.gateway ||
                            `${apiSettings.whatsappProvider} / ${apiSettings.smsSenderId}`,
                          creditsDeducted: res.dispatched,
                          summary: `Dispatched ${res.dispatched} scheduled reminder${res.dispatched > 1 ? 's' : ''}`,
                          timestamp: (res.receipt?.createdAt || new Date().toISOString())
                            .slice(0, 19)
                            .replace('T', ' '),
                        });
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:bg-slate-300 whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send All Due Reminders ({bulkPlan.dispatchable})
                  </button>
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Customer & Phone</th>
                        <th className="px-4 py-3 font-semibold">Service & Business</th>
                        <th className="px-4 py-3 font-semibold">Due Date</th>
                        <th className="px-4 py-3 font-semibold">Channel & Status</th>
                        <th className="px-5 py-3 font-semibold text-right">Dispatch</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {reminders.map((r) => (
                        <tr key={r.id}>
                          <td className="px-5 py-3">
                            <p className="font-semibold text-slate-900">{r.customerName}</p>
                            <p className="font-mono text-slate-500">{r.customerPhone}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-slate-900">{r.serviceType}</p>
                            <p className="text-slate-500">{r.businessName}</p>
                          </td>
                          <td className="px-4 py-3 font-mono tabular-nums text-slate-700">
                            {r.nextDueDate}
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-slate-800 uppercase">{r.channel.replace('_', ' ')}</p>
                            <p
                              className={
                                r.status === 'completed'
                                  ? 'text-blue-700 font-semibold'
                                  : r.status === 'sent'
                                    ? 'text-emerald-700 font-semibold'
                                    : 'text-amber-700'
                              }
                            >
                              {r.status}
                            </p>
                          </td>
                          <td className="px-5 py-3 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              disabled={userProfile.whatsappBalance <= 0}
                              onClick={async () => {
                                const receipt = await props.onSendReminderNow(r);
                                setDispatchReceipt({
                                  messageId:
                                    receipt?.messageId ||
                                    `WAMID-${Date.now().toString(36).toUpperCase()}`,
                                  gateway:
                                    receipt?.gateway ||
                                    (r.channel === 'sms_api'
                                      ? `${apiSettings.smsProvider} (${apiSettings.smsSenderId})`
                                      : apiSettings.whatsappProvider),
                                  creditsDeducted: receipt?.creditsDeducted ?? 1,
                                  summary: `Sent to ${r.customerName} (${r.customerPhone})`,
                                  timestamp: (receipt?.createdAt || new Date().toISOString())
                                    .slice(0, 19)
                                    .replace('T', ' '),
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:bg-slate-300"
                            >
                              <Send className="w-3 h-3" />
                              Send (-1)
                            </button>
                            {r.status !== 'completed' && (
                              <button
                                type="button"
                                onClick={() => props.onCompleteReminder(r.id)}
                                className="text-slate-700 hover:text-slate-900 hover:underline font-medium"
                              >
                                Done
                              </button>
                            )}
                            <a
                              href={buildWhatsAppUrl(r.customerPhone, r.message)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 hover:underline"
                            >
                              <MessageSquare className="w-3 h-3" />
                              WA
                            </a>
                            <button
                              type="button"
                              onClick={() => props.onDeleteReminder(r.id)}
                              aria-label={`Delete reminder for ${r.customerName}`}
                              className="text-red-700 hover:text-red-900 p-1 align-middle"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card Stack */}
                <div className="md:hidden divide-y divide-slate-200">
                  {reminders.map((r) => (
                    <div key={r.id} className="p-4 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-900">{r.customerName}</p>
                          <p className="font-mono text-slate-500">{r.customerPhone}</p>
                        </div>
                        <span
                          className={`font-semibold capitalize ${
                            r.status === 'completed'
                              ? 'text-blue-700'
                              : r.status === 'sent'
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>
                      <p className="text-slate-800">{r.serviceType}</p>
                      <p className="text-slate-500 tabular-nums">
                        Due {r.nextDueDate} · {r.channel.replace('_', ' ').toUpperCase()}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={userProfile.whatsappBalance <= 0}
                          onClick={async () => {
                            const receipt = await props.onSendReminderNow(r);
                            setDispatchReceipt({
                              messageId:
                                receipt?.messageId ||
                                `WAMID-${Date.now().toString(36).toUpperCase()}`,
                              gateway: receipt?.gateway || apiSettings.whatsappProvider,
                              creditsDeducted: receipt?.creditsDeducted ?? 1,
                              summary: `Sent to ${r.customerName}`,
                              timestamp: (receipt?.createdAt || new Date().toISOString())
                                .slice(0, 19)
                                .replace('T', ' '),
                            });
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-emerald-700 rounded-md disabled:bg-slate-300"
                        >
                          <Send className="w-3 h-3" />
                          Send Now (-1)
                        </button>
                        {r.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => props.onCompleteReminder(r.id)}
                            className="px-2.5 py-1.5 font-medium text-slate-800 border border-slate-300 rounded-md"
                          >
                            Mark Done
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => props.onDeleteReminder(r.id)}
                          className="px-2.5 py-1.5 font-medium text-red-700 border border-red-200 rounded-md"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Persisted Server Delivery Receipts */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 sm:px-6 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Server Delivery Receipts</h3>
                    <p className="text-xs text-slate-500">
                      Persisted WhatsApp & SMS gateway receipts recorded by the backend server.
                    </p>
                  </div>
                  <span className="text-xs font-mono text-slate-600 tabular-nums">
                    {deliveryReceipts.length} logged
                  </span>
                </div>
                {deliveryReceipts.length === 0 ? (
                  <p className="p-5 text-xs text-slate-500">
                    No gateway dispatches logged yet. Click Test Gateway Ping or Send on a reminder.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200" data-testid="delivery-receipts-list">
                    {deliveryReceipts.slice(0, 12).map((rcpt) => (
                      <div
                        key={rcpt.id}
                        className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="font-semibold text-slate-900 truncate">
                            {rcpt.recipientName} ({rcpt.recipientPhone}) ·{' '}
                            <span className="font-mono text-slate-600">{rcpt.messageId}</span>
                          </p>
                          <p className="text-slate-500 truncate">
                            {rcpt.gateway} · {rcpt.channel.replace('_', ' ').toUpperCase()} ·{' '}
                            {rcpt.summary}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                          <span className="text-emerald-700 font-semibold">
                            -{rcpt.creditsDeducted} cr
                          </span>
                          <span className="text-slate-400">
                            {rcpt.createdAt.slice(0, 16).replace('T', ' ')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* =========================================================
           * TAB 5: FEATURE LOCKING / UNLOCKING
           * ========================================================= */}
          {safeActiveTab === 'feature_locks' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Features Locking & Unlocking Matrix
                </h2>
                <p className="text-xs text-slate-500">
                  Control which features are globally locked or gated by Royal, Premium, or Super
                  Premium plans.
                </p>
              </div>
              <div className="divide-y divide-slate-200">
                {(Object.values(featureLocks) as FeatureLockConfig[]).map((item) => (
                  <div
                    key={item.key}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                      <p className="text-xs text-slate-500">{item.description}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <select
                        aria-label={`Minimum plan for ${item.label}`}
                        value={item.minPlan}
                        onChange={(e) =>
                          props.onUpdateFeatureLock(item.key, {
                            minPlan: e.target.value as PlanTier,
                          })
                        }
                        className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Standard">Standard+</option>
                        <option value="Royal">Royal+</option>
                        <option value="Premium">Premium+</option>
                        <option value="Super Premium">Super Premium</option>
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          props.onUpdateFeatureLock(item.key, {
                            globallyLocked: !item.globallyLocked,
                          })
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                          item.globallyLocked
                            ? 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        {item.globallyLocked ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            Locked
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            Unlocked
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* =========================================================
           * TAB 6: KYC VERIFICATION & TRUSTED STAMP
           * ========================================================= */}
          {safeActiveTab === 'kyc' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const biz = businesses.find((b) => b.id === kycBizId) || businesses[0];
                  if (!biz || kycDocNum.trim().length < 4) return;
                  props.onSubmitKyc({
                    id: `kyc_${Date.now()}`,
                    ownerId: userProfile.uid,
                    businessId: biz.id,
                    businessName: biz.businessName,
                    applicantName: kycApplicant.trim() || userProfile.displayName,
                    documentType: kycDocType,
                    documentNumber: kycDocNum.trim().toUpperCase(),
                    status: 'pending',
                    submittedAt: new Date().toISOString(),
                  });
                  setKycDocNum('');
                }}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit"
              >
                <h2 className="font-display text-base font-bold text-slate-900">
                  Submit Business KYC
                </h2>
                <select
                  value={kycBizId}
                  onChange={(e) => setKycBizId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {businesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.businessName}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Applicant Full Name"
                  value={kycApplicant}
                  onChange={(e) => setKycApplicant(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <select
                  value={kycDocType}
                  onChange={(e) => setKycDocType(e.target.value as KycRequest['documentType'])}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="GST Certificate">GST Certificate</option>
                  <option value="PAN">PAN Card</option>
                  <option value="Aadhaar">Aadhaar</option>
                  <option value="Trade License">Shop / Trade License</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="Document Number (e.g. 27AABCU9603R1ZM)"
                  value={kycDocNum}
                  onChange={(e) => setKycDocNum(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg uppercase"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                >
                  Submit for Verified Stamp
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h2 className="font-display text-base font-bold text-slate-900">
                    KYC Verification Queue
                  </h2>
                </div>
                <div className="divide-y divide-slate-200">
                  {kycRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="text-xs space-y-0.5">
                        <p className="text-sm font-semibold text-slate-900">{req.businessName}</p>
                        <p className="text-slate-600">
                          {req.applicantName} · {req.documentType}:{' '}
                          <span className="font-mono text-slate-900">{req.documentNumber}</span>
                        </p>
                        <p className="text-slate-500 tabular-nums">
                          Submitted {req.submittedAt.slice(0, 10)} · Status:{' '}
                          <strong
                            className={
                              req.status === 'verified'
                                ? 'text-emerald-700'
                                : req.status === 'rejected'
                                  ? 'text-red-700'
                                  : 'text-amber-700'
                            }
                          >
                            {req.status}
                          </strong>
                        </p>
                      </div>
                      {req.status === 'pending' && isSubAdminOrUp && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => props.onDecideKyc(req.id, 'verified')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
                          >
                            <BadgeCheck className="w-3.5 h-3.5" />
                            Approve & Stamp
                          </button>
                          <button
                            type="button"
                            onClick={() => props.onDecideKyc(req.id, 'rejected')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
                          >
                            <X className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
           * TAB 7: SEARCH KEYWORDS LOG WITH DATE (ADMIN)
           * ========================================================= */}
          {safeActiveTab === 'search_logs' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Saved Search Keywords (Admin View)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Every search performed across Directory, Jobs, Real Estate, and PG is saved with
                    exact date and match count.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => exportSearchLogsToExcel(filteredSearchLogs)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap self-start md:self-auto"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Excel
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="text-slate-500 font-medium">Top searched:</span>
                {topKeywords.map(([word, count]) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => setSearchKeywordQuery(word)}
                    className="px-2.5 py-1 bg-white border border-slate-200 rounded-md text-slate-700 hover:border-slate-400 tabular-nums"
                  >
                    {word} ({count})
                  </button>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex flex-wrap items-center gap-3">
                  <input
                    type="search"
                    placeholder="Filter keywords or city..."
                    value={searchKeywordQuery}
                    onChange={(e) => setSearchKeywordQuery(e.target.value)}
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg flex-1 min-w-[200px]"
                  />
                  <input
                    type="date"
                    aria-label="Filter search logs by date"
                    value={searchDateFilter}
                    onChange={(e) => setSearchDateFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  {(searchDateFilter || searchKeywordQuery) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchDateFilter('');
                        setSearchKeywordQuery('');
                      }}
                      className="text-xs text-blue-700 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">Search Keyword</th>
                        <th className="px-4 py-3 font-semibold">Module</th>
                        <th className="px-4 py-3 font-semibold">City Filter</th>
                        <th className="px-5 py-3 font-semibold text-right">Results</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredSearchLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="px-5 py-3 font-mono tabular-nums text-slate-600">
                            {log.searchedDate}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-900">{log.keyword}</td>
                          <td className="px-4 py-3 text-slate-600 capitalize">
                            {log.vertical.replace('_', ' ')}
                          </td>
                          <td className="px-4 py-3 text-slate-600">{log.cityFilter || 'All'}</td>
                          <td className="px-5 py-3 text-right font-mono tabular-nums text-slate-800">
                            {log.resultCount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="md:hidden divide-y divide-slate-200">
                  {filteredSearchLogs.map((log) => (
                    <div key={log.id} className="p-4 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{log.keyword}</p>
                        <p className="text-slate-500 capitalize">
                          {log.vertical.replace('_', ' ')} · {log.cityFilter || 'All'} ·{' '}
                          <span className="font-mono">{log.searchedDate}</span>
                        </p>
                      </div>
                      <span className="font-mono font-semibold text-slate-800 shrink-0 tabular-nums">
                        {log.resultCount} hits
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
           * TAB 8: ADS & NEWS MANAGER
           * ========================================================= */}
          {safeActiveTab === 'ads_news' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Sponsored Ads Campaigns
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!adTitle.trim() || !adSubtitle.trim()) return;
                    props.onAddAd({
                      id: `ad_${Date.now()}`,
                      ownerId: userProfile.uid,
                      title: adTitle.trim(),
                      subtitle: adSubtitle.trim(),
                      ctaLabel: adCta.trim() || 'Learn More',
                      placement: adPlacement,
                      category: 'All',
                      active: true,
                      clicks: 0,
                      createdAt: new Date().toISOString(),
                    });
                    setAdTitle('');
                    setAdSubtitle('');
                  }}
                  className="space-y-3"
                >
                  <input
                    type="text"
                    required
                    placeholder="Ad Headline *"
                    value={adTitle}
                    onChange={(e) => setAdTitle(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Ad Subtitle *"
                    value={adSubtitle}
                    onChange={(e) => setAdSubtitle(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="CTA Label"
                      value={adCta}
                      onChange={(e) => setAdCta(e.target.value)}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                    <select
                      value={adPlacement}
                      onChange={(e) => setAdPlacement(e.target.value as AdCampaign['placement'])}
                      className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="top_banner">Top Banner</option>
                      <option value="directory_spotlight">Directory Spotlight</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                  >
                    Create Ad Campaign
                  </button>
                </form>

                <div className="divide-y divide-slate-200 border-t border-slate-200 pt-2">
                  {ads.map((ad) => (
                    <div key={ad.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <p className="font-semibold text-slate-900">{ad.title}</p>
                        <p className="text-slate-500 tabular-nums">
                          {ad.placement.replace('_', ' ')} · {ad.clicks} clicks
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => props.onToggleAd(ad.id)}
                        className={`px-2.5 py-1 rounded-md font-semibold border ${
                          ad.active
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {ad.active ? 'Active' : 'Paused'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Quick Publish News (3 Formats)
                </h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newsHeadline.trim() || !newsBody.trim()) return;
                    props.onAddNews({
                      id: `news_${Date.now()}`,
                      authorId: userProfile.uid,
                      authorName: userProfile.displayName,
                      format: newsFormat,
                      headline: newsHeadline.trim(),
                      body: newsBody.trim(),
                      category: 'Editorial Update',
                      imageUrl: newsFormat === 'text_image' ? GENERATED_IMAGES.heroDistrict : undefined,
                      youtubeUrl: newsFormat === 'text_youtube' ? newsYoutube.trim() : undefined,
                      publishedAt: new Date().toISOString(),
                    });
                    setNewsHeadline('');
                    setNewsBody('');
                    setNewsYoutube('');
                  }}
                  className="space-y-3"
                >
                  <select
                    value={newsFormat}
                    onChange={(e) => setNewsFormat(e.target.value as NewsFormat)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="text_only">Only Text</option>
                    <option value="text_image">Text with Image</option>
                    <option value="text_youtube">Text with YouTube Video Link</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="News Headline *"
                    value={newsHeadline}
                    onChange={(e) => setNewsHeadline(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  {newsFormat === 'text_youtube' && (
                    <input
                      type="url"
                      required
                      placeholder="https://www.youtube.com/watch?v=..."
                      value={newsYoutube}
                      onChange={(e) => setNewsYoutube(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  )}
                  <textarea
                    rows={3}
                    required
                    placeholder="News story body..."
                    value={newsBody}
                    onChange={(e) => setNewsBody(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                  >
                    Publish to News Desk ({news.length} live)
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* =========================================================
           * TAB 9: EXCEL UPLOAD / DOWNLOAD
           * ========================================================= */}
          {safeActiveTab === 'excel' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Excel Bulk Upload & Download (.xlsx)
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  Download the formatted Excel template, bulk import new directory listings, or
                  export live businesses and search keyword logs.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={downloadBusinessTemplateExcel}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  <Download className="w-4 h-4" />
                  Download Import Template (.xlsx)
                </button>
                <button
                  type="button"
                  onClick={() => exportBusinessesToExcel(businesses)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  Export All Businesses ({businesses.length})
                </button>
                <button
                  type="button"
                  onClick={() => exportSearchLogsToExcel(searchLogs)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
                >
                  <Download className="w-4 h-4" />
                  Export Search Keywords ({searchLogs.length})
                </button>
                <a
                  href="/api/backup/export"
                  download="bazaargrid-backup.json"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
                >
                  <Download className="w-4 h-4" />
                  Download Full Platform JSON Backup
                </a>
              </div>

              <div className="border-t border-slate-200 pt-5 space-y-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Upload Filled Workbook (.xlsx or .csv)
                </label>
                <label className="flex flex-col items-center justify-center border border-dashed border-slate-300 rounded-xl p-8 bg-slate-50 cursor-pointer hover:bg-slate-100 transition-colors">
                  <Upload className="w-6 h-6 text-slate-500 mb-2" />
                  <span className="text-xs font-medium text-slate-700">
                    Click to select an Excel (.xlsx) or CSV file
                  </span>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleExcelFileChange}
                    className="sr-only"
                  />
                </label>
                {excelStatus && <p className="text-xs font-medium text-slate-700">{excelStatus}</p>}

                {excelPreview.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <p className="text-xs font-semibold text-slate-900">
                      Ready to import {excelPreview.length} rows:
                    </p>
                    <ul className="text-xs text-slate-700 space-y-1">
                      {excelPreview.slice(0, 5).map((r) => (
                        <li key={r.id}>
                          {r.businessName} — {r.category} ({r.city})
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => {
                        props.onBulkImportBusinesses(excelPreview);
                        setExcelPreview([]);
                        setExcelStatus('Bulk import completed and added to Online Directory.');
                      }}
                      className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
                    >
                      Commit Bulk Import
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* =========================================================
           * TAB 9B: TEAM & USERS (5-ROLE RBAC DIRECTORY)
           * ========================================================= */}
          {safeActiveTab === 'users' && isAdminOrUp && (
            <AdminTeamUsersPanel
              users={managedUsers}
              effectiveRole={effectiveRole}
              onAddUser={props.onAddManagedUser}
              onUpdateUser={props.onUpdateManagedUser}
              onDeleteUser={props.onDeleteManagedUser}
            />
          )}

          {/* =========================================================
           * TAB 10: WEBSITE, PWA, PLAY STORE TWA & WHITE LABELING
           * ========================================================= */}
          {safeActiveTab === 'white_label' && isOwnerOrUp && (
            <AdminLaunchCenterPanel
              whiteLabels={whiteLabels}
              activeWhiteLabelId={activeWhiteLabelId}
              userUid={userProfile.uid}
              liveBusinessesCount={businesses.length}
              liveMicrositesCount={businesses.filter((b) => b.websiteEnabled).length}
              onCreateWhiteLabel={props.onCreateWhiteLabel}
              onActivateWhiteLabel={props.onActivateWhiteLabel}
              onUpdateWhiteLabel={props.onUpdateWhiteLabel}
            />
          )}

          {/* =========================================================
           * TAB 11: LICENSE KEY GENERATION
           * ========================================================= */}
          {safeActiveTab === 'license_keys' && isOwnerOrUp && (
            <div className="space-y-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const keyCode = generateLicenseKey(keyTier);
                  props.onGenerateLicenseKey({
                    id: `key_${Date.now()}`,
                    keyCode,
                    planTier: keyTier,
                    validityDays: Math.max(1, Number(keyDays) || 365),
                    whatsappCredits: Math.max(0, Number(keyCredits) || 500),
                    assignedBrand: keyBrand.trim() || 'BazaarGrid Main',
                    status: 'active',
                    createdBy: userProfile.uid,
                    createdAt: new Date().toISOString(),
                  });
                }}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Activation License Key Generator
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Plan / Edition</label>
                    <select
                      value={keyTier}
                      onChange={(e) => setKeyTier(e.target.value as LicenseKey['planTier'])}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Royal">Royal</option>
                      <option value="Premium">Premium</option>
                      <option value="Super Premium">Super Premium</option>
                      <option value="White-Label">White-Label</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">Validity (Days)</label>
                    <input
                      type="number"
                      min={7}
                      max={3650}
                      value={keyDays}
                      onChange={(e) => setKeyDays(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">WhatsApp Credits</label>
                    <input
                      type="number"
                      min={0}
                      max={500000}
                      value={keyCredits}
                      onChange={(e) => setKeyCredits(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">White-Label Brand</label>
                    <input
                      type="text"
                      value={keyBrand}
                      onChange={(e) => setKeyBrand(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Generate New License Key
                </button>
              </form>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="px-5 py-3 font-semibold">License Key</th>
                        <th className="px-4 py-3 font-semibold">Plan & Brand</th>
                        <th className="px-4 py-3 font-semibold">Validity & Credits</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-5 py-3 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {licenseKeys.map((k) => (
                        <tr key={k.id}>
                          <td className="px-5 py-3 font-mono font-semibold text-slate-900">
                            {k.keyCode}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{k.planTier}</p>
                            <p className="text-slate-500">{k.assignedBrand || 'Default'}</p>
                          </td>
                          <td className="px-4 py-3 tabular-nums text-slate-700">
                            {k.validityDays}d · {k.whatsappCredits.toLocaleString('en-IN')} WA credits
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={
                                k.status === 'active'
                                  ? 'text-emerald-700 font-semibold'
                                  : k.status === 'redeemed'
                                    ? 'text-blue-700 font-semibold'
                                    : 'text-red-700 font-semibold'
                              }
                            >
                              {k.status}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() => {
                                void navigator.clipboard?.writeText(k.keyCode);
                                setCopiedKeyId(k.id);
                                setTimeout(() => setCopiedKeyId(''), 1500);
                              }}
                              className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-900 font-medium"
                            >
                              {copiedKeyId === k.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  Copy
                                </>
                              )}
                            </button>
                            {k.status === 'active' && (
                              <button
                                type="button"
                                onClick={() => props.onRevokeLicenseKey(k.id)}
                                className="text-red-700 font-medium hover:underline"
                              >
                                Revoke
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile License Key Cards */}
                <div className="md:hidden divide-y divide-slate-200">
                  {licenseKeys.map((k) => (
                    <div key={k.id} className="p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-slate-900">{k.keyCode}</span>
                        <span
                          className={
                            k.status === 'active'
                              ? 'text-emerald-700 font-semibold'
                              : k.status === 'redeemed'
                                ? 'text-blue-700 font-semibold'
                                : 'text-red-700 font-semibold'
                          }
                        >
                          {k.status}
                        </span>
                      </div>
                      <p className="text-slate-600 tabular-nums">
                        {k.planTier} · {k.validityDays}d · {k.whatsappCredits.toLocaleString('en-IN')} WA credits
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(k.keyCode);
                            setCopiedKeyId(k.id);
                            setTimeout(() => setCopiedKeyId(''), 1500);
                          }}
                          className="px-2.5 py-1.5 font-medium text-slate-800 border border-slate-300 rounded-md"
                        >
                          {copiedKeyId === k.id ? 'Copied' : 'Copy Key'}
                        </button>
                        {k.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => props.onRevokeLicenseKey(k.id)}
                            className="px-2.5 py-1.5 font-medium text-red-700 border border-red-200 rounded-md"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
           * TAB 12: ACTIVITY AUDIT LOGS
           * ========================================================= */}
          {safeActiveTab === 'activity_logs' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    System Activity Log
                  </h2>
                  <p className="text-xs text-slate-500">
                    Chronological audit trail across KYC, Websites, Reminders, Keys, and Excel Imports.
                  </p>
                </div>
                <ShieldCheck className="w-5 h-5 text-slate-400" />
              </div>
              <div className="divide-y divide-slate-200">
                {activityLogs.map((entry) => (
                  <div
                    key={entry.id}
                    className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{entry.action}</p>
                      <p className="text-slate-500">
                        {entry.module} · {entry.actorName} ({ROLE_LABELS[entry.actorRole]})
                        {entry.details ? ` · ${entry.details}` : ''}
                      </p>
                    </div>
                    <span className="font-mono text-slate-400 tabular-nums shrink-0">
                      {entry.createdAt.slice(0, 16).replace('T', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
