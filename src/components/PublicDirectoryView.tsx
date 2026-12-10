import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  Bookmark,
  Building2,
  Calendar,
  Car,
  Clock,
  Contact,
  Cpu,
  Eye,
  ExternalLink,
  Globe,
  GraduationCap,
  Home,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Play,
  Plus,
  QrCode,
  Scale,
  Search,
  Share2,
  Sparkles,
  Star,
  Stethoscope,
  Sun,
  Tag,
  UtensilsCrossed,
  Video,
  Wrench,
  X,
} from 'lucide-react';
import type {
  AdCampaign,
  BusinessListing,
  DirectorySortOption,
  PlanTier,
} from '../types/directory';
import type { Dictionary } from '../utils/i18n';
import {
  buildWhatsAppUrl,
  CATEGORY_TREE,
  computeBusinessRating,
  computeExperienceYears,
  extractYouTubeId,
  filterBusinesses,
  isBusinessOpenNow,
} from '../utils/domain';
import { downloadBusinessVCard } from '../utils/vcard';
import { GENERATED_IMAGES } from '../data/seedData';
import { SafeImage } from './SafeImage';
import { QrCardModal } from './QrCardModal';
import { CompareBusinessesModal } from './CompareBusinessesModal';
import { HOME_SERVICE_PACKAGES } from '../utils/services';
import { formatInr } from '../utils/billing';

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  'Solar & Industrial': <Sun className="w-4 h-4" />,
  'Healthcare & Clinics': <Stethoscope className="w-4 h-4" />,
  'Home & Local Services': <Home className="w-4 h-4" />,
  'Retail & Electronics': <Cpu className="w-4 h-4" />,
  'Real Estate & Builders': <Building2 className="w-4 h-4" />,
  'Education & Coaching': <GraduationCap className="w-4 h-4" />,
  'Automotive & Transport': <Car className="w-4 h-4" />,
  'Hospitality & Events': <UtensilsCrossed className="w-4 h-4" />,
};

const QUICK_SEARCH_TERMS = [
  'Solar EPC',
  'Dental Clinic',
  'EV Charging',
  'Modular Kitchen',
  'Coaching',
  'RERA Realty',
];

interface PublicDirectoryViewProps {
  businesses: BusinessListing[];
  ads: AdCampaign[];
  dict: Dictionary;
  accentHex: string;
  savedBusinessIds: string[];
  onToggleSaveBusiness: (businessId: string) => void;
  onAddReview: (
    businessId: string,
    payload: { authorName: string; rating: number; comment: string },
  ) => Promise<void>;
  canReplyReviews?: boolean;
  onReplyReview?: (businessId: string, reviewId: string, replyText: string) => Promise<void>;
  onEngageBusiness?: (businessId: string, metric: 'view' | 'call' | 'whatsapp') => void;
  onCopyShareLink: (business: BusinessListing) => void;
  onSearchCommit: (keyword: string, city: string, resultCount: number) => void;
  onOpenWebsite: (business: BusinessListing) => void;
  onOpenChat: (business: BusinessListing) => void;
  onOpenAddBusiness: () => void;
  onAdClick: (ad: AdCampaign) => void;
  onOpenInstantBooking?: (packageId?: string, business?: BusinessListing) => void;
  onOpenFreeQuotes?: (category?: string, business?: BusinessListing) => void;
}

