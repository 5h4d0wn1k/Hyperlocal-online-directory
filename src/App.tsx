import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  Briefcase,
  Building2,
  Home,
  LayoutDashboard,
  Newspaper,
  Search,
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
  PlanKey,
  PlanTier,
  PlatformApiSettings,
  PropertyListing,
  PublicVertical,
  QuoteRequest,
  QuoteStatus,
  QuoteUrgency,
  ReferralPartner,
  SearchKeywordLog,
  ServiceBooking,
  ServiceReminder,
  TrafficVisitLog,
  UserProfile,
  UserRole,
  WhiteLabelTenant,
} from './types/directory';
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
} from './data/seedData';
import {
  calculateBulkReminderDispatch,
  formatIsoDate,
  isFeatureUnlocked,
  normalizeDomain,
  ROLE_RANK,
} from './utils/domain';
import { LANGUAGE_LABELS, TRANSLATIONS } from './utils/i18n';
import {
  clearAllPersistedState,
  loadPersistedState,
  savePersistedState,
} from './utils/storage';
import {
  auth,
  deleteBusinessFromCloud,
  ensureUserProfile,
  fetchPublicBusinesses,
  fetchPublicJobs,
  fetchPublicProperties,
  fetchUserBookingsFromCloud,
  fetchUserQuotesFromCloud,
  persistActivityLogToCloud,
  persistAdToCloud,
  persistBusinessToCloud,
  persistJobToCloud,
  persistNewsToCloud,
  persistPlatformConfigToCloud,
  persistPropertyToCloud,
  persistQuoteRequestToCloud,
  persistReminderToCloud,
  persistSearchLogToCloud,
  persistServiceBookingToCloud,
  persistWhiteLabelToCloud,
  signInWithGoogle,
  signOutUser,
  updateUserProfileInCloud,
} from './lib/firebase';
import { api, setApiAuthToken } from './lib/api';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicDirectoryView } from './components/PublicDirectoryView';
import {
  HelpCenterView,
  JobPortalView,
  NewsPortalView,
  PlansView,
  PropertyPortalView,
} from './components/VerticalPortals';
import { OnePageWebsiteView } from './components/OnePageWebsiteView';
import { BusinessFormModal } from './components/BusinessFormModal';
import { ChatDrawerModal } from './components/ChatDrawerModal';
import { AdminWorkspace } from './components/AdminWorkspace';
import { BrandMark } from './components/BrandMark';
import { CheckoutModal, type CheckoutSelection } from './components/CheckoutModal';
import { InvoiceModal } from './components/InvoiceModal';
import { AuthModal } from './components/AuthModal';
import { ServiceBookingModal } from './components/ServiceBookingModal';
import { MyBookingsAndBillingModal } from './components/MyBookingsAndBillingModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { buildLocalBusinessJsonLd, getPageMetaForRoute } from './utils/seo';
import { detectDeviceCategory } from './utils/growth';

const DEFAULT_GUEST_PROFILE: UserProfile = DEFAULT_SERVER_PROFILE;

const VALID_PUBLIC_VERTICALS: PublicVertical[] = [
  'directory',
  'jobs',
  'real_estate',
  'pg_hostel',
  'news',
  'plans',
  'help',
];

const VALID_ADMIN_TABS: AdminTab[] = [
  'overview',
  'revenue',
  'growth',
  'my_businesses',
  'website_builder',
  'inquiries',
  'reminders',
  'feature_locks',
  'kyc',
  'search_logs',
  'ads_news',
  'excel',
  'users',
  'white_label',
  'license_keys',
  'activity_logs',
];

const TIER_TO_PLAN_KEY: Record<PlanTier, PlanKey> = {
  Standard: 'standard',
  Royal: 'royal',
  Premium: 'premium',
  'Super Premium': 'super_premium',
};

const PLAN_KEY_TO_TIER: Record<PlanKey, PlanTier> = {
  standard: 'Standard',
  royal: 'Royal',
  premium: 'Premium',
  super_premium: 'Super Premium',
};

