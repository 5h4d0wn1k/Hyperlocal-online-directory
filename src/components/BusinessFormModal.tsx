import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { BusinessListing, BusinessType, PlanTier } from '../types/directory';
import {
  CATEGORY_TREE,
  normalizeDomain,
  validateBusinessForm,
} from '../utils/domain';
import { GENERATED_IMAGES } from '../data/seedData';

interface BusinessFormModalProps {
  initial?: BusinessListing | null;
  ownerId: string;
  canSetTierAndVerify: boolean;
  customDomainUnlocked: boolean;
  videoUnlocked: boolean;
  onClose: () => void;
  onSave: (listing: BusinessListing, isEdit: boolean) => void;
}

const COVER_PRESETS = [
  { label: 'Commercial District', url: GENERATED_IMAGES.heroDistrict },
  { label: 'Healthcare Clinic', url: GENERATED_IMAGES.clinic },
  { label: 'Solar & Industrial', url: GENERATED_IMAGES.solar },
  { label: 'Modular Kitchen Studio', url: GENERATED_IMAGES.kitchen },
  { label: 'Electronics & CCTV', url: GENERATED_IMAGES.electronics },
  { label: 'Commercial Showroom', url: GENERATED_IMAGES.commercialShowroom },
  { label: 'Residential Villa', url: GENERATED_IMAGES.realEstate },
  { label: 'Co-Living Hostel', url: GENERATED_IMAGES.hostel },
  { label: 'Girls PG Residence', url: GENERATED_IMAGES.girlsHostel },
  { label: 'Digital Studio Office', url: GENERATED_IMAGES.newsDigital },
  { label: 'Auto & EV Service Hub', url: GENERATED_IMAGES.autoService },
  { label: 'Coaching & Skill Academy', url: GENERATED_IMAGES.educationAcademy },
];

