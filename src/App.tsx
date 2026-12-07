import { useEffect, useMemo, useState } from 'react';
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
  BusinessListing,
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
  PublicVertical,
  SearchKeywordLog,
  ServiceReminder,
  UserProfile,
  UserRole,
  WhiteLabelTenant,
} from './types/directory';
import {
  INITIAL_ACTIVITY_LOGS,
  INITIAL_ADS,
  INITIAL_API_SETTINGS,
  INITIAL_BUSINESSES,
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
} from './data/seedData';
import {
  calculateBulkReminderDispatch,
  formatIsoDate,
  isFeatureUnlocked,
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
  ensureUserProfile,
  fetchPublicBusinesses,
  persistActivityLogToCloud,
  persistBusinessToCloud,
  persistJobToCloud,
  persistPropertyToCloud,
  persistReminderToCloud,
  persistSearchLogToCloud,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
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

const DEFAULT_GUEST_PROFILE: UserProfile = {
  uid: 'demo_owner_1',
  displayName: 'Nikhil (Super Owner Preview)',
  email: 'nikhilnagpure203@gmail.com',
  phone: '+91 98234 55110',
  role: 'super_owner',
  planTier: 'super_premium',
  whatsappBalance: 2450,
  kycStatus: 'verified',
  language: 'en',
};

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

  // Auth & Role
  const [isFirebaseSignedIn, setIsFirebaseSignedIn] = useState(false);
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

  // Modals & Toast
  const [editingBusiness, setEditingBusiness] = useState<BusinessListing | null>(null);
  const [showBusinessModal, setShowBusinessModal] = useState(false);
  const [chatBusiness, setChatBusiness] = useState<BusinessListing | null>(null);
  const [toast, setToast] = useState<string>('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3500);
  };

  // Persist all stores to localStorage so every workflow survives page reloads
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
  ]);

  // Sync Firebase Auth & public businesses on mount
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setIsFirebaseSignedIn(true);
        try {
          const profile = await ensureUserProfile(firebaseUser);
          setUserProfile(profile);
          setPreviewRole(profile.role);
          if (profile.language) setLanguage(profile.language);
        } catch (err) {
          console.error('Could not hydrate user profile:', err);
        }
      } else {
        setIsFirebaseSignedIn(false);
      }
    });

    fetchPublicBusinesses()
      .then((cloudBusinesses) => {
        if (cloudBusinesses.length > 0) {
          setBusinesses((prev) => {
            const existingIds = new Set(cloudBusinesses.map((b) => b.id));
            return [...cloudBusinesses, ...prev.filter((b) => !existingIds.has(b.id))];
          });
        }
      })
      .catch(() => {
        // Seed dataset stays active if cloud collection is empty or offline
      });

    return unsubscribe;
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
    if (isFirebaseSignedIn) {
      void persistBusinessToCloud(listing).catch(() => {});
    }
  };

  const handleRedeemKey = (code: string): { ok: boolean; message: string } => {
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
      found.planTier === 'White-Label'
        ? 'super_premium'
        : TIER_TO_PLAN_KEY[found.planTier];
    setUserProfile((prev) => ({
      ...prev,
      planTier: nextPlanKey,
      whatsappBalance: prev.whatsappBalance + found.whatsappCredits,
      activeLicenseKey: found.keyCode,
    }));
    appendActivity(
      'License Keys',
      `Redeemed key ${found.keyCode}`,
      `Upgraded to ${found.planTier} (+${found.whatsappCredits} WhatsApp credits)`,
    );
    notify(`Activated ${found.planTier} plan and added ${found.whatsappCredits} WhatsApp credits.`);
    return {
      ok: true,
      message: `Success! Activated ${found.planTier} plan with +${found.whatsappCredits} WhatsApp credits.`,
    };
  };

  const handleOpenWebsite = (biz: BusinessListing) => {
    setActiveMicrositeId(biz.id);
    setSurface('microsite');
    window.scrollTo(0, 0);
  };

  const handleAdClick = (ad: AdCampaign) => {
    setAds((prev) => prev.map((a) => (a.id === ad.id ? { ...a, clicks: a.clicks + 1 } : a)));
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

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogle();
      notify('Signed in with Google and synced to Firestore.');
    } catch {
      notify('Google sign-in popup was closed or blocked.');
    }
  };

  const handleGoogleSignOut = async () => {
    await signOutUser();
    setUserProfile(DEFAULT_GUEST_PROFILE);
    setPreviewRole('super_owner');
    notify('Signed out to local preview mode.');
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

    appendActivity(
      'Business Chat',
      `Message sent to ${payload.business.businessName}`,
      `From ${payload.senderName} (${payload.senderPhone})`,
    );
    notify(`Message sent to ${payload.business.businessName}.`);
  };

  const handleResetDemoData = () => {
    clearAllPersistedState();
    setUserProfile(DEFAULT_GUEST_PROFILE);
    setPreviewRole('super_owner');
    setLanguage('en');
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
          isFirebaseSignedIn={isFirebaseSignedIn}
          onGoogleSignIn={handleGoogleSignIn}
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
          onOpenAddBusiness={() => {
            setEditingBusiness(null);
            setShowBusinessModal(true);
          }}
          onOpenEditBusiness={(biz) => {
            setEditingBusiness(biz);
            setShowBusinessModal(true);
          }}
          onOpenWebsite={handleOpenWebsite}
          onUpdateBusiness={(updated) => {
            setBusinesses((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
            appendActivity('Directory', `Updated ${updated.businessName}`, updated.customDomain || updated.tier);
            if (isFirebaseSignedIn) {
              void persistBusinessToCloud(updated).catch(() => {});
            }
          }}
          onDeleteBusiness={(id) => {
            const target = businesses.find((b) => b.id === id);
            setBusinesses((prev) => prev.filter((b) => b.id !== id));
            appendActivity('Directory', `Removed business ${target?.businessName || id}`);
            notify('Business listing deleted.');
          }}
          onBulkImportBusinesses={(rows) => {
            setBusinesses((prev) => [...rows, ...prev]);
            appendActivity('Excel Import', `Imported ${rows.length} directory listings`);
            notify(`Imported ${rows.length} businesses from Excel.`);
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
            appendActivity('Inquiries', `Marked thread ${threadId} as resolved`);
            notify('Inquiry marked resolved.');
          }}
          onAddReminder={(rem) => {
            setReminders((prev) => [rem, ...prev]);
            appendActivity('Reminders', `Scheduled reminder for ${rem.customerName}`, rem.nextDueDate);
            notify('Service reminder scheduled.');
            if (isFirebaseSignedIn) {
              void persistReminderToCloud(rem).catch(() => {});
            }
          }}
          onSendReminderNow={(rem) => {
            if (userProfile.whatsappBalance <= 0) {
              notify('Insufficient WhatsApp message balance.');
              return;
            }
            setUserProfile((prev) => ({
              ...prev,
              whatsappBalance: Math.max(0, prev.whatsappBalance - 1),
            }));
            setReminders((prev) =>
              prev.map((r) => (r.id === rem.id ? { ...r, status: 'sent' } : r)),
            );
            appendActivity(
              'WhatsApp API',
              `Dispatched reminder to ${rem.customerName} (${rem.customerPhone})`,
              `Channel: ${rem.channel} · 1 credit deducted`,
            );
            notify(`Reminder dispatched to ${rem.customerName}. Balance decremented by 1.`);
          }}
          onSendAllDueReminders={() => {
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
            setUserProfile((prev) => ({
              ...prev,
              whatsappBalance: plan.remainingBalance,
            }));
            appendActivity(
              'WhatsApp API',
              `Bulk dispatched ${plan.dispatchable} service reminders`,
              `${plan.dispatchable} credits deducted · Remaining: ${plan.remainingBalance}`,
            );
            notify(
              `Dispatched ${plan.dispatchable} reminders (-${plan.dispatchable} WhatsApp credits).`,
            );
            return { dispatched: plan.dispatchable, shortfall: plan.shortfall };
          }}
          onCompleteReminder={(id) => {
            setReminders((prev) =>
              prev.map((r) => (r.id === id ? { ...r, status: 'completed' } : r)),
            );
            notify('Reminder marked completed.');
          }}
          onDeleteReminder={(id) => {
            setReminders((prev) => prev.filter((r) => r.id !== id));
            notify('Reminder deleted.');
          }}
          onTopUpWhatsappBalance={(amount) => {
            setUserProfile((prev) => ({
              ...prev,
              whatsappBalance: prev.whatsappBalance + amount,
            }));
            appendActivity('WhatsApp Balance', `Added ${amount} message credits`);
            notify(`Added ${amount} WhatsApp credits.`);
          }}
          onSaveApiSettings={(next) => {
            setApiSettings(next);
            appendActivity('API Config', 'Updated WhatsApp & SMS gateway settings', next.smsSenderId);
            notify('WhatsApp & SMS API configuration saved.');
          }}
          onUpdateFeatureLock={(key, patch) => {
            setFeatureLocks((prev) => ({
              ...prev,
              [key]: { ...prev[key], ...patch },
            }));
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
            appendActivity('KYC', `Submitted ${req.documentType} for ${req.businessName}`);
            notify('KYC request submitted for review.');
          }}
          onDecideKyc={(id, status) => {
            const target = kycRequests.find((k) => k.id === id);
            setKycRequests((prev) =>
              prev.map((k) => (k.id === id ? { ...k, status } : k)),
            );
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
            appendActivity('Ads', `Created ad campaign: ${ad.title}`);
            notify('Ad campaign published.');
          }}
          onToggleAd={(id) => {
            setAds((prev) => prev.map((a) => (a.id === id ? { ...a, active: !a.active } : a)));
          }}
          onAddNews={(article) => {
            setNews((prev) => [article, ...prev]);
            appendActivity('News', `Published news: ${article.headline}`, article.format);
            notify('News article published.');
          }}
          onAddManagedUser={(user) => {
            setManagedUsers((prev) => [user, ...prev]);
            appendActivity('Team & Users', `Provisioned ${user.role} account for ${user.displayName}`, user.email);
            notify(`Added ${user.displayName} (${user.role}).`);
          }}
          onUpdateManagedUser={(id, patch) => {
            setManagedUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
            notify('User account updated.');
          }}
          onGenerateLicenseKey={(key) => {
            setLicenseKeys((prev) => [key, ...prev]);
            appendActivity('License Keys', `Generated ${key.planTier} key ${key.keyCode}`);
            notify(`Generated key ${key.keyCode}`);
          }}
          onRevokeLicenseKey={(id) => {
            setLicenseKeys((prev) =>
              prev.map((k) => (k.id === id ? { ...k, status: 'revoked' } : k)),
            );
            appendActivity('License Keys', `Revoked license key ${id}`);
          }}
          onRedeemLicenseKey={handleRedeemKey}
          onCreateWhiteLabel={(tenant) => {
            setWhiteLabels((prev) => [tenant, ...prev]);
            setActiveWhiteLabelId(tenant.id);
            appendActivity('White Label', `Created white-label brand ${tenant.brandName}`, tenant.domain);
            notify(`Created and activated white-label brand ${tenant.brandName}.`);
          }}
          onActivateWhiteLabel={(id) => {
            setActiveWhiteLabelId(id);
            const found = whiteLabels.find((w) => w.id === id);
            if (found) notify(`Switched live portal branding to ${found.brandName}.`);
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
    <div className="min-h-screen bg-slate-50 flex flex-col pb-16 md:pb-0">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setPublicVertical('directory')}
            className="font-display text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            {activeWhiteLabel.brandName}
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-4 overflow-x-auto">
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
          </div>

          <div className="flex items-center gap-3 shrink-0">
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
            {!isFirebaseSignedIn && (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="hidden sm:inline text-xs font-medium text-slate-700 hover:text-slate-950 hover:underline whitespace-nowrap"
              >
                Sign In
              </button>
            )}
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
              notify('Job status updated.');
            }}
            onDeleteJob={(id) => {
              setJobs((prev) => prev.filter((j) => j.id !== id));
              notify('Job vacancy removed.');
            }}
            onApplyJob={({ job, candidateName, candidatePhone, experience, note }) => {
              const now = new Date().toISOString();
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
                      text: `Experience: ${experience || 'N/A'} — ${note}`,
                      createdAt: now,
                    },
                  ],
                },
                ...prev,
              ]);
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
              notify('Property verification status updated.');
            }}
            onDeleteProperty={(id) => {
              setProperties((prev) => prev.filter((p) => p.id !== id));
              notify('Property listing deleted.');
            }}
            onEnquireProperty={({ property, visitorName, visitorPhone, visitDate, note }) => {
              const now = new Date().toISOString();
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
                      text: `Requested visit on ${visitDate}: ${note}`,
                      createdAt: now,
                    },
                  ],
                },
                ...prev,
              ]);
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
              notify('PG / Hostel verification updated.');
            }}
            onDeleteProperty={(id) => {
              setProperties((prev) => prev.filter((p) => p.id !== id));
              notify('PG / Hostel listing deleted.');
            }}
            onEnquireProperty={({ property, visitorName, visitorPhone, visitDate, note }) => {
              const now = new Date().toISOString();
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
                      text: `Requested PG visit on ${visitDate}: ${note}`,
                      createdAt: now,
                    },
                  ],
                },
                ...prev,
              ]);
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
              appendActivity('News', `Published: ${article.headline}`, article.format);
              notify('News story published.');
            }}
            onDeleteNews={(id) => {
              setNews((prev) => prev.filter((a) => a.id !== id));
              notify('News story removed.');
            }}
          />
        )}

        {publicVertical === 'plans' && (
          <PlansView
            currentPlan={currentPlanTier}
            onSelectPlan={(tier) => {
              setUserProfile((prev) => ({ ...prev, planTier: TIER_TO_PLAN_KEY[tier] }));
              appendActivity('Plans', `Switched active plan to ${tier}`);
              notify(`Plan updated to ${tier}.`);
            }}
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
            <p className="font-display font-bold text-slate-900">{activeWhiteLabel.brandName}</p>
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
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (Compact 56px height, strictly <= 15% mobile sticky cap) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white border-t border-slate-200 grid grid-cols-5 text-[11px]"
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