function DirectoryPlatform() {
  // App Surface Mode
  const [surface, setSurface] = useState<'public' | 'admin' | 'microsite'>('public');
  const [publicVertical, setPublicVertical] = useState<PublicVertical>('directory');
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [activeMicrositeId, setActiveMicrositeId] = useState<string | null>(null);

  // Auth & Role (Bearer token stored strictly in React memory, never in localStorage)
  const [isFirebaseSignedIn, setIsFirebaseSignedIn] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile>(() =>
    loadPersistedState('userProfile', DEFAULT_GUEST_PROFILE),
  );
  const [previewRole, setPreviewRole] = useState<UserRole>(() =>
    loadPersistedState('previewRole', 'super_owner' as UserRole),
  );
  const [language, setLanguage] = useState<LanguageCode>(() =>
    loadPersistedState('language', 'en' as LanguageCode),
  );

  // Core Data Stores (Hydrated from localStorage + Cloud Firestore synced when authenticated)
  const [businesses, setBusinesses] = useState<BusinessListing[]>(() =>
    loadPersistedState('businesses', INITIAL_BUSINESSES),
  );
  const [jobs, setJobs] = useState<JobPost[]>(() =>
    loadPersistedState('jobs', INITIAL_JOBS),
  );
  const [properties, setProperties] = useState<PropertyListing[]>(() =>
    loadPersistedState('properties', INITIAL_PROPERTIES),
  );
  const [news, setNews] = useState<NewsArticle[]>(() =>
    loadPersistedState('news', INITIAL_NEWS),
  );
  const [ads, setAds] = useState<AdCampaign[]>(() =>
    loadPersistedState('ads', INITIAL_ADS),
  );
  const [reminders, setReminders] = useState<ServiceReminder[]>(() =>
    loadPersistedState('reminders', INITIAL_REMINDERS),
  );
  const [featureLocks, setFeatureLocks] = useState<Record<FeatureKey, FeatureLockConfig>>(() =>
    loadPersistedState('featureLocks', INITIAL_FEATURE_LOCKS),
  );
  const [kycRequests, setKycRequests] = useState<KycRequest[]>(() =>
    loadPersistedState('kycRequests', INITIAL_KYC_REQUESTS),
  );
  const [searchLogs, setSearchLogs] = useState<SearchKeywordLog[]>(() =>
    loadPersistedState('searchLogs', INITIAL_SEARCH_LOGS),
  );
  const [licenseKeys, setLicenseKeys] = useState<LicenseKey[]>(() =>
    loadPersistedState('licenseKeys', INITIAL_LICENSE_KEYS),
  );
  const [whiteLabels, setWhiteLabels] = useState<WhiteLabelTenant[]>(() =>
    loadPersistedState('whiteLabels', INITIAL_WHITE_LABELS),
  );
  const [activeWhiteLabelId, setActiveWhiteLabelId] = useState<string>(() =>
    loadPersistedState('activeWhiteLabelId', INITIAL_WHITE_LABELS[0].id),
  );
  const [apiSettings, setApiSettings] = useState<PlatformApiSettings>(() =>
    loadPersistedState('apiSettings', INITIAL_API_SETTINGS),
  );
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(() =>
    loadPersistedState('activityLogs', INITIAL_ACTIVITY_LOGS),
  );
  const [inquiries, setInquiries] = useState<InquiryThread[]>(() =>
    loadPersistedState('inquiries', INITIAL_INQUIRIES),
  );
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>(() =>
    loadPersistedState('managedUsers', INITIAL_MANAGED_USERS),
  );
  const [deliveryReceipts, setDeliveryReceipts] = useState<DeliveryReceipt[]>(
    INITIAL_DELIVERY_RECEIPTS,
  );
  const [gatewayStatus, setGatewayStatus] = useState<GatewayStatus>({
    whatsappLiveConfigured: false,
    smsLiveConfigured: false,
    serverPersistenceActive: true,
  });
  const [savedBusinessIds, setSavedBusinessIds] = useState<string[]>(() =>
    loadPersistedState('savedBusinessIds', [] as string[]),
  );
  const [monetizationSettings, setMonetizationSettings] = useState<MonetizationSettings>(() =>
    loadPersistedState('monetizationSettings', INITIAL_MONETIZATION_SETTINGS),
  );
  const [coupons, setCoupons] = useState<CouponCode[]>(() =>
    loadPersistedState('coupons', INITIAL_COUPONS),
  );
  const [billingOrders, setBillingOrders] = useState<BillingOrder[]>(() =>
    loadPersistedState('billingOrders', INITIAL_BILLING_ORDERS),
  );
  const [referrals, setReferrals] = useState<ReferralPartner[]>(() =>
    loadPersistedState('referrals', INITIAL_REFERRALS),
  );
  const [trafficLogs, setTrafficLogs] = useState<TrafficVisitLog[]>(() =>
    loadPersistedState('trafficLogs', INITIAL_TRAFFIC_LOGS),
  );
  const [serviceBookings, setServiceBookings] = useState<ServiceBooking[]>(() =>
    loadPersistedState('serviceBookings', INITIAL_SERVICE_BOOKINGS),
  );
  const [quoteRequests, setQuoteRequests] = useState<QuoteRequest[]>(() =>
    loadPersistedState('quoteRequests', INITIAL_QUOTE_REQUESTS),
  );

  // Track initial ?site= deep-link target until backend hydration finishes
  const pendingSiteParamRef = useRef<string | null>(
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('site') : null,
  );
  const urlInitializedRef = useRef(false);

  // Modals & Toast
  const [editingBusiness, setEditingBusiness] = useState<BusinessListing | null>(null);
  const [showBusinessModal, setShowBusinessModal] = useState(false);
  const [chatBusiness, setChatBusiness] = useState<BusinessListing | null>(null);
  const [checkoutSelection, setCheckoutSelection] = useState<CheckoutSelection | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<BillingOrder | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [bookingModalState, setBookingModalState] = useState<{
    mode: 'instant_book' | 'get_quotes';
    packageId?: string;
    business?: BusinessListing | null;
    category?: string;
  } | null>(null);
  const [myHubTab, setMyHubTab] = useState<'bookings' | 'quotes' | 'billing' | null>(null);
  const [toast, setToast] = useState<string>('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3500);
  };

  // Resolve ?site=, ?view=, and ?workspace= deep-links on initial load
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const siteParam = params.get('site');
    const viewParam = params.get('view') as PublicVertical | null;
    const workspaceParam = params.get('workspace') as AdminTab | null;

    if (siteParam) {
      const normalized = normalizeDomain(siteParam);
      const match = businesses.find(
        (b) =>
          b.id === siteParam ||
          (b.customDomain && normalizeDomain(b.customDomain) === normalized),
      );
      if (match) {
        setActiveMicrositeId(match.id);
        setSurface('microsite');
        pendingSiteParamRef.current = null;
      }
    } else if (workspaceParam && VALID_ADMIN_TABS.includes(workspaceParam)) {
      setAdminTab(workspaceParam);
      setSurface('admin');
    } else if (viewParam && VALID_PUBLIC_VERTICALS.includes(viewParam)) {
      setPublicVertical(viewParam);
      setSurface('public');
    }

    // Track incoming UTM marketing campaigns & partner referrals across devices
    const utmSource = params.get('utm_source');
    const utmMedium = params.get('utm_medium');
    const utmCampaign = params.get('utm_campaign');
    const refParam = params.get('ref');
    if (utmSource || refParam) {
      const device = detectDeviceCategory(
        typeof navigator !== 'undefined' ? navigator.userAgent : '',
        window.innerWidth,
      );
      if (refParam) {
        savePersistedState('attributedReferralCode', refParam.toUpperCase());
      }
      void api
        .trackVisit({
          source: utmSource || (refParam ? 'partner' : 'direct'),
          medium: utmMedium || (refParam ? 'referral' : 'organic'),
          campaign: utmCampaign || 'portal',
          referralCode: refParam || undefined,
          device,
          landingView: siteParam ? 'microsite' : viewParam || 'directory',
        })
        .then(({ visit, referrals: updatedRefs }) => {
          setTrafficLogs((prev) => [visit, ...prev]);
          setReferrals(updatedRefs);
        })
        .catch(() => {});
    }

    urlInitializedRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist local cache & bookmarks
  useEffect(() => {
    savePersistedState('userProfile', userProfile);
    savePersistedState('previewRole', previewRole);
    savePersistedState('language', language);
    savePersistedState('businesses', businesses);
    savePersistedState('jobs', jobs);
    savePersistedState('properties', properties);
    savePersistedState('news', news);
    savePersistedState('ads', ads);
    savePersistedState('reminders', reminders);
    savePersistedState('featureLocks', featureLocks);
    savePersistedState('kycRequests', kycRequests);
    savePersistedState('searchLogs', searchLogs);
    savePersistedState('licenseKeys', licenseKeys);
    savePersistedState('whiteLabels', whiteLabels);
    savePersistedState('activeWhiteLabelId', activeWhiteLabelId);
    savePersistedState('apiSettings', apiSettings);
    savePersistedState('activityLogs', activityLogs);
    savePersistedState('inquiries', inquiries);
    savePersistedState('managedUsers', managedUsers);
    savePersistedState('savedBusinessIds', savedBusinessIds);
    savePersistedState('monetizationSettings', monetizationSettings);
    savePersistedState('coupons', coupons);
    savePersistedState('billingOrders', billingOrders);
    savePersistedState('referrals', referrals);
    savePersistedState('trafficLogs', trafficLogs);
    savePersistedState('serviceBookings', serviceBookings);
    savePersistedState('quoteRequests', quoteRequests);
  }, [
    userProfile,
    previewRole,
    language,
    businesses,
    jobs,
    properties,
    news,
    ads,
    reminders,
    featureLocks,
    kycRequests,
    searchLogs,
    licenseKeys,
    whiteLabels,
    activeWhiteLabelId,
    apiSettings,
    activityLogs,
    inquiries,
    managedUsers,
    savedBusinessIds,
    monetizationSettings,
    coupons,
    billingOrders,
    referrals,
    trafficLogs,
    serviceBookings,
    quoteRequests,
  ]);

  // Hydrate full persistent state from Express backend + sync Firebase Auth on mount
  useEffect(() => {
    let active = true;
    api
      .bootstrap()
      .then(({ state, gatewayStatus: gw }) => {
        if (!active) return;
        setBusinesses(state.businesses);
        setJobs(state.jobs);
        setProperties(state.properties);
        setNews(state.news);
        setAds(state.ads);
        setReminders(state.reminders);
        setFeatureLocks(state.featureLocks);
        setKycRequests(state.kycRequests);
        setSearchLogs(state.searchLogs);
        setLicenseKeys(state.licenseKeys);
        setWhiteLabels(state.whiteLabels);
        setActiveWhiteLabelId(state.activeWhiteLabelId);
        setApiSettings(state.apiSettings);
        setActivityLogs(state.activityLogs);
        setInquiries(state.inquiries);
        setManagedUsers(state.managedUsers);
        setDeliveryReceipts(state.deliveryReceipts || []);
        if (state.monetizationSettings) setMonetizationSettings(state.monetizationSettings);
        if (Array.isArray(state.coupons)) setCoupons(state.coupons);
        if (Array.isArray(state.billingOrders)) setBillingOrders(state.billingOrders);
        if (Array.isArray(state.referrals)) setReferrals(state.referrals);
        if (Array.isArray(state.trafficLogs)) setTrafficLogs(state.trafficLogs);
        if (Array.isArray(state.serviceBookings)) setServiceBookings(state.serviceBookings);
        if (Array.isArray(state.quoteRequests)) setQuoteRequests(state.quoteRequests);
        setGatewayStatus(gw);
        if (!auth.currentUser) {
          setUserProfile(state.userProfile);
        }

        if (pendingSiteParamRef.current) {
          const siteQuery = pendingSiteParamRef.current;
          const normalized = normalizeDomain(siteQuery);
          const match = state.businesses.find(
            (b) =>
              b.id === siteQuery ||
              (b.customDomain && normalizeDomain(b.customDomain) === normalized),
          );
          if (match) {
            setActiveMicrositeId(match.id);
            setSurface('microsite');
            pendingSiteParamRef.current = null;
          }
        }
      })
      .catch(() => {
        // Fallback to localStorage / seed state if server is temporarily unavailable
      });

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setIsFirebaseSignedIn(true);
        try {
          const profile = await ensureUserProfile(firebaseUser);
          setUserProfile(profile);
          setPreviewRole(profile.role);
          if (profile.language) setLanguage(profile.language);
          const [cloudBookings, cloudQuotes] = await Promise.all([
            fetchUserBookingsFromCloud(firebaseUser.uid).catch(() => []),
            fetchUserQuotesFromCloud(firebaseUser.uid).catch(() => []),
          ]);
          if (active && cloudBookings.length > 0) {
            setServiceBookings((prev) => {
              const ids = new Set(prev.map((b) => b.id));
              const extra = cloudBookings.filter((b) => !ids.has(b.id));
              return extra.length > 0 ? [...extra, ...prev] : prev;
            });
          }
          if (active && cloudQuotes.length > 0) {
            setQuoteRequests((prev) => {
              const ids = new Set(prev.map((q) => q.id));
              const extra = cloudQuotes.filter((q) => !ids.has(q.id));
              return extra.length > 0 ? [...extra, ...prev] : prev;
            });
          }
        } catch (err) {
          console.error('Could not hydrate user profile:', err);
        }
      } else {
        setIsFirebaseSignedIn(false);
      }
    });

    fetchPublicBusinesses()
      .then((cloudBusinesses) => {
        if (!active || cloudBusinesses.length === 0) return;
        setBusinesses((prev) => {
          const existingIds = new Set(prev.map((b) => b.id));
          const extraCloud = cloudBusinesses.filter((b) => !existingIds.has(b.id));
          return extraCloud.length > 0 ? [...extraCloud, ...prev] : prev;
        });
      })
      .catch(() => {});

    fetchPublicJobs()
      .then((cloudJobs) => {
        if (!active || cloudJobs.length === 0) return;
        setJobs((prev) => {
          const existingIds = new Set(prev.map((j) => j.id));
          const extraCloud = cloudJobs.filter((j) => !existingIds.has(j.id));
          return extraCloud.length > 0 ? [...extraCloud, ...prev] : prev;
        });
      })
      .catch(() => {});

    fetchPublicProperties()
      .then((cloudProps) => {
        if (!active || cloudProps.length === 0) return;
        setProperties((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const extraCloud = cloudProps.filter((p) => !existingIds.has(p.id));
          return extraCloud.length > 0 ? [...extraCloud, ...prev] : prev;
        });
      })
      .catch(() => {});

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const dict = TRANSLATIONS[language];
  const activeWhiteLabel = useMemo(
    () => whiteLabels.find((w) => w.id === activeWhiteLabelId) || whiteLabels[0],
    [whiteLabels, activeWhiteLabelId],
  );
  const currentPlanTier = PLAN_KEY_TO_TIER[userProfile.planTier];
  const activeMicrosite = useMemo(
    () => businesses.find((b) => b.id === activeMicrositeId) || null,
    [businesses, activeMicrositeId],
  );

  // Sync shareable URL query string with active surface/vertical/microsite
  useEffect(() => {
    if (typeof window === 'undefined' || !urlInitializedRef.current) return;
    if (pendingSiteParamRef.current) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('site');
    url.searchParams.delete('view');
    url.searchParams.delete('workspace');
    if (surface === 'microsite' && activeMicrosite) {
      url.searchParams.set('site', activeMicrosite.customDomain || activeMicrosite.id);
    } else if (surface === 'admin') {
      url.searchParams.set('workspace', adminTab);
    } else if (surface === 'public' && publicVertical !== 'directory') {
      url.searchParams.set('view', publicVertical);
    }
    const nextPath = `${url.pathname}${url.search}`;
    const currentPath = `${window.location.pathname}${window.location.search}`;
    if (nextPath !== currentPath) {
      window.history.replaceState(null, '', nextPath);
    }
  }, [surface, publicVertical, adminTab, activeMicrosite]);

  // Dynamic SEO <title>, meta description, and LocalBusiness JSON-LD per view/microsite
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const meta = getPageMetaForRoute({
      brandName: activeWhiteLabel.brandName,
      surface,
      publicVertical,
      microsite: activeMicrosite,
    });
    document.title = meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', meta.description);

    const existingScript = document.getElementById('dynamic-business-jsonld');
    if (surface === 'microsite' && activeMicrosite) {
      const jsonLd = buildLocalBusinessJsonLd(activeMicrosite, window.location.href);
      const scriptEl = existingScript || document.createElement('script');
      scriptEl.id = 'dynamic-business-jsonld';
      scriptEl.setAttribute('type', 'application/ld+json');
      scriptEl.textContent = JSON.stringify(jsonLd);
      if (!existingScript) document.head.appendChild(scriptEl);
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [activeWhiteLabel.brandName, surface, publicVertical, activeMicrosite]);

  const appendActivity = (module: string, action: string, details?: string) => {
    const entry: ActivityLog = {
      id: `act_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      actorUid: userProfile.uid,
      actorName: userProfile.displayName,
      actorRole: previewRole,
      module,
      action,
      details,
      createdAt: new Date().toISOString(),
    };
    setActivityLogs((prev) => [entry, ...prev]);
    if (isFirebaseSignedIn) {
      void persistActivityLogToCloud(entry).catch(() => {});
    }
  };

  const logSearchWord = (
    keyword: string,
    vertical: SearchKeywordLog['vertical'],
    cityFilter: string,
    resultCount: number,
  ) => {
    const cleaned = keyword.trim();
    if (!cleaned) return;
    const entry: SearchKeywordLog = {
      id: `slog_${Date.now()}`,
      keyword: cleaned,
      vertical,
      cityFilter: cityFilter || 'All',
      resultCount,
      searchedDate: formatIsoDate(),
      createdAt: new Date().toISOString(),
    };
    setSearchLogs((prev) => [entry, ...prev]);
    void api
      .logSearch({
        keyword: cleaned,
        vertical,
        cityFilter: cityFilter || 'All',
        resultCount,
      })
      .catch(() => {});
    if (isFirebaseSignedIn) {
      void persistSearchLogToCloud(entry).catch(() => {});
    }
  };

  const handleSaveBusiness = (listing: BusinessListing, isEdit: boolean) => {
    setBusinesses((prev) =>
      isEdit ? prev.map((b) => (b.id === listing.id ? listing : b)) : [listing, ...prev],
    );
    setShowBusinessModal(false);
    setEditingBusiness(null);
    appendActivity(
      'Directory',
      isEdit ? `Updated ${listing.businessName}` : `Published ${listing.businessName}`,
      `${listing.category} · ${listing.city}`,
    );
    notify(isEdit ? 'Business listing updated.' : 'Business published to Online Directory.');
    const savePromise = isEdit
      ? api.updateBusiness(listing.id, listing)
      : api.createBusiness(listing);
    void savePromise
      .then(({ business }) => {
        setBusinesses((prev) => prev.map((b) => (b.id === listing.id ? business : b)));
      })
      .catch(() => {});
    if (isFirebaseSignedIn) {
      const canSetAdmin = ROLE_RANK[previewRole] >= ROLE_RANK.sub_admin;
      void persistBusinessToCloud(listing, canSetAdmin).catch(() => {});
    }
  };

  const handleToggleSaveBusiness = (businessId: string) => {
    setSavedBusinessIds((prev) => {
      const exists = prev.includes(businessId);
      notify(exists ? 'Removed from saved listings.' : 'Saved to your bookmarked listings.');
      return exists ? prev.filter((id) => id !== businessId) : [businessId, ...prev];
    });
  };

  const handleCopyShareLink = (biz: BusinessListing) => {
    const slug = encodeURIComponent(biz.customDomain || biz.id);
    const shareUrl = `${window.location.origin}/?site=${slug}`;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    notify(`Share link copied: ${shareUrl}`);
  };

  const handleAddReview = async (
    businessId: string,
    payload: { authorName: string; rating: number; comment: string },
  ) => {
    try {
      const { review } = await api.addBusinessReview(businessId, payload);
      setBusinesses((prev) =>
        prev.map((b) =>
          b.id === businessId ? { ...b, reviews: [review, ...(b.reviews || [])] } : b,
        ),
      );
      appendActivity('Reviews', `New ${review.rating}-star review by ${review.authorName}`);
      notify('Thank you! Your review has been published.');
    } catch {
      const fallbackReview = {
        id: `rev_${Date.now()}`,
        businessId,
        authorName: payload.authorName,
        rating: payload.rating,
        comment: payload.comment,
        verifiedCustomer: true,
        createdAt: new Date().toISOString(),
      };
      setBusinesses((prev) =>
        prev.map((b) =>
          b.id === businessId ? { ...b, reviews: [fallbackReview, ...(b.reviews || [])] } : b,
        ),
      );
      notify('Review published locally.');
    }
  };

  const handleReplyReview = async (businessId: string, reviewId: string, replyText: string) => {
    const cleanReply = replyText.trim();
    if (!cleanReply) return;
    const now = new Date().toISOString();
    setBusinesses((prev) =>
      prev.map((b) =>
        b.id === businessId
          ? {
              ...b,
              reviews: (b.reviews || []).map((r) =>
                r.id === reviewId ? { ...r, ownerReply: cleanReply, ownerReplyAt: now } : r,
              ),
            }
          : b,
      ),
    );
    try {
      const { review } = await api.replyBusinessReview(businessId, reviewId, cleanReply);
      const targetBiz = businesses.find((b) => b.id === businessId);
      setBusinesses((prev) =>
        prev.map((b) =>
          b.id === businessId
            ? {
                ...b,
                reviews: (b.reviews || []).map((r) => (r.id === reviewId ? review : r)),
              }
            : b,
        ),
      );
      appendActivity('Reviews', `Replied to customer review on ${targetBiz?.businessName || businessId}`);
      notify('Owner reply published.');
    } catch {
      notify('Owner reply saved locally.');
    }
  };

  const handleEngageBusiness = (businessId: string, metric: 'view' | 'call' | 'whatsapp') => {
    setBusinesses((prev) =>
      prev.map((b) => {
        if (b.id !== businessId) return b;
        if (metric === 'view') return { ...b, viewsCount: (b.viewsCount || 0) + 1 };
        if (metric === 'call') return { ...b, callClicks: (b.callClicks || 0) + 1 };
        return { ...b, whatsappClicks: (b.whatsappClicks || 0) + 1 };
      }),
    );
    void api.engageBusiness(businessId, metric).catch(() => {});
  };

  const handleRedeemKey = async (code: string): Promise<{ ok: boolean; message: string }> => {
    try {
      const res = await api.redeemLicenseKey(code);
      if (res.ok && res.userProfile) {
        setUserProfile(res.userProfile);
      }
      if (res.ok && res.licenseKey) {
        setLicenseKeys((prev) =>
          prev.map((k) => (k.id === res.licenseKey!.id ? res.licenseKey! : k)),
        );
        notify(res.message);
      }
      return { ok: res.ok, message: res.message };
    } catch {
      const found = licenseKeys.find((k) => k.keyCode.toUpperCase() === code.toUpperCase());
      if (!found) {
        return { ok: false, message: 'License key not found. Check the code and try again.' };
      }
      if (found.status !== 'active') {
        return { ok: false, message: `This key is already ${found.status}.` };
      }
      setLicenseKeys((prev) =>
        prev.map((k) => (k.id === found.id ? { ...k, status: 'redeemed' } : k)),
      );
      const nextPlanKey: PlanKey =
        found.planTier === 'White-Label' ? 'super_premium' : TIER_TO_PLAN_KEY[found.planTier];
      setUserProfile((prev) => ({
        ...prev,
        planTier: nextPlanKey,
        whatsappBalance: prev.whatsappBalance + found.whatsappCredits,
        activeLicenseKey: found.keyCode,
      }));
      notify(`Activated ${found.planTier} plan and added ${found.whatsappCredits} WhatsApp credits.`);
      return {
        ok: true,
        message: `Success! Activated ${found.planTier} plan with +${found.whatsappCredits} WhatsApp credits.`,
      };
    }
  };

  const handleOpenWebsite = (biz: BusinessListing) => {
    setActiveMicrositeId(biz.id);
    setSurface('microsite');
    window.scrollTo(0, 0);
  };

  const handleAdClick = (ad: AdCampaign) => {
    setAds((prev) => prev.map((a) => (a.id === ad.id ? { ...a, clicks: a.clicks + 1 } : a)));
    void api.clickAd(ad.id).catch(() => {});
    if (ad.targetUrl?.startsWith('#site:')) {
      const targetId = ad.targetUrl.replace('#site:', '');
      const biz = businesses.find((b) => b.id === targetId);
      if (biz) handleOpenWebsite(biz);
      return;
    }
    if (ad.targetUrl === '#plans') {
      setPublicVertical('plans');
      window.scrollTo(0, 0);
    }
  };

  const isAuthenticated = isFirebaseSignedIn || Boolean(authToken);
  const authProviderLabel = isFirebaseSignedIn
    ? 'Google Account (Firebase)'
    : authToken
      ? 'Email & Password Account'
      : '';

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogle();
      notify('Signed in with Google and synced to Firestore.');
    } catch {
      notify('Google sign-in popup was closed or blocked.');
      throw new Error('Google sign-in popup was closed or blocked.');
    }
  };

  const handleEmailLogin = async (payload: {
    email: string;
    password: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await api.loginAccount(payload);
      setAuthToken(res.token);
      setApiAuthToken(res.token);
      setUserProfile(res.userProfile);
      setPreviewRole(res.userProfile.role);
      notify(`Welcome back, ${res.userProfile.displayName}!`);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Invalid email or password.',
      };
    }
  };

  const handleEmailRegister = async (payload: {
    displayName: string;
    email: string;
    phone?: string;
    password: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await api.registerAccount(payload);
      setAuthToken(res.token);
      setApiAuthToken(res.token);
      setUserProfile(res.userProfile);
      setPreviewRole(res.userProfile.role);
      if (res.managedUser) {
        setManagedUsers((prev) => [
          res.managedUser!,
          ...prev.filter((u) => u.id !== res.managedUser!.id),
        ]);
      }
      notify(`Account created for ${res.userProfile.displayName}!`);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Could not register account.',
      };
    }
  };

  const handleGoogleSignOut = async () => {
    if (authToken) {
      await api.logoutAccount().catch(() => {});
      setAuthToken(null);
      setApiAuthToken(null);
    }
    if (isFirebaseSignedIn) {
      await signOutUser().catch(() => {});
    }
    setUserProfile(DEFAULT_GUEST_PROFILE);
    setPreviewRole('super_owner');
    notify('Signed out safely.');
  };

  const handleCreateServiceBooking = async (payload: {
    packageId: string;
    businessId?: string;
    customerName: string;
    customerPhone: string;
    address: string;
    city: string;
    scheduledDate: string;
    timeSlot: string;
    quantity: number;
    selectedAddOnIds: string[];
    paymentMode: 'pay_after_service' | 'upi_online';
    notes?: string;
  }) => {
    try {
      const res = await api.createServiceBooking({
        ...payload,
        ownerId: userProfile.uid,
      });
      setServiceBookings((prev) => [res.booking, ...prev]);
      if (res.inquiry) {
        setInquiries((prev) => [res.inquiry!, ...prev]);
      }
      if (isFirebaseSignedIn) {
        void persistServiceBookingToCloud(res.booking).catch(() => {});
      }
      appendActivity(
        'Home Services',
        `Confirmed booking ${res.booking.bookingCode} (${res.booking.packageTitle})`,
        `${res.booking.customerName} · ${res.booking.city}`,
      );
      notify(`Booking ${res.booking.bookingCode} confirmed for ${res.booking.scheduledDate}.`);
      return { ok: true, booking: res.booking };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Could not confirm service booking.',
      };
    }
  };

  const handleCreateQuoteRequest = async (payload: {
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
  }) => {
    try {
      const res = await api.createQuoteRequest({
        ...payload,
        ownerId: userProfile.uid,
      });
      setQuoteRequests((prev) => [res.quote, ...prev]);
      if (res.inquiry) {
        setInquiries((prev) => [res.inquiry!, ...prev]);
      }
      if (isFirebaseSignedIn) {
        void persistQuoteRequestToCloud(res.quote).catch(() => {});
      }
      appendActivity(
        'Sulekha Quotes',
        `Quote ${res.quote.quoteCode} matched ${res.matchedBusinesses.length} experts`,
        `${res.quote.subService} · ${res.quote.city}`,
      );
      notify(`Quote ${res.quote.quoteCode} matched ${res.matchedBusinesses.length} verified pros!`);
      return { ok: true, quote: res.quote, matchedBusinesses: res.matchedBusinesses };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Could not submit quote request.',
      };
    }
  };

  const handleUpdateBookingStatus = (
    bookingId: string,
    status: BookingStatus,
    assignedTechnician?: string,
  ) => {
    setServiceBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status,
              assignedTechnician:
                assignedTechnician !== undefined ? assignedTechnician : b.assignedTechnician,
              updatedAt: new Date().toISOString(),
            }
          : b,
      ),
    );
    void api
      .updateServiceBookingStatus(bookingId, status, assignedTechnician)
      .then(({ booking }) => {
        setServiceBookings((prev) => prev.map((b) => (b.id === bookingId ? booking : b)));
      })
      .catch(() => {});
    notify(`Booking updated to ${status.replace('_', ' ')}.`);
  };

  const handleUpdateQuoteStatus = (quoteId: string, status: QuoteStatus) => {
    setQuoteRequests((prev) =>
      prev.map((q) =>
        q.id === quoteId ? { ...q, status, updatedAt: new Date().toISOString() } : q,
      ),
    );
    void api
      .updateQuoteRequestStatus(quoteId, status)
      .then(({ quote }) => {
        setQuoteRequests((prev) => prev.map((q) => (q.id === quoteId ? quote : q)));
      })
      .catch(() => {});
    notify(`Quote status updated to ${status}.`);
  };

  const handleRefundBillingOrder = (orderId: string, reason: string) => {
    void api
      .refundBillingOrder(orderId, reason)
      .then((res) => {
        setBillingOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
        if (res.userProfile) setUserProfile(res.userProfile);
        appendActivity('Revenue & Billing', `Refunded order ${res.order.invoiceNumber}`, reason);
        notify(`Refund issued for invoice ${res.order.invoiceNumber}.`);
      })
      .catch((err) => {
        notify(err instanceof Error ? err.message : 'Could not refund billing order.');
      });
  };

  const handleBusinessChatSend = (payload: {
    business: BusinessListing;
    senderName: string;
    senderPhone: string;
    text: string;
  }) => {
    const now = new Date().toISOString();
    const msg = {
      id: `msg_${Date.now()}`,
      sender: 'customer' as const,
      senderName: payload.senderName,
      text: payload.text,
      createdAt: now,
    };

    setInquiries((prev) => {
      const existing = prev.find(
        (t) =>
          t.type === 'business_chat' &&
          t.targetId === payload.business.id &&
          t.customerPhone.replace(/\D/g, '') === payload.senderPhone.replace(/\D/g, ''),
      );
      if (existing) {
        return [
          {
            ...existing,
            status: 'open',
            updatedAt: now,
            messages: [...existing.messages, msg],
          },
          ...prev.filter((t) => t.id !== existing.id),
        ];
      }
      const nextThread: InquiryThread = {
        id: `inq_${Date.now()}`,
        type: 'business_chat',
        targetId: payload.business.id,
        targetName: payload.business.businessName,
        customerName: payload.senderName,
        customerPhone: payload.senderPhone,
        status: 'open',
        messages: [msg],
        updatedAt: now,
      };
      return [nextThread, ...prev];
    });

    void api
      .upsertInquiry({
        type: 'business_chat',
        targetId: payload.business.id,
        targetName: payload.business.businessName,
        customerName: payload.senderName,
        customerPhone: payload.senderPhone,
        text: payload.text,
      })
      .then(({ thread }) => {
        setInquiries((prev) => [thread, ...prev.filter((t) => t.id !== thread.id)]);
      })
      .catch(() => {});

    appendActivity(
      'Business Chat',
      `Message sent to ${payload.business.businessName}`,
      `From ${payload.senderName} (${payload.senderPhone})`,
    );
    notify(`Message sent to ${payload.business.businessName}.`);
  };

  const handleResetDemoData = () => {
    clearAllPersistedState();
    setSavedBusinessIds([]);
    void api
      .resetDatabase()
      .then(({ state }) => {
        setUserProfile(state.userProfile);
        setBusinesses(state.businesses);
        setJobs(state.jobs);
        setProperties(state.properties);
        setNews(state.news);
        setAds(state.ads);
        setReminders(state.reminders);
        setFeatureLocks(state.featureLocks);
        setKycRequests(state.kycRequests);
        setSearchLogs(state.searchLogs);
        setLicenseKeys(state.licenseKeys);
        setWhiteLabels(state.whiteLabels);
        setActiveWhiteLabelId(state.activeWhiteLabelId);
        setApiSettings(state.apiSettings);
        setActivityLogs(state.activityLogs);
        setInquiries(state.inquiries);
        setManagedUsers(state.managedUsers);
        setDeliveryReceipts(state.deliveryReceipts || []);
        if (state.monetizationSettings) setMonetizationSettings(state.monetizationSettings);
        if (Array.isArray(state.coupons)) setCoupons(state.coupons);
        if (Array.isArray(state.billingOrders)) setBillingOrders(state.billingOrders);
        if (Array.isArray(state.referrals)) setReferrals(state.referrals);
        if (Array.isArray(state.trafficLogs)) setTrafficLogs(state.trafficLogs);
        if (Array.isArray(state.serviceBookings)) setServiceBookings(state.serviceBookings);
        if (Array.isArray(state.quoteRequests)) setQuoteRequests(state.quoteRequests);
      })
      .catch(() => {
        setUserProfile(DEFAULT_GUEST_PROFILE);
        setBusinesses(INITIAL_BUSINESSES);
        setJobs(INITIAL_JOBS);
        setProperties(INITIAL_PROPERTIES);
        setNews(INITIAL_NEWS);
        setAds(INITIAL_ADS);
        setReminders(INITIAL_REMINDERS);
        setFeatureLocks(INITIAL_FEATURE_LOCKS);
        setKycRequests(INITIAL_KYC_REQUESTS);
        setSearchLogs(INITIAL_SEARCH_LOGS);
        setLicenseKeys(INITIAL_LICENSE_KEYS);
        setWhiteLabels(INITIAL_WHITE_LABELS);
        setActiveWhiteLabelId(INITIAL_WHITE_LABELS[0].id);
        setApiSettings(INITIAL_API_SETTINGS);
        setActivityLogs(INITIAL_ACTIVITY_LOGS);
        setInquiries(INITIAL_INQUIRIES);
        setManagedUsers(INITIAL_MANAGED_USERS);
        setDeliveryReceipts(INITIAL_DELIVERY_RECEIPTS);
        setMonetizationSettings(INITIAL_MONETIZATION_SETTINGS);
        setCoupons(INITIAL_COUPONS);
        setBillingOrders(INITIAL_BILLING_ORDERS);
        setReferrals(INITIAL_REFERRALS);
        setTrafficLogs(INITIAL_TRAFFIC_LOGS);
        setServiceBookings(INITIAL_SERVICE_BOOKINGS);
        setQuoteRequests(INITIAL_QUOTE_REQUESTS);
      });
    setPreviewRole('super_owner');
    setLanguage('en');
    notify('Starter directory dataset restored.');
  };

  const activeChatThread = useMemo(() => {
    if (!chatBusiness) return null;
    return (
      inquiries.find(
        (t) => t.type === 'business_chat' && t.targetId === chatBusiness.id,
      ) || null
    );
  }, [inquiries, chatBusiness]);

  // -------------------------------------------------------
  // SURFACE 1: FULL-SCREEN ONE-PAGE BUSINESS WEBSITE VIEW
  // -------------------------------------------------------
  if (surface === 'microsite' && activeMicrosite) {
    return (
      <>
        <OnePageWebsiteView
          business={activeMicrosite}
          platformBrand={activeWhiteLabel.brandName}
          onBack={() => setSurface('public')}
          onOpenChat={(biz) => setChatBusiness(biz)}
          onCopyShareLink={handleCopyShareLink}
          onAddReview={handleAddReview}
          onInquirySent={({ business, senderName, senderPhone, message }) => {
            handleBusinessChatSend({
              business,
              senderName,
              senderPhone,
              text: message,
            });
          }}
        />
        {chatBusiness && (
          <ChatDrawerModal
            business={chatBusiness}
            existingThread={activeChatThread}
            defaultSenderName={userProfile.displayName}
            defaultSenderPhone={userProfile.phone || ''}
            onClose={() => setChatBusiness(null)}
            onSendMessage={handleBusinessChatSend}
          />
        )}
        {toast && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  // -------------------------------------------------------
  // SURFACE 2: MULTI-ROLE ADMIN & CUSTOMER WORKSPACE
  // -------------------------------------------------------
  if (surface === 'admin') {
    return (
      <>
        <AdminWorkspace
          activeTab={adminTab}
          onSelectTab={setAdminTab}
          onExitWorkspace={() => setSurface('public')}
          userProfile={userProfile}
          effectiveRole={previewRole}
          onChangePreviewRole={setPreviewRole}
          isFirebaseSignedIn={isAuthenticated}
          onGoogleSignIn={() => setShowAuthModal(true)}
          onGoogleSignOut={handleGoogleSignOut}
          language={language}
          onChangeLanguage={setLanguage}
          dict={dict}
          businesses={businesses}
          reminders={reminders}
          featureLocks={featureLocks}
          kycRequests={kycRequests}
          searchLogs={searchLogs}
          ads={ads}
          news={news}
          licenseKeys={licenseKeys}
          whiteLabels={whiteLabels}
          activeWhiteLabelId={activeWhiteLabelId}
          apiSettings={apiSettings}
          activityLogs={activityLogs}
          inquiries={inquiries}
          managedUsers={managedUsers}
          gatewayStatus={gatewayStatus}
          deliveryReceipts={deliveryReceipts}
          monetizationSettings={monetizationSettings}
          coupons={coupons}
          billingOrders={billingOrders}
          onSaveMonetizationSettings={(patch) => {
            setMonetizationSettings((prev) => ({ ...prev, ...patch }));
            void api
              .updateMonetizationSettings(patch)
              .then(({ monetizationSettings: saved }) => setMonetizationSettings(saved))
              .catch(() => {});
            appendActivity('Monetization', 'Updated owner payout UPI & GST settings');
            notify('Payout & GST settings saved.');
          }}
          onVerifyBillingOrder={(orderId, decision) => {
            void api
              .verifyBillingOrder(orderId, decision)
              .then((res) => {
                setBillingOrders((prev) =>
                  prev.map((o) => (o.id === orderId ? res.order : o)),
                );
                if (res.userProfile) setUserProfile(res.userProfile);
                if (res.ads) setAds(res.ads);
                if (res.licenseKeys) setLicenseKeys(res.licenseKeys);
                appendActivity(
                  'Revenue & Billing',
                  decision === 'paid'
                    ? `Approved payment ${res.order.invoiceNumber}`
                    : `Rejected payment ${res.order.invoiceNumber}`,
                );
                notify(
                  decision === 'paid'
                    ? `Payment ${res.order.invoiceNumber} verified and entitlements unlocked.`
                    : `Payment ${res.order.invoiceNumber} marked rejected.`,
                );
              })
              .catch(() => {
                notify('Could not verify billing order.');
              });
          }}
          onRefundBillingOrder={handleRefundBillingOrder}
          onAddCoupon={async (payload) => {
            try {
              const { coupon } = await api.addCoupon(payload);
              setCoupons((prev) => [coupon, ...prev]);
              notify(`Promo coupon ${coupon.code} created.`);
              return { ok: true };
            } catch (err) {
              return {
                ok: false,
                error: err instanceof Error ? err.message : 'Could not create coupon.',
              };
            }
          }}
          onToggleCoupon={(id) => {
            setCoupons((prev) =>
              prev.map((c) => (c.id === id ? { ...c, active: !c.active } : c)),
            );
            void api.toggleCoupon(id).catch(() => {});
          }}
          onDeleteCoupon={(id) => {
            setCoupons((prev) => prev.filter((c) => c.id !== id));
            void api.deleteCoupon(id).catch(() => {});
            notify('Coupon deleted.');
          }}
          onOpenAddBusiness={() => {
            setEditingBusiness(null);
            setShowBusinessModal(true);
          }}
          onOpenEditBusiness={(biz) => {
            setEditingBusiness(biz);
            setShowBusinessModal(true);
          }}
          onOpenWebsite={handleOpenWebsite}
          onCopyMicrositeLink={handleCopyShareLink}
          onVerifyDomainDns={async (domain, businessId) => {
            const res = await api.verifyDomainDns(domain, businessId);
            if (res.resolved) {
              setBusinesses((prev) =>
                prev.map((b) => (b.id === businessId ? { ...b, domainVerified: true } : b)),
              );
            }
            notify(
              res.resolved
                ? `Verified live DNS for ${res.domain}.`
                : `DNS check completed for ${res.domain}.`,
            );
            return res;
          }}
          onUpdateBusiness={(updated) => {
            setBusinesses((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
            appendActivity('Directory', `Updated ${updated.businessName}`, updated.customDomain || updated.tier);
            void api.updateBusiness(updated.id, updated).catch(() => {});
            if (isFirebaseSignedIn) {
              void persistBusinessToCloud(updated, true).catch(() => {});
            }
          }}
          onDeleteBusiness={(id) => {
            const target = businesses.find((b) => b.id === id);
            setBusinesses((prev) => prev.filter((b) => b.id !== id));
            appendActivity('Directory', `Removed business ${target?.businessName || id}`);
            notify('Business listing deleted.');
            void api.deleteBusiness(id).catch(() => {});
            if (isFirebaseSignedIn) {
              void deleteBusinessFromCloud(id).catch(() => {});
            }
          }}
          onBulkImportBusinesses={(rows) => {
            setBusinesses((prev) => [...rows, ...prev]);
            appendActivity('Excel Import', `Imported ${rows.length} directory listings`);
            notify(`Imported ${rows.length} businesses from Excel.`);
            void api.bulkImportBusinesses(rows).catch(() => {});
          }}
          onUpdateProfile={(patch) => {
            setUserProfile((prev) => ({
              ...prev,
              displayName: patch.displayName,
              phone: patch.phone,
              language: patch.language,
            }));
            appendActivity('My Profile', 'Updated account profile details', patch.displayName);
            notify('Profile saved.');
            void api.updateProfile(patch).catch(() => {});
            if (isFirebaseSignedIn) {
              void updateUserProfileInCloud(patch).catch(() => {});
            }
          }}
          onResetDemoData={handleResetDemoData}
          onReplyInquiry={(threadId, text) => {
            const now = new Date().toISOString();
            setInquiries((prev) =>
              prev.map((t) =>
                t.id === threadId
                  ? {
                      ...t,
                      status: 'replied',
                      updatedAt: now,
                      messages: [
                        ...t.messages,
                        {
                          id: `msg_${Date.now()}`,
                          sender: 'business',
                          senderName: userProfile.displayName,
                          text,
                          createdAt: now,
                        },
                      ],
                    }
                  : t,
              ),
            );
            void api.replyInquiry(threadId, text, userProfile.displayName).catch(() => {});
            appendActivity('Inquiries', `Replied to inquiry thread ${threadId}`);
            notify('Reply sent.');
          }}
          onResolveInquiry={(threadId) => {
            setInquiries((prev) =>
              prev.map((t) =>
                t.id === threadId
                  ? { ...t, status: 'resolved', updatedAt: new Date().toISOString() }
                  : t,
              ),
            );
            void api.resolveInquiry(threadId).catch(() => {});
            appendActivity('Inquiries', `Marked thread ${threadId} as resolved`);
            notify('Inquiry marked resolved.');
          }}
          onUpdateInquiryStage={(threadId, leadStage, dealValueInr) => {
            const now = new Date().toISOString();
            setInquiries((prev) =>
              prev.map((t) =>
                t.id === threadId
                  ? {
                      ...t,
                      leadStage,
                      dealValueInr:
                        dealValueInr !== undefined
                          ? Math.max(0, Math.round(dealValueInr))
                          : t.dealValueInr,
                      status:
                        leadStage === 'won' || leadStage === 'lost' ? 'resolved' : 'open',
                      updatedAt: now,
                    }
                  : t,
              ),
            );
            void api.updateInquiryStage(threadId, leadStage, dealValueInr).catch(() => {});
            appendActivity(
              'CRM Pipeline',
              `Moved lead ${threadId} to ${leadStage.toUpperCase()}`,
              dealValueInr !== undefined ? `₹${Math.round(dealValueInr).toLocaleString('en-IN')}` : undefined,
            );
            notify(`Lead pipeline stage updated to ${leadStage}.`);
          }}
          serviceBookings={serviceBookings}
          quoteRequests={quoteRequests}
          onUpdateBookingStatus={handleUpdateBookingStatus}
          onUpdateQuoteStatus={handleUpdateQuoteStatus}
          onAddReminder={(rem) => {
            setReminders((prev) => [rem, ...prev]);
            appendActivity('Reminders', `Scheduled reminder for ${rem.customerName}`, rem.nextDueDate);
            notify('Service reminder scheduled.');
            void api.addReminder(rem).catch(() => {});
            if (isFirebaseSignedIn) {
              void persistReminderToCloud(rem).catch(() => {});
            }
          }}
          onSendReminderNow={async (rem) => {
            if (userProfile.whatsappBalance <= 0) {
              notify('Insufficient WhatsApp message balance.');
              return null;
            }
            try {
              const res = await api.dispatchReminder(rem.id);
              setUserProfile((prev) => ({ ...prev, whatsappBalance: res.balance }));
              setReminders((prev) =>
                prev.map((r) => (r.id === rem.id ? res.reminder || { ...r, status: 'sent' } : r)),
              );
              setDeliveryReceipts((prev) => [res.receipt, ...prev]);
              appendActivity(
                'WhatsApp API',
                `Dispatched reminder to ${rem.customerName} (${rem.customerPhone})`,
                `Gateway: ${res.receipt.gateway} · Msg: ${res.receipt.messageId}`,
              );
              notify(`Reminder dispatched to ${rem.customerName}. Balance: ${res.balance} credits.`);
              return res.receipt;
            } catch {
              setUserProfile((prev) => ({
                ...prev,
                whatsappBalance: Math.max(0, prev.whatsappBalance - 1),
              }));
              setReminders((prev) =>
                prev.map((r) => (r.id === rem.id ? { ...r, status: 'sent' } : r)),
              );
              notify(`Reminder dispatched to ${rem.customerName}. Balance decremented by 1.`);
              return null;
            }
          }}
          onSendAllDueReminders={async () => {
            try {
              const res = await api.bulkDispatchReminders();
              setUserProfile((prev) => ({ ...prev, whatsappBalance: res.balance }));
              if (res.reminders) setReminders(res.reminders);
              if (res.receipt) {
                setDeliveryReceipts((prev) => [res.receipt!, ...prev]);
              }
              if (res.dispatched > 0) {
                appendActivity(
                  'WhatsApp API',
                  `Bulk dispatched ${res.dispatched} service reminders`,
                  `${res.dispatched} credits deducted · Remaining: ${res.balance}`,
                );
                notify(`Dispatched ${res.dispatched} reminders (-${res.dispatched} WhatsApp credits).`);
              } else {
                notify('No due reminders or insufficient WhatsApp credits.');
              }
              return { dispatched: res.dispatched, shortfall: res.shortfall, receipt: res.receipt };
            } catch {
              const scheduled = reminders.filter((r) => r.status === 'scheduled');
              const plan = calculateBulkReminderDispatch(scheduled.length, userProfile.whatsappBalance);
              if (plan.dispatchable === 0) {
                notify('No due reminders or insufficient WhatsApp credits.');
                return { dispatched: 0, shortfall: plan.shortfall };
              }
              const idsToSend = new Set(scheduled.slice(0, plan.dispatchable).map((r) => r.id));
              setReminders((prev) =>
                prev.map((r) => (idsToSend.has(r.id) ? { ...r, status: 'sent' } : r)),
              );
              setUserProfile((prev) => ({ ...prev, whatsappBalance: plan.remainingBalance }));
              notify(`Dispatched ${plan.dispatchable} reminders (-${plan.dispatchable} WhatsApp credits).`);
              return { dispatched: plan.dispatchable, shortfall: plan.shortfall };
            }
          }}
          onTestGateway={async (phone, channel) => {
            try {
              const res = await api.testGateway(phone, channel);
              setDeliveryReceipts((prev) => [res.receipt, ...prev]);
              setGatewayStatus(res.gatewayStatus);
              notify(`Gateway test logged (${res.receipt.messageId}).`);
              return res.receipt;
            } catch {
              notify('Could not reach messaging gateway endpoint.');
              return null;
            }
          }}
          onCompleteReminder={(id) => {
            setReminders((prev) =>
              prev.map((r) => (r.id === id ? { ...r, status: 'completed' } : r)),
            );
            void api.completeReminder(id).catch(() => {});
            notify('Reminder marked completed.');
          }}
          onDeleteReminder={(id) => {
            setReminders((prev) => prev.filter((r) => r.id !== id));
            void api.deleteReminder(id).catch(() => {});
            notify('Reminder deleted.');
          }}
          onTopUpWhatsappBalance={(amount) => {
            setUserProfile((prev) => ({
              ...prev,
              whatsappBalance: prev.whatsappBalance + amount,
            }));
            void api
              .topUpBalance(amount)
              .then(({ balance }) =>
                setUserProfile((prev) => ({ ...prev, whatsappBalance: balance })),
              )
              .catch(() => {});
            appendActivity('WhatsApp Balance', `Added ${amount} message credits`);
            notify(`Added ${amount} WhatsApp credits.`);
          }}
          onSaveApiSettings={(next) => {
            setApiSettings(next);
            void api.updateApiSettings(next).catch(() => {});
            if (isFirebaseSignedIn) {
              void persistPlatformConfigToCloud({
                featureLocks,
                whatsappProvider: next.whatsappProvider,
                whatsappEndpoint: next.whatsappEndpoint,
                smsProvider: next.smsProvider,
                smsSenderId: next.smsSenderId,
              }).catch(() => {});
            }
            appendActivity('API Config', 'Updated WhatsApp & SMS gateway settings', next.smsSenderId);
            notify('WhatsApp & SMS API configuration saved.');
          }}
          onUpdateFeatureLock={(key, patch) => {
            const nextLocks = {
              ...featureLocks,
              [key]: { ...featureLocks[key], ...patch },
            };
            setFeatureLocks(nextLocks);
            void api.updateFeatureLock(key, patch).catch(() => {});
            if (isFirebaseSignedIn) {
              void persistPlatformConfigToCloud({
                featureLocks: nextLocks,
                whatsappProvider: apiSettings.whatsappProvider,
                whatsappEndpoint: apiSettings.whatsappEndpoint,
                smsProvider: apiSettings.smsProvider,
                smsSenderId: apiSettings.smsSenderId,
              }).catch(() => {});
            }
            appendActivity(
              'Feature Locks',
              `Updated lock policy for ${featureLocks[key].label}`,
              patch.globallyLocked !== undefined
                ? patch.globallyLocked
                  ? 'Locked globally'
                  : 'Unlocked'
                : `Min plan: ${patch.minPlan}`,
            );
          }}
          onSubmitKyc={(req) => {
            setKycRequests((prev) => [req, ...prev]);
            setUserProfile((prev) => ({ ...prev, kycStatus: 'pending' }));
            void api.submitKyc(req).catch(() => {});
            appendActivity('KYC', `Submitted ${req.documentType} for ${req.businessName}`);
            notify('KYC request submitted for review.');
          }}
          onDecideKyc={(id, status) => {
            const target = kycRequests.find((k) => k.id === id);
            setKycRequests((prev) =>
              prev.map((k) => (k.id === id ? { ...k, status } : k)),
            );
            void api
              .decideKyc(id, status)
              .then(({ businesses: updatedBusinesses }) => {
                if (updatedBusinesses) setBusinesses(updatedBusinesses);
              })
              .catch(() => {});
            if (target && status === 'verified') {
              setBusinesses((prev) =>
                prev.map((b) => (b.id === target.businessId ? { ...b, verified: true } : b)),
              );
              appendActivity(
                'KYC',
                `Approved KYC for ${target.businessName}`,
                'Verified & Trusted stamp granted',
              );
              notify(`Verified & Trusted stamp granted to ${target.businessName}.`);
            } else if (target) {
              appendActivity('KYC', `Rejected KYC for ${target.businessName}`);
              notify(`KYC rejected for ${target.businessName}.`);
            }
          }}
          onAddAd={(ad) => {
            setAds((prev) => [ad, ...prev]);
            void api.addAd(ad).catch(() => {});
            if (isFirebaseSignedIn) {
              void persistAdToCloud(ad).catch(() => {});
            }
            appendActivity('Ads', `Created ad campaign: ${ad.title}`);
            notify('Ad campaign published.');
          }}
          onToggleAd={(id) => {
            setAds((prev) => prev.map((a) => (a.id === id ? { ...a, active: !a.active } : a)));
            void api.toggleAd(id).catch(() => {});
          }}
          onAddNews={(article) => {
            setNews((prev) => [article, ...prev]);
            void api.addNews(article).catch(() => {});
            if (isFirebaseSignedIn) {
              void persistNewsToCloud(article).catch(() => {});
            }
            appendActivity('News', `Published news: ${article.headline}`, article.format);
            notify('News article published.');
          }}
          onAddManagedUser={(user) => {
            setManagedUsers((prev) => [user, ...prev]);
            void api.addManagedUser(user).catch(() => {});
            appendActivity('Team & Users', `Provisioned ${user.role} account for ${user.displayName}`, user.email);
            notify(`Added ${user.displayName} (${user.role}).`);
          }}
          onUpdateManagedUser={(id, patch) => {
            setManagedUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
            void api.updateManagedUser(id, patch).catch(() => {});
            notify('User account updated.');
          }}
          onDeleteManagedUser={(id) => {
            const target = managedUsers.find((u) => u.id === id);
            if (target?.role === 'super_owner') {
              notify('Super Owner account cannot be deleted.');
              return;
            }
            setManagedUsers((prev) => prev.filter((u) => u.id !== id));
            void api.deleteManagedUser(id).catch(() => {});
            appendActivity('Team & Users', `Removed account ${target?.displayName || id}`);
            notify('User account removed.');
          }}
          onGenerateLicenseKey={(key) => {
            setLicenseKeys((prev) => [key, ...prev]);
            void api.addLicenseKey(key).catch(() => {});
            appendActivity('License Keys', `Generated ${key.planTier} key ${key.keyCode}`);
            notify(`Generated key ${key.keyCode}`);
          }}
          onRevokeLicenseKey={(id) => {
            setLicenseKeys((prev) =>
              prev.map((k) => (k.id === id ? { ...k, status: 'revoked' } : k)),
            );
            void api.revokeLicenseKey(id).catch(() => {});
            appendActivity('License Keys', `Revoked license key ${id}`);
          }}
          onRedeemLicenseKey={handleRedeemKey}
          onCreateWhiteLabel={(tenant) => {
            setWhiteLabels((prev) => [tenant, ...prev]);
            setActiveWhiteLabelId(tenant.id);
            void api.createWhiteLabel(tenant).catch(() => {});
            if (isFirebaseSignedIn) {
              void persistWhiteLabelToCloud(tenant).catch(() => {});
            }
            appendActivity('White Label', `Created white-label brand ${tenant.brandName}`, tenant.domain);
            notify(`Created and activated white-label brand ${tenant.brandName}.`);
          }}
          onActivateWhiteLabel={(id) => {
            setActiveWhiteLabelId(id);
            void api.activateWhiteLabel(id).catch(() => {});
            const found = whiteLabels.find((w) => w.id === id);
            if (found) notify(`Switched live portal branding to ${found.brandName}.`);
          }}
          onUpdateWhiteLabel={(id, patch) => {
            setWhiteLabels((prev) =>
              prev.map((w) => (w.id === id ? { ...w, ...patch } : w)),
            );
            void api
              .updateWhiteLabel(id, patch)
              .then(({ tenant }) =>
                setWhiteLabels((prev) => prev.map((w) => (w.id === id ? tenant : w))),
              )
              .catch(() => {});
            appendActivity('Launch Center', 'Updated Play Store TWA & domain settings');
            notify('Play Store & domain configuration saved.');
          }}
          referrals={referrals}
          trafficLogs={trafficLogs}
          onCreateReferral={async (payload) => {
            try {
              const { referral } = await api.createReferral(payload);
              setReferrals((prev) => [referral, ...prev]);
              notify(`Created referral partner ${referral.partnerName} (${referral.code}).`);
              return { ok: true };
            } catch (err) {
              return {
                ok: false,
                error: err instanceof Error ? err.message : 'Could not create referral partner.',
              };
            }
          }}
          onToggleReferral={(id) => {
            setReferrals((prev) =>
              prev.map((r) => (r.id === id ? { ...r, active: !r.active } : r)),
            );
            void api.toggleReferral(id).catch(() => {});
          }}
          onDeleteReferral={(id) => {
            setReferrals((prev) => prev.filter((r) => r.id !== id));
            void api.deleteReferral(id).catch(() => {});
            notify('Referral partner removed.');
          }}
        />

        {showBusinessModal && (
          <BusinessFormModal
            initial={editingBusiness}
            ownerId={userProfile.uid}
            canSetTierAndVerify={ROLE_RANK[previewRole] >= ROLE_RANK.sub_admin}
            customDomainUnlocked={
              isFeatureUnlocked('custom_domain', previewRole, currentPlanTier, featureLocks).unlocked
            }
            videoUnlocked={
              isFeatureUnlocked('video_url', previewRole, currentPlanTier, featureLocks).unlocked
            }
            onClose={() => {
              setShowBusinessModal(false);
              setEditingBusiness(null);
            }}
            onSave={handleSaveBusiness}
          />
        )}

        {showAuthModal && (
          <AuthModal
            isAuthenticated={isAuthenticated}
            authProviderLabel={authProviderLabel}
            userProfile={userProfile}
            onClose={() => setShowAuthModal(false)}
            onGoogleSignIn={handleGoogleSignIn}
            onEmailLogin={handleEmailLogin}
            onEmailRegister={handleEmailRegister}
            onSignOut={handleGoogleSignOut}
            onOpenMyHub={(tab) => setMyHubTab(tab)}
            onOpenWorkspace={() => setSurface('admin')}
          />
        )}

        {myHubTab && (
          <MyBookingsAndBillingModal
            initialTab={myHubTab}
            userProfile={userProfile}
            bookings={serviceBookings}
            quotes={quoteRequests}
            orders={billingOrders}
            monetizationSettings={monetizationSettings}
            onClose={() => setMyHubTab(null)}
            onBookNewService={() => {
              setSurface('public');
              setBookingModalState({ mode: 'instant_book' });
            }}
            onRequestNewQuote={() => {
              setSurface('public');
              setBookingModalState({ mode: 'get_quotes' });
            }}
            onUpgradePlan={() => {
              setSurface('public');
              setPublicVertical('plans');
            }}
          />
        )}

        <OfflineIndicator />

        {toast && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  // -------------------------------------------------------
  // SURFACE 3: PUBLIC ONLINE DIRECTORY & VERTICAL PORTALS
  // -------------------------------------------------------
  const primaryNav: { id: PublicVertical; label: string }[] = [
    { id: 'directory', label: dict.navDirectory },
    { id: 'jobs', label: dict.navJobs },
    { id: 'real_estate', label: dict.navRealEstate },
    { id: 'pg_hostel', label: dict.navPgHostel },
    { id: 'news', label: dict.navNews },
  ];

  return (
    <div className="min-h-[100dvh] bg-slate-50 flex flex-col pb-[calc(3.75rem+env(safe-area-inset-bottom))] md:pb-0">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand mark & wordmark */}
          <button
            type="button"
            onClick={() => setPublicVertical('directory')}
            className="inline-flex items-center gap-2.5 font-display text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <BrandMark accentHex={activeWhiteLabel.accentHex} size={28} />
            <span>{activeWhiteLabel.brandName}</span>
          </button>

          {/* Zone 2: 5 crisp single-line nav links */}
          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            {primaryNav.map((item) => {
              const active = publicVertical === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPublicVertical(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'text-slate-950 border-slate-900 font-semibold'
                      : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <button
            type="button"
            onClick={() => setSurface('admin')}
            style={{ backgroundColor: activeWhiteLabel.accentHex }}
            className="px-4 py-2 text-xs font-semibold text-white rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            {dict.ctaAdminPanel}
          </button>
        </div>
      </header>

      {/* Secondary Portal Utility Bar (Plans, Help, Language, List Business) */}
      <div className="bg-slate-100/80 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
            <button
              type="button"
              onClick={() => setPublicVertical('plans')}
              className={`whitespace-nowrap shrink-0 ${
                publicVertical === 'plans'
                  ? 'font-semibold text-slate-950 underline'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {dict.navPlans}
            </button>
            <button
              type="button"
              onClick={() => setPublicVertical('help')}
              className={`whitespace-nowrap shrink-0 ${
                publicVertical === 'help'
                  ? 'font-semibold text-slate-950 underline'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {dict.navHelp}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingBusiness(null);
                setShowBusinessModal(true);
              }}
              className="text-blue-700 font-semibold hover:underline whitespace-nowrap shrink-0"
            >
              + {dict.ctaListBusiness}
            </button>
            <button
              type="button"
              onClick={() => setMyHubTab('bookings')}
              data-testid="open-my-hub-btn"
              className="text-slate-700 font-medium hover:text-slate-950 hover:underline whitespace-nowrap shrink-0"
            >
              My Bookings &amp; Billing ({serviceBookings.length})
            </button>
          </div>

          <div className="flex items-center gap-2.5 ml-auto shrink-0">
            <PWAInstallButton brandName={activeWhiteLabel.brandName} compact />
            <select
              aria-label="Select portal language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="px-2 py-1 text-xs bg-white border border-slate-300 rounded-md text-slate-800"
            >
              {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                <option key={code} value={code}>
                  {LANGUAGE_LABELS[code]}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              data-testid="open-auth-modal-btn"
              className="text-xs font-semibold text-slate-800 hover:text-blue-700 hover:underline whitespace-nowrap"
            >
              {isAuthenticated ? userProfile.displayName : 'Sign In / Join'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1">
        {publicVertical === 'directory' && (
          <PublicDirectoryView
            businesses={businesses}
            ads={ads}
            dict={dict}
            accentHex={activeWhiteLabel.accentHex}
            savedBusinessIds={savedBusinessIds}
            onToggleSaveBusiness={handleToggleSaveBusiness}
            onAddReview={handleAddReview}
            canReplyReviews={
              ROLE_RANK[previewRole] >= ROLE_RANK.sub_admin ||
              businesses.some((b) => b.ownerId === userProfile.uid)
            }
            onReplyReview={handleReplyReview}
            onEngageBusiness={handleEngageBusiness}
            onCopyShareLink={handleCopyShareLink}
            onSearchCommit={(keyword, city, count) =>
              logSearchWord(keyword, 'directory', city, count)
            }
            onOpenWebsite={handleOpenWebsite}
            onOpenChat={(biz) => setChatBusiness(biz)}
            onOpenAddBusiness={() => {
              setEditingBusiness(null);
              setShowBusinessModal(true);
            }}
            onAdClick={handleAdClick}
            onOpenInstantBooking={(packageId, business) =>
              setBookingModalState({
                mode: 'instant_book',
                packageId,
                business: business || null,
              })
            }
            onOpenFreeQuotes={(category, business) =>
              setBookingModalState({
                mode: 'get_quotes',
                category,
                business: business || null,
              })
            }
          />
        )}

        {publicVertical === 'jobs' && (
          <JobPortalView
            jobs={jobs}
            ownerId={userProfile.uid}
            canManage={ROLE_RANK[previewRole] >= ROLE_RANK.sub_admin}
            jobPostingUnlocked={
              isFeatureUnlocked('job_posting', previewRole, currentPlanTier, featureLocks).unlocked
            }
            onAddJob={(job) => {
              setJobs((prev) => [job, ...prev]);
              void api.addJob(job).catch(() => {});
              appendActivity('Job Portal', `Posted job: ${job.title}`, job.company);
              notify('Job vacancy published.');
              if (isFirebaseSignedIn) {
                void persistJobToCloud(job).catch(() => {});
              }
            }}
            onToggleJobStatus={(id) => {
              setJobs((prev) =>
                prev.map((j) =>
                  j.id === id ? { ...j, status: j.status === 'open' ? 'closed' : 'open' } : j,
                ),
              );
              void api.toggleJob(id).catch(() => {});
              notify('Job status updated.');
            }}
            onDeleteJob={(id) => {
              setJobs((prev) => prev.filter((j) => j.id !== id));
              void api.deleteJob(id).catch(() => {});
              notify('Job vacancy removed.');
            }}
            onApplyJob={({ job, candidateName, candidatePhone, experience, note }) => {
              const now = new Date().toISOString();
              const text = `Experience: ${experience || 'N/A'} — ${note}`;
              setInquiries((prev) => [
                {
                  id: `inq_job_${Date.now()}`,
                  type: 'job_application',
                  targetId: job.id,
                  targetName: `${job.title} (${job.company})`,
                  customerName: candidateName,
                  customerPhone: candidatePhone,
                  status: 'open',
                  updatedAt: now,
                  messages: [
                    {
                      id: `msg_${Date.now()}`,
                      sender: 'customer',
                      senderName: candidateName,
                      text,
                      createdAt: now,
                    },
                  ],
                },
                ...prev,
              ]);
              void api
                .upsertInquiry({
                  type: 'job_application',
                  targetId: job.id,
                  targetName: `${job.title} (${job.company})`,
                  customerName: candidateName,
                  customerPhone: candidatePhone,
                  text,
                })
                .catch(() => {});
              appendActivity('Job Portal', `Application from ${candidateName}`, job.title);
              notify(`Application sent to ${job.company}.`);
            }}
            onSearchCommit={(kw, count) => logSearchWord(kw, 'jobs', 'All', count)}
          />
        )}

        {publicVertical === 'real_estate' && (
          <PropertyPortalView
            vertical="real_estate"
            properties={properties}
            ownerId={userProfile.uid}
            canManage={ROLE_RANK[previewRole] >= ROLE_RANK.sub_admin}
            postingUnlocked={
              isFeatureUnlocked('real_estate_posting', previewRole, currentPlanTier, featureLocks)
                .unlocked
            }
            onAddProperty={(prop) => {
              setProperties((prev) => [prop, ...prev]);
              void api.addProperty(prop).catch(() => {});
              appendActivity('Real Estate', `Posted property: ${prop.title}`, prop.city);
              notify('Property listing published.');
              if (isFirebaseSignedIn) {
                void persistPropertyToCloud(prop).catch(() => {});
              }
            }}
            onToggleVerifyProperty={(id) => {
              setProperties((prev) =>
                prev.map((p) => (p.id === id ? { ...p, verified: !p.verified } : p)),
              );
              void api.toggleVerifyProperty(id).catch(() => {});
              notify('Property verification status updated.');
            }}
            onDeleteProperty={(id) => {
              setProperties((prev) => prev.filter((p) => p.id !== id));
              void api.deleteProperty(id).catch(() => {});
              notify('Property listing deleted.');
            }}
            onEnquireProperty={({ property, visitorName, visitorPhone, visitDate, note }) => {
              const now = new Date().toISOString();
              const text = `Requested visit on ${visitDate}: ${note}`;
              setInquiries((prev) => [
                {
                  id: `inq_prop_${Date.now()}`,
                  type: 'property_visit',
                  targetId: property.id,
                  targetName: `${property.title} (${property.city})`,
                  customerName: visitorName,
                  customerPhone: visitorPhone,
                  status: 'open',
                  updatedAt: now,
                  messages: [
                    {
                      id: `msg_${Date.now()}`,
                      sender: 'customer',
                      senderName: visitorName,
                      text,
                      createdAt: now,
                    },
                  ],
                },
                ...prev,
              ]);
              void api
                .upsertInquiry({
                  type: 'property_visit',
                  targetId: property.id,
                  targetName: `${property.title} (${property.city})`,
                  customerName: visitorName,
                  customerPhone: visitorPhone,
                  text,
                })
                .catch(() => {});
              appendActivity('Real Estate', `Visit request from ${visitorName}`, property.title);
              notify(`Site visit requested for ${property.title}.`);
            }}
            onSearchCommit={(kw, count) => logSearchWord(kw, 'real_estate', 'All', count)}
          />
        )}

        {publicVertical === 'pg_hostel' && (
          <PropertyPortalView
            vertical="pg_hostel"
            properties={properties}
            ownerId={userProfile.uid}
            canManage={ROLE_RANK[previewRole] >= ROLE_RANK.sub_admin}
            postingUnlocked={
              isFeatureUnlocked('real_estate_posting', previewRole, currentPlanTier, featureLocks)
                .unlocked
            }
            onAddProperty={(prop) => {
              setProperties((prev) => [prop, ...prev]);
              void api.addProperty(prop).catch(() => {});
              appendActivity('PG / Hostel', `Posted PG/Hostel: ${prop.title}`, prop.city);
              notify('PG / Hostel listing published.');
              if (isFirebaseSignedIn) {
                void persistPropertyToCloud(prop).catch(() => {});
              }
            }}
            onToggleVerifyProperty={(id) => {
              setProperties((prev) =>
                prev.map((p) => (p.id === id ? { ...p, verified: !p.verified } : p)),
              );
              void api.toggleVerifyProperty(id).catch(() => {});
              notify('PG / Hostel verification updated.');
            }}
            onDeleteProperty={(id) => {
              setProperties((prev) => prev.filter((p) => p.id !== id));
              void api.deleteProperty(id).catch(() => {});
              notify('PG / Hostel listing deleted.');
            }}
            onEnquireProperty={({ property, visitorName, visitorPhone, visitDate, note }) => {
              const now = new Date().toISOString();
              const text = `Requested PG visit on ${visitDate}: ${note}`;
              setInquiries((prev) => [
                {
                  id: `inq_pg_${Date.now()}`,
                  type: 'property_visit',
                  targetId: property.id,
                  targetName: `${property.title} (${property.city})`,
                  customerName: visitorName,
                  customerPhone: visitorPhone,
                  status: 'open',
                  updatedAt: now,
                  messages: [
                    {
                      id: `msg_${Date.now()}`,
                      sender: 'customer',
                      senderName: visitorName,
                      text,
                      createdAt: now,
                    },
                  ],
                },
                ...prev,
              ]);
              void api
                .upsertInquiry({
                  type: 'property_visit',
                  targetId: property.id,
                  targetName: `${property.title} (${property.city})`,
                  customerName: visitorName,
                  customerPhone: visitorPhone,
                  text,
                })
                .catch(() => {});
              appendActivity('PG / Hostel', `PG visit request from ${visitorName}`, property.title);
              notify(`PG visit requested for ${property.title}.`);
            }}
            onSearchCommit={(kw, count) => logSearchWord(kw, 'pg_hostel', 'All', count)}
          />
        )}

        {publicVertical === 'news' && (
          <NewsPortalView
            articles={news}
            canPublish={ROLE_RANK[previewRole] >= ROLE_RANK.sub_admin}
            authorId={userProfile.uid}
            authorName={userProfile.displayName}
            onAddNews={(article) => {
              setNews((prev) => [article, ...prev]);
              void api.addNews(article).catch(() => {});
              if (isFirebaseSignedIn) {
                void persistNewsToCloud(article).catch(() => {});
              }
              appendActivity('News', `Published: ${article.headline}`, article.format);
              notify('News story published.');
            }}
            onDeleteNews={(id) => {
              setNews((prev) => prev.filter((a) => a.id !== id));
              void api.deleteNews(id).catch(() => {});
              notify('News story removed.');
            }}
          />
        )}

        {publicVertical === 'plans' && (
          <PlansView
            currentPlan={currentPlanTier}
            whatsappBalance={userProfile.whatsappBalance}
            recentOrders={billingOrders}
            onStartCheckout={(selection) => setCheckoutSelection(selection)}
            onViewInvoice={(order) => setActiveInvoice(order)}
            onRedeemKey={handleRedeemKey}
          />
        )}

        {publicVertical === 'help' && (
          <HelpCenterView
            supportPhone={activeWhiteLabel.supportPhone}
            onSubmitTicket={(subject, message) => {
              const now = new Date().toISOString();
              setInquiries((prev) => [
                {
                  id: `inq_sup_${Date.now()}`,
                  type: 'support_ticket',
                  targetId: 'support_desk',
                  targetName: subject,
                  customerName: userProfile.displayName,
                  customerPhone: userProfile.phone || activeWhiteLabel.supportPhone,
                  status: 'open',
                  updatedAt: now,
                  messages: [
                    {
                      id: `msg_${Date.now()}`,
                      sender: 'customer',
                      senderName: userProfile.displayName,
                      text: message,
                      createdAt: now,
                    },
                  ],
                },
                ...prev,
              ]);
              void api
                .upsertInquiry({
                  type: 'support_ticket',
                  targetId: 'support_desk',
                  targetName: subject,
                  customerName: userProfile.displayName,
                  customerPhone: userProfile.phone || activeWhiteLabel.supportPhone,
                  text: message,
                })
                .catch(() => {});
              appendActivity('Help Desk', `Support ticket: ${subject}`, message.slice(0, 180));
              notify('Support ticket logged in Inquiries.');
            }}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <p className="inline-flex items-center gap-2 font-display font-bold text-slate-900">
              <BrandMark accentHex={activeWhiteLabel.accentHex} size={20} />
              <span>{activeWhiteLabel.brandName}</span>
            </p>
            <p className="mt-1">
              Web, Android ({activeWhiteLabel.androidPackageId}), & iOS ({activeWhiteLabel.iosBundleId}) ·{' '}
              {activeWhiteLabel.domain}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => setPublicVertical('directory')} className="hover:text-slate-900">
              Directory
            </button>
            <button type="button" onClick={() => setPublicVertical('plans')} className="hover:text-slate-900">
              Plans
            </button>
            <button type="button" onClick={() => setPublicVertical('help')} className="hover:text-slate-900">
              Help
            </button>
            <button type="button" onClick={() => setSurface('admin')} className="hover:text-slate-900 font-medium text-slate-800">
              Admin & Owner Panel
            </button>
            <PWAInstallButton brandName={activeWhiteLabel.brandName} compact />
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (Compact 56px + iOS safe-area inset) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 min-h-14 pb-[env(safe-area-inset-bottom)] bg-white/95 backdrop-blur border-t border-slate-200 grid grid-cols-5 text-[11px]"
      >
        {(
          [
            ['directory', 'Directory', <Search key="d" className="w-4 h-4" />],
            ['jobs', 'Jobs', <Briefcase key="j" className="w-4 h-4" />],
            ['real_estate', 'Property', <Building2 key="r" className="w-4 h-4" />],
            ['pg_hostel', 'PG', <Home key="p" className="w-4 h-4" />],
            ['news', 'News', <Newspaper key="n" className="w-4 h-4" />],
          ] as const
        ).map(([id, label, icon]) => {
          const active = publicVertical === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setPublicVertical(id)}
              className={`flex flex-col items-center justify-center gap-0.5 ${
                active ? 'text-blue-700 font-semibold' : 'text-slate-500'
              }`}
            >
              {icon}
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Add / Edit Business Modal */}
      {showBusinessModal && (
        <BusinessFormModal
          initial={editingBusiness}
          ownerId={userProfile.uid}
          canSetTierAndVerify={ROLE_RANK[previewRole] >= ROLE_RANK.sub_admin}
          customDomainUnlocked={
            isFeatureUnlocked('custom_domain', previewRole, currentPlanTier, featureLocks).unlocked
          }
          videoUnlocked={
            isFeatureUnlocked('video_url', previewRole, currentPlanTier, featureLocks).unlocked
          }
          onClose={() => {
            setShowBusinessModal(false);
            setEditingBusiness(null);
          }}
          onSave={handleSaveBusiness}
        />
      )}

      {/* In-App Business Chat Drawer Modal */}
      {chatBusiness && (
        <ChatDrawerModal
          business={chatBusiness}
          existingThread={activeChatThread}
          defaultSenderName={userProfile.displayName}
          defaultSenderPhone={userProfile.phone || ''}
          onClose={() => setChatBusiness(null)}
          onSendMessage={handleBusinessChatSend}
        />
      )}

      {/* Self-Serve SaaS Checkout Modal */}
      {checkoutSelection && (
        <CheckoutModal
          selection={checkoutSelection}
          settings={monetizationSettings}
          coupons={coupons}
          userProfile={userProfile}
          onClose={() => setCheckoutSelection(null)}
          onCompleted={(res) => {
            setBillingOrders((prev) => [res.order, ...prev]);
            if (res.userProfile) setUserProfile(res.userProfile);
            if (res.ads) setAds(res.ads);
            if (res.licenseKeys) setLicenseKeys(res.licenseKeys);
            if (res.coupons) setCoupons(res.coupons);
            setCheckoutSelection(null);
            setActiveInvoice(res.order);
            notify(
              res.order.status === 'paid'
                ? `Payment confirmed (${res.order.invoiceNumber})! Entitlements unlocked.`
                : `UPI order ${res.order.invoiceNumber} submitted for owner verification.`,
            );
          }}
        />
      )}

      {/* Printable GST Tax Invoice Modal */}
      {activeInvoice && (
        <InvoiceModal
          order={activeInvoice}
          settings={monetizationSettings}
          onClose={() => setActiveInvoice(null)}
        />
      )}

      {/* Modern Home Services Booking & Sulekha Free Quotes Modal */}
      {bookingModalState && (
        <ServiceBookingModal
          initialMode={bookingModalState.mode}
          initialPackageId={bookingModalState.packageId}
          initialBusiness={bookingModalState.business}
          initialCategory={bookingModalState.category}
          userProfile={userProfile}
          businesses={businesses}
          gstPercent={monetizationSettings.gstPercent}
          onClose={() => setBookingModalState(null)}
          onCreateBooking={handleCreateServiceBooking}
          onCreateQuote={handleCreateQuoteRequest}
          onOpenWebsite={handleOpenWebsite}
        />
      )}

      {/* Account Login / Registration / Overview Modal */}
      {showAuthModal && (
        <AuthModal
          isAuthenticated={isAuthenticated}
          authProviderLabel={authProviderLabel}
          userProfile={userProfile}
          onClose={() => setShowAuthModal(false)}
          onGoogleSignIn={handleGoogleSignIn}
          onEmailLogin={handleEmailLogin}
          onEmailRegister={handleEmailRegister}
          onSignOut={handleGoogleSignOut}
          onOpenMyHub={(tab) => setMyHubTab(tab)}
          onOpenWorkspace={() => setSurface('admin')}
        />
      )}

      {/* Customer Self-Service Bookings, Quotes & GST Billing Portal */}
      {myHubTab && (
        <MyBookingsAndBillingModal
          initialTab={myHubTab}
          userProfile={userProfile}
          bookings={serviceBookings}
          quotes={quoteRequests}
          orders={billingOrders}
          monetizationSettings={monetizationSettings}
          onClose={() => setMyHubTab(null)}
          onBookNewService={() => setBookingModalState({ mode: 'instant_book' })}
          onRequestNewQuote={() => setBookingModalState({ mode: 'get_quotes' })}
          onUpgradePlan={() => setPublicVertical('plans')}
        />
      )}

      <OfflineIndicator />

      {toast && (
        <div
          role="status"
          className="fixed bottom-16 md:bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg flex items-center gap-2"
        >
          <LayoutDashboard className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DirectoryPlatform />
    </ErrorBoundary>
  );
}