export function BusinessFormModal({
  initial,
  ownerId,
  canSetTierAndVerify,
  customDomainUnlocked,
  videoUnlocked,
  onClose,
  onSave,
}: BusinessFormModalProps) {
  const categories = Object.keys(CATEGORY_TREE);
  const defaultCategory = initial?.category || categories[0];

  const [businessName, setBusinessName] = useState(initial?.businessName || '');
  const [businessType, setBusinessType] = useState<BusinessType>(initial?.businessType || 'Both');
  const [category, setCategory] = useState(defaultCategory);
  const [subCategory, setSubCategory] = useState(
    initial?.subCategory || CATEGORY_TREE[defaultCategory]?.[0] || 'General',
  );
  const [ownerName, setOwnerName] = useState(initial?.ownerName || '');
  const [address, setAddress] = useState(initial?.address || '');
  const [village, setVillage] = useState(initial?.village || '');
  const [city, setCity] = useState(initial?.city || 'Nagpur');
  const [stateName, setStateName] = useState(initial?.state || 'Maharashtra');
  const [mobile, setMobile] = useState(initial?.mobile || '');
  const [alternateNo, setAlternateNo] = useState(initial?.alternateNo || '');
  const [whatsappNo, setWhatsappNo] = useState(initial?.whatsappNo || '');
  const [details, setDetails] = useState(initial?.details || '');
  const [servicesText, setServicesText] = useState((initial?.services || []).join(', '));
  const [experienceStartYear, setExperienceStartYear] = useState(
    String(initial?.experienceStartYear || 2018),
  );
  const [openTime, setOpenTime] = useState(initial?.openTime || '09:30 AM');
  const [closeTime, setCloseTime] = useState(initial?.closeTime || '08:30 PM');
  const [bigPhotoUrl, setBigPhotoUrl] = useState(initial?.bigPhotoUrl || GENERATED_IMAGES.solar);
  const [galleryPhotos, setGalleryPhotos] = useState<string[]>(
    initial?.photos && initial.photos.length > 0
      ? initial.photos
      : [initial?.bigPhotoUrl || GENERATED_IMAGES.solar],
  );
  const [customPhotoInput, setCustomPhotoInput] = useState('');
  const [videoUrl, setVideoUrl] = useState(initial?.videoUrl || '');
  const [customDomain, setCustomDomain] = useState(initial?.customDomain || '');
  const [websiteEnabled, setWebsiteEnabled] = useState(initial?.websiteEnabled ?? true);
  const [websiteTagline, setWebsiteTagline] = useState(initial?.websiteTagline || '');
  const [specialOffer, setSpecialOffer] = useState(initial?.specialOffer || '');
  const [tier, setTier] = useState<PlanTier>(initial?.tier || 'Standard');
  const [verified, setVerified] = useState(initial?.verified ?? false);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCategoryChange = (nextCategory: string) => {
    setCategory(nextCategory);
    const subs = CATEGORY_TREE[nextCategory] || ['General'];
    setSubCategory(subs[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateBusinessForm({
      businessName,
      businessType,
      category,
      subCategory,
      ownerName,
      address,
      village,
      city,
      state: stateName,
      mobile,
      alternateNo,
      whatsappNo: whatsappNo || mobile,
      details,
      servicesText,
      experienceStartYear: Number(experienceStartYear),
      openTime,
      closeTime,
      customDomain: customDomainUnlocked ? customDomain : '',
      videoUrl: videoUnlocked ? videoUrl : '',
    });

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    const now = new Date().toISOString();
    const services = servicesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);

    const nextNormalizedDomain =
      customDomainUnlocked && customDomain.trim()
        ? normalizeDomain(customDomain)
        : initial?.customDomain || '';
    const domainUnchanged =
      Boolean(initial?.customDomain) &&
      normalizeDomain(initial?.customDomain || '') === nextNormalizedDomain;

    const listing: BusinessListing = {
      id: initial?.id || `biz_${Date.now()}`,
      ownerId: initial?.ownerId || ownerId,
      businessName: businessName.trim(),
      businessType,
      category,
      subCategory,
      ownerName: ownerName.trim(),
      address: address.trim(),
      village: village.trim(),
      city: city.trim(),
      state: stateName.trim(),
      mobile: mobile.trim(),
      alternateNo: alternateNo.trim(),
      whatsappNo: (whatsappNo || mobile).trim(),
      details: details.trim(),
      services: services.length > 0 ? services : [subCategory],
      experienceStartYear: Number(experienceStartYear),
      openTime: openTime.trim(),
      closeTime: closeTime.trim(),
      bigPhotoUrl: bigPhotoUrl.trim() || GENERATED_IMAGES.heroDistrict,
      photos: Array.from(
        new Set([bigPhotoUrl.trim() || GENERATED_IMAGES.heroDistrict, ...galleryPhotos]),
      ).slice(0, 8),
      videoUrl: videoUnlocked ? videoUrl.trim() : initial?.videoUrl || '',
      verified: canSetTierAndVerify ? verified : initial?.verified ?? false,
      tier: canSetTierAndVerify ? tier : initial?.tier || 'Standard',
      customDomain: nextNormalizedDomain,
      domainVerified: domainUnchanged ? initial?.domainVerified : false,
      websiteEnabled,
      websiteTagline: websiteTagline.trim() || `${subCategory} in ${city.trim()}, ${stateName.trim()}`,
      websiteTheme: category,
      specialOffer: specialOffer.trim() || undefined,
      viewsCount: initial?.viewsCount || 0,
      callClicks: initial?.callClicks || 0,
      whatsappClicks: initial?.whatsappClicks || 0,
      status: initial?.status || 'active',
      reviews: initial?.reviews || [],
      createdAt: initial?.createdAt || now,
      updatedAt: now,
    };

    onSave(listing, Boolean(initial));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="business-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-xl animate-scale-in">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 id="business-modal-title" className="text-lg font-bold text-slate-900">
              {initial ? 'Edit Business Listing' : 'Add Business to Online Directory'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete details power both your directory card and your category one-page website.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close business form"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {errors.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-800 space-y-1">
              <p className="font-semibold">Please fix the following before saving:</p>
              <ul className="list-disc pl-5 space-y-0.5 text-xs">
                {errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="biz-name" className="block text-xs font-medium text-slate-700 mb-1">
                Business Name *
              </label>
              <input
                id="biz-name"
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Vidarbha Solar Works"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label htmlFor="biz-owner" className="block text-xs font-medium text-slate-700 mb-1">
                Owner Name *
              </label>
              <input
                id="biz-owner"
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Rajesh Deshmukh"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label htmlFor="biz-type" className="block text-xs font-medium text-slate-700 mb-1">
                Business Type *
              </label>
              <select
                id="biz-type"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value as BusinessType)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="Service">Service</option>
                <option value="Product">Product</option>
                <option value="Both">Both (Service & Product)</option>
                <option value="B2B">B2B</option>
                <option value="B2C">B2C</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="biz-cat" className="block text-xs font-medium text-slate-700 mb-1">
                  Category *
                </label>
                <select
                  id="biz-cat"
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="biz-subcat" className="block text-xs font-medium text-slate-700 mb-1">
                  Sub Category *
                </label>
                <select
                  id="biz-subcat"
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  {(CATEGORY_TREE[category] || ['General']).map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="biz-address" className="block text-xs font-medium text-slate-700 mb-1">
                Street Address *
              </label>
              <input
                id="biz-address"
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Shop / Plot number, street, landmark"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div className="grid grid-cols-3 gap-3 md:col-span-2">
              <div>
                <label htmlFor="biz-village" className="block text-xs font-medium text-slate-700 mb-1">
                  Village / Locality
                </label>
                <input
                  id="biz-village"
                  type="text"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="e.g. Hingna"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
              <div>
                <label htmlFor="biz-city" className="block text-xs font-medium text-slate-700 mb-1">
                  City *
                </label>
                <input
                  id="biz-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Nagpur"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
              <div>
                <label htmlFor="biz-state" className="block text-xs font-medium text-slate-700 mb-1">
                  State *
                </label>
                <input
                  id="biz-state"
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="Maharashtra"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 md:col-span-2">
              <div>
                <label htmlFor="biz-mobile" className="block text-xs font-medium text-slate-700 mb-1">
                  Mobile No. *
                </label>
                <input
                  id="biz-mobile"
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+91 98234 55110"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
              <div>
                <label htmlFor="biz-alt" className="block text-xs font-medium text-slate-700 mb-1">
                  Alternate No.
                </label>
                <input
                  id="biz-alt"
                  type="tel"
                  value={alternateNo}
                  onChange={(e) => setAlternateNo(e.target.value)}
                  placeholder="Optional landline/mobile"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
              <div>
                <label htmlFor="biz-wa" className="block text-xs font-medium text-slate-700 mb-1">
                  WhatsApp No. *
                </label>
                <input
                  id="biz-wa"
                  type="tel"
                  required
                  value={whatsappNo}
                  onChange={(e) => setWhatsappNo(e.target.value)}
                  placeholder="+91 98234 55110"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5 space-y-4">
            <div>
              <label htmlFor="biz-services" className="block text-xs font-medium text-slate-700 mb-1">
                Services / Products (comma-separated)
              </label>
              <input
                id="biz-services"
                type="text"
                value={servicesText}
                onChange={(e) => setServicesText(e.target.value)}
                placeholder="Rooftop Solar, Annual Maintenance, Inverter Repair"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label htmlFor="biz-details" className="block text-xs font-medium text-slate-700 mb-1">
                Business Description & Details *
              </label>
              <textarea
                id="biz-details"
                rows={3}
                required
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Describe your specialties, certifications, and customer promise..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="biz-exp" className="block text-xs font-medium text-slate-700 mb-1">
                  Experience Start Year *
                </label>
                <input
                  id="biz-exp"
                  type="number"
                  min={1950}
                  max={2026}
                  value={experienceStartYear}
                  onChange={(e) => setExperienceStartYear(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
              <div>
                <label htmlFor="biz-open" className="block text-xs font-medium text-slate-700 mb-1">
                  Open Time *
                </label>
                <input
                  id="biz-open"
                  type="text"
                  value={openTime}
                  onChange={(e) => setOpenTime(e.target.value)}
                  placeholder="09:30 AM"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
              <div>
                <label htmlFor="biz-close" className="block text-xs font-medium text-slate-700 mb-1">
                  Close Time *
                </label>
                <input
                  id="biz-close"
                  type="text"
                  value={closeTime}
                  onChange={(e) => setCloseTime(e.target.value)}
                  placeholder="08:30 PM"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="biz-photo" className="block text-xs font-medium text-slate-700 mb-1">
                  Big Cover Photo
                </label>
                <select
                  id="biz-photo"
                  value={bigPhotoUrl}
                  onChange={(e) => {
                    const nextUrl = e.target.value;
                    setBigPhotoUrl(nextUrl);
                    setGalleryPhotos((prev) =>
                      prev.includes(nextUrl) ? prev : [nextUrl, ...prev].slice(0, 8),
                    );
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  {COVER_PRESETS.map((p) => (
                    <option key={p.url} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="biz-video" className="block text-xs font-medium text-slate-700 mb-1">
                  YouTube Video URL {!videoUnlocked && '(Locked — Royal+ Plan)'}
                </label>
                <input
                  id="biz-video"
                  type="url"
                  disabled={!videoUnlocked}
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
            </div>

            {/* Gallery Photos Multi-Picker */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">
                  Photo Gallery ({galleryPhotos.length}/8 selected)
                </span>
                <span className="text-[11px] text-slate-500">
                  Shown on listing details & One-Page Website
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {COVER_PRESETS.map((preset) => {
                  const selected = galleryPhotos.includes(preset.url);
                  return (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => {
                        setGalleryPhotos((prev) =>
                          prev.includes(preset.url)
                            ? prev.filter((u) => u !== preset.url)
                            : [...prev, preset.url].slice(0, 8),
                        );
                      }}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                        selected
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                      }`}
                    >
                      {selected ? '✓ ' : '+ '}
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  aria-label="Add custom photo URL"
                  value={customPhotoInput}
                  onChange={(e) => setCustomPhotoInput(e.target.value)}
                  placeholder="Optional custom photo URL (https://...)"
                  className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = customPhotoInput.trim();
                    if (!trimmed || galleryPhotos.length >= 8) return;
                    if (!galleryPhotos.includes(trimmed)) {
                      setGalleryPhotos((prev) => [...prev, trimmed].slice(0, 8));
                    }
                    setCustomPhotoInput('');
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 whitespace-nowrap"
                >
                  Add Photo URL
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="biz-domain" className="block text-xs font-medium text-slate-700 mb-1">
                  One-Page Website Domain {!customDomainUnlocked && '(Locked — Premium+ Plan)'}
                </label>
                <input
                  id="biz-domain"
                  type="text"
                  disabled={!customDomainUnlocked}
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  placeholder="mybusiness.in"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
              <div>
                <label htmlFor="biz-tagline" className="block text-xs font-medium text-slate-700 mb-1">
                  One-Page Website Tagline
                </label>
                <input
                  id="biz-tagline"
                  type="text"
                  value={websiteTagline}
                  onChange={(e) => setWebsiteTagline(e.target.value)}
                  placeholder="Trusted local specialists since 2018"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>
            </div>

            <div>
              <label htmlFor="biz-special-offer" className="block text-xs font-medium text-slate-700 mb-1">
                Special Offer / Customer Deal (Optional — boosts Call & WhatsApp leads)
              </label>
              <input
                id="biz-special-offer"
                type="text"
                value={specialOffer}
                onChange={(e) => setSpecialOffer(e.target.value)}
                placeholder="e.g. 15% Off First Visit or Free Site Survey · Code: BAZAAR15"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-1">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={websiteEnabled}
                  onChange={(e) => setWebsiteEnabled(e.target.checked)}
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                />
                Enable Category One-Page Website
              </label>

              {canSetTierAndVerify && (
                <>
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={verified}
                      onChange={(e) => setVerified(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
                    />
                    Verified / Trusted Stamp
                  </label>
                  <div className="flex items-center gap-2">
                    <label htmlFor="biz-tier" className="text-xs font-medium text-slate-700">
                      Listing Tier
                    </label>
                    <select
                      id="biz-tier"
                      value={tier}
                      onChange={(e) => setTier(e.target.value as PlanTier)}
                      className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Standard">Standard</option>
                      <option value="Royal">Royal</option>
                      <option value="Premium">Premium</option>
                      <option value="Super Premium">Super Premium</option>
                    </select>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
            >
              {initial ? 'Save Changes' : 'Publish Business'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
