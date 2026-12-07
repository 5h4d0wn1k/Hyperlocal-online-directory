import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Play,
  Plus,
  Search,
  Video,
  X,
} from 'lucide-react';
import type { AdCampaign, BusinessListing, PlanTier } from '../types/directory';
import type { Dictionary } from '../utils/i18n';
import {
  buildWhatsAppUrl,
  CATEGORY_TREE,
  computeExperienceYears,
  extractYouTubeId,
  filterBusinesses,
  isBusinessOpenNow,
} from '../utils/domain';
import { GENERATED_IMAGES } from '../data/seedData';
import { SafeImage } from './SafeImage';

interface PublicDirectoryViewProps {
  businesses: BusinessListing[];
  ads: AdCampaign[];
  dict: Dictionary;
  accentHex: string;
  onSearchCommit: (keyword: string, city: string, resultCount: number) => void;
  onOpenWebsite: (business: BusinessListing) => void;
  onOpenChat: (business: BusinessListing) => void;
  onOpenAddBusiness: () => void;
  onAdClick: (ad: AdCampaign) => void;
}

export function PublicDirectoryView({
  businesses,
  ads,
  dict,
  accentHex,
  onSearchCommit,
  onOpenWebsite,
  onOpenChat,
  onOpenAddBusiness,
  onAdClick,
}: PublicDirectoryViewProps) {
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All');
  const [selectedTier, setSelectedTier] = useState<PlanTier | 'All'>('All');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState<BusinessListing | null>(null);
  const [activeGalleryPhoto, setActiveGalleryPhoto] = useState<string>('');
  const [playingDetailVideo, setPlayingDetailVideo] = useState(false);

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
      }),
    [businesses, activeQuery, selectedCategory, selectedCity, selectedTier, verifiedOnly],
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
                  type="search"
                  aria-label="Search online directory"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setActiveQuery(e.target.value);
                  }}
                  placeholder={dict.searchPlaceholder}
                  className="w-full pl-10 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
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
          </div>

          <div className="lg:col-span-5 rounded-xl overflow-hidden border border-slate-200 min-h-[240px]">
            <SafeImage
              src={GENERATED_IMAGES.heroDistrict}
              alt="Commercial business district"
              className="w-full h-full object-cover"
              fallbackTitle="Verified Local Business Directory"
            />
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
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
          </div>
        </div>

        {/* Listings Grid */}
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
            <p className="text-base font-semibold text-slate-900">
              No businesses matched "{activeQuery || selectedCategory}"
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
              return (
                <article
                  key={biz.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
                >
                  <div className="aspect-[16/9] relative bg-slate-100">
                    <SafeImage
                      src={biz.bigPhotoUrl}
                      alt={biz.businessName}
                      className="w-full h-full object-cover"
                      fallbackTitle={biz.businessName}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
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
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                      <a
                        href={`tel:${biz.mobile}`}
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
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        {dict.whatsappChat}
                      </a>
                      {biz.websiteEnabled && (
                        <button
                          type="button"
                          onClick={() => onOpenWebsite(biz)}
                          style={{ color: accentHex }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors whitespace-nowrap"
                        >
                          <Globe className="w-3.5 h-3.5" />
                          {dict.viewWebsite}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBusiness(biz);
                          setActiveGalleryPhoto(biz.bigPhotoUrl);
                          setPlayingDetailVideo(false);
                        }}
                        className="ml-auto text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline whitespace-nowrap"
                      >
                        Full Details
                      </button>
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
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="biz-detail-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <div>
                <h2 id="biz-detail-title" className="text-lg font-bold text-slate-900">
                  {selectedBusiness.businessName}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedBusiness.category} / {selectedBusiness.subCategory} · {selectedBusiness.tier}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBusiness(null)}
                aria-label="Close business details"
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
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
                    setSelectedBusiness(null);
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
                {selectedBusiness.websiteEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedBusiness;
                      setSelectedBusiness(null);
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
    </div>
  );
}