export function PublicDirectoryView({
  businesses,
  ads,
  dict,
  accentHex,
  savedBusinessIds,
  onToggleSaveBusiness,
  onAddReview,
  canReplyReviews,
  onReplyReview,
  onEngageBusiness,
  onCopyShareLink,
  onSearchCommit,
  onOpenWebsite,
  onOpenChat,
  onOpenAddBusiness,
  onAdClick,
  onOpenInstantBooking,
  onOpenFreeQuotes,
}: PublicDirectoryViewProps) {
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All');
  const [selectedTier, setSelectedTier] = useState<PlanTier | 'All'>('All');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<DirectorySortOption>('featured');
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const [qrBusiness, setQrBusiness] = useState<BusinessListing | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [activeGalleryPhoto, setActiveGalleryPhoto] = useState<string>('');
  const [playingDetailVideo, setPlayingDetailVideo] = useState(false);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [savingReply, setSavingReply] = useState(false);

  const selectedBusiness = useMemo(
    () => businesses.find((b) => b.id === selectedBusinessId) || null,
    [businesses, selectedBusinessId],
  );

  const compareBusinesses = useMemo(
    () => businesses.filter((b) => compareIds.includes(b.id)),
    [businesses, compareIds],
  );

  const toggleCompareBusiness = (businessId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(businessId)) return prev.filter((id) => id !== businessId);
      if (prev.length >= 3) return [...prev.slice(1), businessId];
      return [...prev, businessId];
    });
  };

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (!isTyping && e.key === '/' && !selectedBusinessId && !qrBusiness) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [selectedBusinessId, qrBusiness]);

  useEffect(() => {
    if (!selectedBusinessId || qrBusiness) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedBusinessId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedBusinessId, qrBusiness]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const biz of businesses) {
      counts[biz.category] = (counts[biz.category] || 0) + 1;
    }
    return counts;
  }, [businesses]);

  const cities = useMemo(() => {
    const unique = Array.from(new Set(businesses.map((b) => b.city))).sort();
    return ['All', ...unique];
  }, [businesses]);

  const categories = ['All', ...Object.keys(CATEGORY_TREE)];

  const filtered = useMemo(
    () =>
      filterBusinesses(businesses, {
        query: activeQuery,
        category: selectedCategory,
        city: selectedCity,
        tier: selectedTier,
        verifiedOnly,
        openNowOnly,
        savedOnly,
        savedIds: savedBusinessIds,
        sortBy,
      }),
    [
      businesses,
      activeQuery,
      selectedCategory,
      selectedCity,
      selectedTier,
      verifiedOnly,
      openNowOnly,
      savedOnly,
      savedBusinessIds,
      sortBy,
    ],
  );

  const topBannerAd = ads.find((a) => a.active && a.placement === 'top_banner');
  const spotlightAd = ads.find((a) => a.active && a.placement === 'directory_spotlight');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    setActiveQuery(trimmed);
    const nextResults = filterBusinesses(businesses, {
      query: trimmed,
      category: selectedCategory,
      city: selectedCity,
      tier: selectedTier,
      verifiedOnly,
      savedOnly,
      savedIds: savedBusinessIds,
      sortBy,
    });
    if (trimmed.length > 0) {
      onSearchCommit(trimmed, selectedCity, nextResults.length);
    }
  };

  return (
    <div className="space-y-10 pb-16">
      {/* Split Architectural Hero */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-slate-900 leading-[1.12]">
              {dict.heroTitle}
            </h1>
            <p className="mt-4 text-base text-slate-600 max-w-2xl leading-relaxed">
              {dict.heroSubtitle}
            </p>

            {/* Directory Search Form (Logs Keywords with Date for Admin) */}
            <form
              onSubmit={handleSearchSubmit}
              className="mt-6 flex flex-col sm:flex-row gap-2.5 bg-slate-50 p-2 rounded-xl border border-slate-200"
            >
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  aria-label="Search online directory"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setActiveQuery(e.target.value);
                  }}
                  placeholder={dict.searchPlaceholder}
                  className="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
                <kbd
                  aria-hidden="true"
                  className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-slate-50 border border-slate-200 rounded absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                >
                  /
                </kbd>
              </div>

              <select
                aria-label="Filter by city"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? dict.allCities : c}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                style={{ backgroundColor: accentHex }}
                className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                {dict.searchButton}
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
              <span className="tabular-nums">
                <strong className="text-slate-900">{businesses.length}</strong> Listed Businesses
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                <strong className="text-slate-900">
                  {businesses.filter((b) => b.verified).length}
                </strong>{' '}
                KYC Verified
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                <strong className="text-slate-900">
                  {businesses.filter((b) => b.websiteEnabled).length}
                </strong>{' '}
                Live One-Page Websites
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onOpenAddBusiness}
                className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                {dict.ctaListBusiness}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span>Popular:</span>
              {QUICK_SEARCH_TERMS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setSearchInput(term);
                    setActiveQuery(term);
                    const nextResults = filterBusinesses(businesses, {
                      query: term,
                      category: selectedCategory,
                      city: selectedCity,
                      tier: selectedTier,
                      verifiedOnly,
                      savedOnly,
                      savedIds: savedBusinessIds,
                      sortBy,
                    });
                    onSearchCommit(term, selectedCity, nextResults.length);
                  }}
                  className="text-slate-700 hover:text-blue-700 hover:underline font-medium transition-colors"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-200 min-h-[240px]">
            <SafeImage
              src={GENERATED_IMAGES.ogBanner}
              alt="Thriving Indian commercial business plaza at golden hour"
              className="w-full h-full object-cover"
              fallbackTitle="Verified Local Business Directory"
            />
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Modern Home Services (Urban Company Rate Cards) + Sulekha Free Quotes */}
        {(onOpenInstantBooking || onOpenFreeQuotes) && (
          <section
            aria-label="Instant Home Services and Free Quotes"
            data-testid="home-services-strip"
            className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-100">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-blue-700" />
                  Instant Home Services &amp; Free Expert Quotes
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Book fixed-price home services with verified KYC technicians and warranty, or get
                  3 free competitive quotes in under 15 minutes.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {onOpenFreeQuotes && (
                  <button
                    type="button"
                    onClick={() => onOpenFreeQuotes(selectedCategory !== 'All' ? selectedCategory : undefined)}
                    data-testid="hero-get-quotes-btn"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Get Free Quotes (3+ Pros)
                  </button>
                )}
                {onOpenInstantBooking && (
                  <button
                    type="button"
                    onClick={() => onOpenInstantBooking()}
                    data-testid="hero-instant-book-btn"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    Book Service Slot
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {HOME_SERVICE_PACKAGES.map((pkg) => (
                <div
                  key={pkg.id}
                  className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-slate-300 transition-colors bg-slate-50/40"
                >
                  <div className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-blue-700">{pkg.subCategory}</p>
                      <span className="font-mono text-sm font-bold text-emerald-700 tabular-nums shrink-0">
                        {pkg.basePriceInr === 0 ? 'FREE Visit' : formatInr(pkg.basePriceInr)}
                      </span>
                    </div>
                    <h3 className="font-display text-sm font-bold text-slate-900">{pkg.title}</h3>
                    <p className="text-xs text-slate-600 line-clamp-2">{pkg.summary}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 text-[11px] text-slate-500">
                    <span className="tabular-nums">
                      {pkg.durationLabel} · {pkg.warrantyLabel}
                    </span>
                    {onOpenInstantBooking && (
                      <button
                        type="button"
                        onClick={() => onOpenInstantBooking(pkg.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
                      >
                        Book Now
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Visual Category Explorer Showcase */}
        <section aria-label="Browse categories" className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Browse by Industry Category
            </h2>
            {selectedCategory !== 'All' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                Show all categories
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-3">
            {Object.keys(CATEGORY_TREE).map((cat) => {
              const active = selectedCategory === cat;
              const count = categoryCounts[cat] || 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(active ? 'All' : cat)}
                  className={`text-left p-3.5 rounded-xl border transition-all duration-200 flex items-center gap-3 ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                      : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300 hover:shadow-sm'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      active ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {CATEGORY_ICONS[cat] || <Building2 className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{cat}</p>
                    <p
                      className={`text-[11px] tabular-nums mt-0.5 ${
                        active ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {count} {count === 1 ? 'listing' : 'listings'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
        {/* Sponsored Top Banner Ad */}
        {topBannerAd && (
          <div className="bg-slate-900 text-white rounded-xl px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs text-slate-400">Sponsored Placement · {topBannerAd.category || 'Featured'}</p>
              <h2 className="text-base sm:text-lg font-semibold text-white">{topBannerAd.title}</h2>
              <p className="text-xs sm:text-sm text-slate-300">{topBannerAd.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onAdClick(topBannerAd)}
              className="px-4 py-2.5 text-xs font-semibold bg-white text-slate-900 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              {topBannerAd.ctaLabel}
            </button>
          </div>
        )}

        {/* Filter Controls */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-1.5 overflow-x-auto sm:overflow-visible sm:flex-wrap pb-1 sm:pb-0">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {cat === 'All' ? dict.allCategories : cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <select
              aria-label="Sort businesses"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as DirectorySortOption)}
              className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
            >
              <option value="featured">Sort: Featured</option>
              <option value="rating">Sort: Highest Rated</option>
              <option value="experience">Sort: Most Experienced</option>
              <option value="newest">Sort: Newest Listed</option>
              <option value="name">Sort: Name (A–Z)</option>
            </select>

            <select
              aria-label="Filter by membership tier"
              value={selectedTier}
              onChange={(e) => setSelectedTier(e.target.value as PlanTier | 'All')}
              className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
            >
              <option value="All">All Tiers</option>
              <option value="Super Premium">Super Premium</option>
              <option value="Premium">Premium</option>
              <option value="Royal">Royal</option>
              <option value="Standard">Standard</option>
            </select>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-700"
              />
              Verified Only
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={openNowOnly}
                onChange={(e) => setOpenNowOnly(e.target.checked)}
                className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
              />
              Open Now
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={savedOnly}
                onChange={(e) => setSavedOnly(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-700"
              />
              Saved Only ({savedBusinessIds.length})
            </label>
          </div>
        </div>

        {/* Listings Grid */}
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
            <p className="text-base font-semibold text-slate-900">
              No businesses matched "{activeQuery || (savedOnly ? 'Saved Listings' : selectedCategory)}"
            </p>
            <p className="text-sm text-slate-500">
              Try clearing your filters or add your business to this category right now.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setActiveQuery('');
                  setSelectedCategory('All');
                  setSelectedCity('All');
                  setSelectedTier('All');
                  setVerifiedOnly(false);
                  setOpenNowOnly(false);
                  setSavedOnly(false);
                  setSortBy('featured');
                }}
                className="px-4 py-2 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={onOpenAddBusiness}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
              >
                {dict.ctaListBusiness}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6" data-testid="directory-grid">
            {filtered.map((biz) => {
              const expYears = computeExperienceYears(biz.experienceStartYear);
              const openNow = isBusinessOpenNow(biz.openTime, biz.closeTime);
              const ratingSummary = computeBusinessRating(biz);
              const isSaved = savedBusinessIds.includes(biz.id);
              return (
                <article
                  key={biz.id}
                  className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 hover:shadow-md transition-all duration-200"
                >
                  <div className="aspect-[16/9] relative bg-slate-100 overflow-hidden">
                    <SafeImage
                      src={biz.bigPhotoUrl}
                      alt={biz.businessName}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      fallbackTitle={biz.businessName}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
                    <button
                      type="button"
                      onClick={() => onToggleSaveBusiness(biz.id)}
                      aria-label={
                        isSaved
                          ? `Remove ${biz.businessName} from saved`
                          : `Save ${biz.businessName}`
                      }
                      aria-pressed={isSaved}
                      className={`absolute top-3 right-3 p-2 rounded-lg backdrop-blur-sm transition-colors ${
                        isSaved
                          ? 'bg-slate-900/90 text-amber-300'
                          : 'bg-slate-950/55 text-white hover:bg-slate-900/80'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-amber-300' : ''}`} />
                    </button>
                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
                      <div>
                        <p className="text-xs text-slate-200">
                          {biz.category} · {biz.subCategory} · {biz.businessType}
                        </p>
                        <h3 className="font-display text-lg font-bold leading-snug">
                          {biz.businessName}
                        </h3>
                      </div>
                      <span className="text-xs font-semibold text-amber-300 whitespace-nowrap shrink-0">
                        {biz.tier}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      {/* Clean unboxed metadata row */}
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
                        {biz.verified ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                            <BadgeCheck className="w-3.5 h-3.5" />
                            {dict.verifiedStamp}
                          </span>
                        ) : (
                          <span className="text-slate-500">KYC Pending</span>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-800 tabular-nums">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          {ratingSummary.count > 0
                            ? `${ratingSummary.average.toFixed(1)} (${ratingSummary.count})`
                            : 'New'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {expYears}+ yrs (Est. {biz.experienceStartYear})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={openNow ? 'text-emerald-700 font-medium' : 'text-amber-700'}>
                          {openNow ? 'Open' : 'Closed'} ({biz.openTime}–{biz.closeTime})
                        </span>
                      </div>

                      <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                        {biz.details}
                      </p>

                      <div className="space-y-1 text-xs text-slate-600">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                          <span>
                            {biz.address}
                            {biz.village ? `, ${biz.village}` : ''}, {biz.city}, {biz.state}
                          </span>
                        </div>
                        <p className="text-slate-500">
                          Owner: <strong className="font-medium text-slate-800">{biz.ownerName}</strong>
                          {biz.customDomain && (
                            <>
                              {' '}
                              · Domain:{' '}
                              <span className="font-mono text-slate-700">{biz.customDomain}</span>
                            </>
                          )}
                        </p>
                      </div>

                      <p className="text-xs text-slate-500 truncate">
                        Services: <span className="text-slate-700">{biz.services.join(' / ')}</span>
                      </p>

                      {biz.specialOffer && (
                        <p className="text-xs text-emerald-800 font-medium flex items-center gap-1.5 pt-0.5 truncate">
                          <Tag className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span className="truncate">{biz.specialOffer}</span>
                        </p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                      <a
                        href={`tel:${biz.mobile}`}
                        onClick={() => onEngageBusiness?.(biz.id, 'call')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {dict.callNow}
                      </a>
                      <button
                        type="button"
                        onClick={() => onOpenChat(biz)}
                        aria-label={`Chat with ${biz.businessName}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        {dict.chatNow}
                      </button>
                      <a
                        href={buildWhatsAppUrl(
                          biz.whatsappNo,
                          `Hello ${biz.businessName}, found your listing on BazaarGrid.`,
                        )}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => onEngageBusiness?.(biz.id, 'whatsapp')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        {dict.whatsappChat}
                      </a>
                      {biz.websiteEnabled && (
                        <button
                          type="button"
                          onClick={() => {
                            onEngageBusiness?.(biz.id, 'view');
                            onOpenWebsite(biz);
                          }}
                          style={{ color: accentHex }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap"
                        >
                          <Globe className="w-3.5 h-3.5" />
                          {dict.viewWebsite}
                        </button>
                      )}
                      {onOpenInstantBooking && (
                        <button
                          type="button"
                          onClick={() => onOpenInstantBooking(undefined, biz)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          Book Service
                        </button>
                      )}
                      <div className="ml-auto flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => toggleCompareBusiness(biz.id)}
                          aria-pressed={compareIds.includes(biz.id)}
                          className={`inline-flex items-center gap-1 text-xs font-medium transition-colors whitespace-nowrap ${
                            compareIds.includes(biz.id)
                              ? 'text-blue-700 font-semibold'
                              : 'text-slate-500 hover:text-slate-900'
                          }`}
                        >
                          <Scale className="w-3.5 h-3.5" />
                          {compareIds.includes(biz.id) ? 'Comparing' : 'Compare'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBusinessId(biz.id);
                            setActiveGalleryPhoto(biz.bigPhotoUrl);
                            setPlayingDetailVideo(false);
                            setReplyingReviewId(null);
                            setReplyDraft('');
                            onEngageBusiness?.(biz.id, 'view');
                          }}
                          className="text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline whitespace-nowrap"
                        >
                          Full Details
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Secondary Directory Spotlight Ad */}
        {spotlightAd && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500">Featured Advertiser · {spotlightAd.category}</p>
              <h3 className="text-base font-bold text-slate-900 mt-0.5">{spotlightAd.title}</h3>
              <p className="text-sm text-slate-600 mt-0.5">{spotlightAd.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onAdClick(spotlightAd)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-900 border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              {spotlightAd.ctaLabel}
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Business Full Details Modal */}
      {selectedBusiness && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="biz-detail-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedBusinessId(null);
          }}
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-xl animate-scale-in">
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 id="biz-detail-title" className="text-lg font-bold text-slate-900 truncate">
                  {selectedBusiness.businessName}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedBusiness.category} / {selectedBusiness.subCategory} · {selectedBusiness.tier}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setQrBusiness(selectedBusiness)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">QR Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCopyShareLink(selectedBusiness)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Share Link</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedBusinessId(null)}
                  aria-label="Close business details"
                  className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div className="space-y-2.5">
                <div className="aspect-[16/9] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                  <SafeImage
                    src={activeGalleryPhoto || selectedBusiness.bigPhotoUrl}
                    alt={selectedBusiness.businessName}
                    className="w-full h-full object-cover"
                  />
                </div>
                {(() => {
                  const gallery = Array.from(
                    new Set([selectedBusiness.bigPhotoUrl, ...(selectedBusiness.photos || [])].filter(Boolean)),
                  );
                  if (gallery.length <= 1) return null;
                  return (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {gallery.map((photoUrl, idx) => {
                        const isSelected = (activeGalleryPhoto || selectedBusiness.bigPhotoUrl) === photoUrl;
                        return (
                          <button
                            key={`${photoUrl}-${idx}`}
                            type="button"
                            onClick={() => setActiveGalleryPhoto(photoUrl)}
                            aria-label={`View photo ${idx + 1} of ${selectedBusiness.businessName}`}
                            className={`w-20 h-14 rounded-md overflow-hidden border-2 shrink-0 transition-all ${
                              isSelected ? 'border-blue-700 ring-2 ring-blue-700/20' : 'border-slate-200 opacity-75 hover:opacity-100'
                            }`}
                          >
                            <SafeImage
                              src={photoUrl}
                              alt={`${selectedBusiness.businessName} photo ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs border-y border-slate-200 py-4">
                <div>
                  <p className="text-slate-500">Owner</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{selectedBusiness.ownerName}</p>
                </div>
                <div>
                  <p className="text-slate-500">Experience</p>
                  <p className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                    Since {selectedBusiness.experienceStartYear} (
                    {computeExperienceYears(selectedBusiness.experienceStartYear)}+ yrs)
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Timings</p>
                  <p className="font-semibold text-slate-900 mt-0.5 tabular-nums flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {selectedBusiness.openTime} – {selectedBusiness.closeTime}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Mobile</p>
                  <p className="font-mono text-slate-900 mt-0.5">{selectedBusiness.mobile}</p>
                </div>
                <div>
                  <p className="text-slate-500">Alternate No.</p>
                  <p className="font-mono text-slate-900 mt-0.5">
                    {selectedBusiness.alternateNo || 'Not provided'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">WhatsApp</p>
                  <p className="font-mono text-slate-900 mt-0.5">{selectedBusiness.whatsappNo}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5 text-slate-400" />
                  <strong className="text-slate-900">{selectedBusiness.viewsCount || 0}</strong> Profile Views
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-slate-900">{selectedBusiness.callClicks || 0}</strong> Call Clicks
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-slate-900">{selectedBusiness.whatsappClicks || 0}</strong> WhatsApp Leads
                </span>
              </div>

              {selectedBusiness.specialOffer && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2 text-xs text-emerald-950">
                    <Tag className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold">Exclusive Portal Offer</p>
                      <p className="text-emerald-900 mt-0.5">{selectedBusiness.specialOffer}</p>
                    </div>
                  </div>
                  <a
                    href={buildWhatsAppUrl(
                      selectedBusiness.whatsappNo,
                      `Hello ${selectedBusiness.businessName}, I would like to claim your BazaarGrid offer: "${selectedBusiness.specialOffer}".`,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => onEngageBusiness?.(selectedBusiness.id, 'whatsapp')}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 whitespace-nowrap self-start sm:self-center shrink-0"
                  >
                    Claim on WhatsApp
                  </a>
                </div>
              )}

              <div>
                <h3 className="text-sm font-semibold text-slate-900">About & Services</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  {selectedBusiness.details}
                </p>
                <p className="mt-2 text-xs text-slate-700">
                  {selectedBusiness.services.join(' · ')}
                </p>
              </div>

              {extractYouTubeId(selectedBusiness.videoUrl) && (
                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5" />
                    Business Walkthrough Video
                  </p>
                  <div className="aspect-video rounded-lg overflow-hidden border border-slate-200 bg-slate-900 relative">
                    {playingDetailVideo ? (
                      <iframe
                        title={`${selectedBusiness.businessName} video`}
                        src={`https://www.youtube.com/embed/${extractYouTubeId(selectedBusiness.videoUrl)}?autoplay=1`}
                        className="w-full h-full"
                        allowFullScreen
                      />
                    ) : (
                      <>
                        <SafeImage
                          src={selectedBusiness.bigPhotoUrl}
                          alt={`${selectedBusiness.businessName} video preview`}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-slate-950/55 flex items-center justify-center">
                          <button
                            type="button"
                            onClick={() => setPlayingDetailVideo(true)}
                            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-white rounded-full shadow hover:bg-slate-100"
                          >
                            <Play className="w-3.5 h-3.5 fill-slate-900" />
                            Play Business Video
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Verified Customer Reviews */}
              <div className="border-t border-slate-200 pt-5 space-y-4">
                {(() => {
                  const summary = computeBusinessRating(selectedBusiness);
                  const reviews = selectedBusiness.reviews || [];
                  return (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900">
                            Customer Reviews & Ratings
                          </h3>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {summary.count > 0
                              ? `${summary.average.toFixed(1)} out of 5 · ${summary.count} review${summary.count > 1 ? 's' : ''}`
                              : 'Be the first customer to review this business.'}
                          </p>
                        </div>
                        {summary.count > 0 && (
                          <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-900 tabular-nums">
                            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                            {summary.average.toFixed(1)}
                          </span>
                        )}
                      </div>

                      {reviews.length > 0 && (
                        <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                          {reviews.map((rev) => (
                            <div
                              key={rev.id}
                              className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-slate-900">{rev.authorName}</span>
                                <span className="inline-flex items-center gap-1 text-amber-600 font-semibold tabular-nums">
                                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                  {rev.rating}/5
                                </span>
                              </div>
                              <p className="text-slate-600 leading-relaxed">{rev.comment}</p>

                              {rev.ownerReply && (
                                <div className="bg-white border border-slate-200 rounded-md p-2.5 space-y-0.5">
                                  <p className="text-[11px] font-semibold text-slate-900">
                                    Owner Response · {selectedBusiness.ownerName}
                                  </p>
                                  <p className="text-slate-600 leading-relaxed">{rev.ownerReply}</p>
                                </div>
                              )}

                              {canReplyReviews && onReplyReview && (
                                <div>
                                  {replyingReviewId === rev.id ? (
                                    <form
                                      onSubmit={async (e) => {
                                        e.preventDefault();
                                        if (replyDraft.trim().length < 2) return;
                                        setSavingReply(true);
                                        try {
                                          await onReplyReview(selectedBusiness.id, rev.id, replyDraft.trim());
                                          setReplyingReviewId(null);
                                          setReplyDraft('');
                                        } finally {
                                          setSavingReply(false);
                                        }
                                      }}
                                      className="flex gap-2 pt-1"
                                    >
                                      <input
                                        type="text"
                                        required
                                        aria-label={`Public reply to ${rev.authorName}`}
                                        value={replyDraft}
                                        onChange={(e) => setReplyDraft(e.target.value)}
                                        placeholder="Write a public owner response..."
                                        className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                                      />
                                      <button
                                        type="submit"
                                        disabled={savingReply}
                                        className="px-2.5 py-1.5 text-[11px] font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:bg-slate-400 whitespace-nowrap"
                                      >
                                        {savingReply ? 'Saving...' : 'Save Reply'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setReplyingReviewId(null);
                                          setReplyDraft('');
                                        }}
                                        className="px-2 py-1.5 text-[11px] text-slate-600 hover:text-slate-900"
                                      >
                                        Cancel
                                      </button>
                                    </form>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReplyingReviewId(rev.id);
                                        setReplyDraft(rev.ownerReply || '');
                                      }}
                                      className="text-[11px] font-medium text-blue-700 hover:underline"
                                    >
                                      {rev.ownerReply ? 'Edit Owner Reply' : 'Reply as Owner'}
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (reviewAuthor.trim().length < 2 || reviewComment.trim().length < 3) return;
                          setSubmittingReview(true);
                          try {
                            await onAddReview(selectedBusiness.id, {
                              authorName: reviewAuthor.trim(),
                              rating: reviewRating,
                              comment: reviewComment.trim(),
                            });
                            setReviewAuthor('');
                            setReviewComment('');
                            setReviewRating(5);
                          } finally {
                            setSubmittingReview(false);
                          }
                        }}
                        className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2.5"
                      >
                        <p className="text-xs font-semibold text-slate-800">Write a Review</p>
                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <input
                            type="text"
                            required
                            aria-label="Reviewer name"
                            placeholder="Your name *"
                            value={reviewAuthor}
                            onChange={(e) => setReviewAuthor(e.target.value)}
                            className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                          />
                          <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setReviewRating(star)}
                                aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                                className="p-1"
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    star <= reviewRating
                                      ? 'text-amber-500 fill-amber-500'
                                      : 'text-slate-300'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            required
                            aria-label="Review comment"
                            placeholder="Share your experience with this business..."
                            value={reviewComment}
                            onChange={(e) => setReviewComment(e.target.value)}
                            className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                          />
                          <button
                            type="submit"
                            disabled={submittingReview}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:bg-slate-400 shrink-0"
                          >
                            {submittingReview ? 'Saving...' : 'Post Review'}
                          </button>
                        </div>
                      </form>
                    </>
                  );
                })()}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <a
                  href={`tel:${selectedBusiness.mobile}`}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call Now
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedBusiness;
                    setSelectedBusinessId(null);
                    onOpenChat(target);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  In-App Chat
                </button>
                <a
                  href={buildWhatsAppUrl(
                    selectedBusiness.whatsappNo,
                    `Hi ${selectedBusiness.businessName}, contacting from BazaarGrid directory.`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => downloadBusinessVCard(selectedBusiness)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  <Contact className="w-3.5 h-3.5" />
                  Save Contact (.vcf)
                </button>
                {selectedBusiness.websiteEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedBusiness;
                      setSelectedBusinessId(null);
                      onOpenWebsite(target);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    Open One-Page Website
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {qrBusiness && (
        <QrCardModal business={qrBusiness} onClose={() => setQrBusiness(null)} />
      )}

      {showCompareModal && (
        <CompareBusinessesModal
          businesses={compareBusinesses}
          onClose={() => setShowCompareModal(false)}
          onRemove={(id) => {
            const next = compareIds.filter((x) => x !== id);
            setCompareIds(next);
            if (next.length === 0) setShowCompareModal(false);
          }}
          onOpenWebsite={onOpenWebsite}
          onEngage={onEngageBusiness}
        />
      )}

      {compareBusinesses.length > 0 && !showCompareModal && (
        <div
          role="region"
          aria-label="Business comparison tray"
          className="fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] md:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl bg-slate-900 text-white rounded-xl px-4 py-3 shadow-xl border border-slate-700 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold tabular-nums">
              {compareBusinesses.length} of 3 selected to compare
            </p>
            <p className="text-[11px] text-slate-300 truncate">
              {compareBusinesses.map((b) => b.businessName).join(' · ')}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setShowCompareModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-900 bg-white rounded-lg hover:bg-slate-100 whitespace-nowrap"
            >
              <Scale className="w-3.5 h-3.5" />
              Compare Side-by-Side
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
