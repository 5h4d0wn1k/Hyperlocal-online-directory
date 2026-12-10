import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Clock,
  Contact,
  Globe,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Play,
  QrCode,
  Send,
  Share2,
  ShieldCheck,
  Star,
} from 'lucide-react';
import type { BusinessListing } from '../types/directory';
import {
  buildWhatsAppUrl,
  computeBusinessRating,
  computeExperienceYears,
  extractYouTubeId,
  getCategoryTemplate,
  isBusinessOpenNow,
} from '../utils/domain';
import { downloadBusinessVCard } from '../utils/vcard';
import { SafeImage } from './SafeImage';
import { QrCardModal } from './QrCardModal';

interface OnePageWebsiteViewProps {
  business: BusinessListing;
  platformBrand: string;
  onBack: () => void;
  onOpenChat: (business: BusinessListing) => void;
  onCopyShareLink: (business: BusinessListing) => void;
  onAddReview: (
    businessId: string,
    payload: { authorName: string; rating: number; comment: string },
  ) => Promise<void>;
  onInquirySent: (payload: {
    business: BusinessListing;
    senderName: string;
    senderPhone: string;
    message: string;
  }) => void;
}

export function OnePageWebsiteView({
  business,
  platformBrand,
  onBack,
  onOpenChat,
  onCopyShareLink,
  onAddReview,
  onInquirySent,
}: OnePageWebsiteViewProps) {
  const template = getCategoryTemplate(business.category);
  const years = computeExperienceYears(business.experienceStartYear);
  const openNow = isBusinessOpenNow(business.openTime, business.closeTime);
  const ratingSummary = computeBusinessRating(business);
  const ytId = extractYouTubeId(business.videoUrl);
  const displayDomain =
    business.customDomain ||
    `${business.businessName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18)}.bazaargrid.in`;

  const gallery = Array.from(
    new Set([business.bigPhotoUrl, ...(business.photos || [])].filter(Boolean)),
  );

  const [senderName, setSenderName] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [playingVideo, setPlayingVideo] = useState(false);
  const [activePhoto, setActivePhoto] = useState(business.bigPhotoUrl);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  useEffect(() => {
    setActivePhoto(business.bigPhotoUrl);
    setPlayingVideo(false);
    setSubmitted(false);
    setShowQrModal(false);
  }, [business.id, business.bigPhotoUrl]);

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderName.trim() || senderPhone.trim().length < 7) return;
    setSubmitted(true);
    onInquirySent({
      business,
      senderName: senderName.trim(),
      senderPhone: senderPhone.trim(),
      message: message.trim() || `Callback requested via ${displayDomain}`,
    });
    setSenderName('');
    setSenderPhone('');
    setMessage('');
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Live Domain Bar */}
      <div className="sticky top-0 z-30 bg-slate-900 text-white border-b border-slate-800 px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 sm:gap-4 no-print">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Back to {platformBrand}</span>
          <span className="sm:hidden">Back</span>
        </button>

        <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-slate-800 rounded-md text-xs font-mono text-slate-200 max-w-md truncate">
          <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="truncate">https://{displayDomain}</span>
          {business.domainVerified && (
            <span className="text-[11px] font-sans text-emerald-400 font-medium shrink-0">
              · DNS Verified
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden lg:inline text-xs text-slate-300 whitespace-nowrap mr-1">
            {template.layoutStyle}
          </span>
          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-white bg-slate-800 border border-slate-700 rounded-md hover:bg-slate-700 whitespace-nowrap"
          >
            <QrCode className="w-3.5 h-3.5" />
            QR Card
          </button>
          <button
            type="button"
            onClick={() => onCopyShareLink(business)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-white bg-slate-800 border border-slate-700 rounded-md hover:bg-slate-700 whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" />
            Copy Link
          </button>
        </div>
      </div>

      {/* Category Microsite Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 truncate">
            {business.businessName}
          </span>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#microsite-services" className="hover:text-slate-900 whitespace-nowrap">
              Services
            </a>
            <a href="#microsite-about" className="hover:text-slate-900 whitespace-nowrap">
              About
            </a>
            <a href="#microsite-media" className="hover:text-slate-900 whitespace-nowrap">
              Media
            </a>
            <a href="#microsite-reviews" className="hover:text-slate-900 whitespace-nowrap">
              Reviews
            </a>
            <a href="#microsite-contact" className="hover:text-slate-900 whitespace-nowrap">
              Contact
            </a>
          </nav>
          <a
            href={`tel:${business.mobile}`}
            className={`px-4 py-2 text-xs font-semibold text-white rounded-lg ${template.accentBg} hover:opacity-90 transition-opacity whitespace-nowrap shrink-0`}
          >
            {template.heroCta}
          </a>
        </div>
      </header>

      {/* Hero Banner with Big Photo */}
      <section className="relative bg-slate-950 text-white">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 px-6 py-14 lg:py-20 flex flex-col justify-center">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300 mb-4">
              <span>{business.category}</span>
              <span aria-hidden="true">·</span>
              <span>{business.subCategory}</span>
              <span aria-hidden="true">·</span>
              <span>{business.tier} Member</span>
              {business.verified && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-300 font-medium">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    Verified & Trusted
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight">
              {business.businessName}
            </h1>
            <p className="mt-4 text-base text-slate-300 max-w-xl leading-relaxed">
              {business.websiteTagline || business.details}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={`tel:${business.mobile}`}
                className={`inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white rounded-lg ${template.accentBg} hover:opacity-90 transition-opacity`}
              >
                <Phone className="w-4 h-4" />
                Call {business.mobile}
              </a>
              <button
                type="button"
                onClick={() => onOpenChat(business)}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                Live Chat
              </button>
              <a
                href={buildWhatsAppUrl(
                  business.whatsappNo,
                  `Hello ${business.businessName}, I visited ${displayDomain} and would like to enquire.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-900 bg-white rounded-lg hover:bg-slate-100 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-emerald-700" />
                Chat on WhatsApp
              </a>
              <button
                type="button"
                onClick={() => downloadBusinessVCard(business)}
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-slate-200 bg-slate-900/70 border border-slate-700 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <Contact className="w-4 h-4" />
                Save Contact
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[300px] lg:min-h-[440px]">
            <SafeImage
              src={business.bigPhotoUrl}
              alt={`${business.businessName} cover photo`}
              className="w-full h-full object-cover"
              fallbackTitle={business.businessName}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-slate-950/70 lg:via-transparent" />
          </div>
        </div>
      </section>

      {/* Proof & Operating Strip */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="max-w-6xl mx-auto px-6 py-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-slate-500">Experience</p>
            <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
              {years}+ Years (Since {business.experienceStartYear})
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Operating Hours</p>
            <p className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
              {business.openTime} – {business.closeTime}{' '}
              <span className={openNow ? 'text-emerald-700' : 'text-amber-700'}>
                ({openNow ? 'Open Now' : 'Closed'})
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Location</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {business.village ? `${business.village}, ` : ''}
              {business.city}, {business.state}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Proprietor & Type</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {business.ownerName} · {business.businessType}
            </p>
          </div>
        </div>
      </section>

      {/* Services & Products Section */}
      <section id="microsite-services" className="max-w-6xl mx-auto px-6 py-16">
        <div className="max-w-2xl">
          <p className={`text-xs font-semibold ${template.accentText}`}>{business.category}</p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900">
            {template.sectionTitle}
          </h2>
          <p className="mt-2 text-sm text-slate-600">{template.trustHighlight}</p>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {business.services.map((service, idx) => (
            <div
              key={service}
              className="border border-slate-200 rounded-xl p-5 bg-white hover:border-slate-300 transition-colors"
            >
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-2 text-base font-semibold text-slate-900">{service}</h3>
              <p className="mt-1 text-xs text-slate-600">
                Available across {business.city} and nearby regions with direct support from{' '}
                {business.ownerName}.
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* About & Media Section */}
      <section id="microsite-about" className={`${template.surfaceTint} border-y border-slate-200`}>
        <div className="max-w-6xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-2xl font-bold text-slate-900">About {business.businessName}</h2>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{business.details}</p>

            <div className="pt-4 space-y-2.5 text-sm text-slate-700">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <span>
                  {business.address}
                  {business.village ? `, ${business.village}` : ''}, {business.city}, {business.state}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="tabular-nums">
                  Open daily: {business.openTime} to {business.closeTime}
                </span>
              </div>
              {business.verified && (
                <div className="flex items-center gap-2.5 text-emerald-800 font-medium">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>KYC Verified & Trusted Business on {platformBrand}</span>
                </div>
              )}
            </div>
          </div>

          <div id="microsite-media" className="lg:col-span-6 space-y-4">
            {ytId ? (
              <div className="aspect-video rounded-xl overflow-hidden border border-slate-200 bg-slate-900 relative">
                {playingVideo ? (
                  <iframe
                    title={`${business.businessName} video`}
                    src={`https://www.youtube.com/embed/${ytId}?autoplay=1`}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <>
                    <SafeImage
                      src={activePhoto || business.bigPhotoUrl}
                      alt={`${business.businessName} video preview`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent flex flex-col items-center justify-center p-6 text-center">
                      <button
                        type="button"
                        onClick={() => setPlayingVideo(true)}
                        className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-900 bg-white rounded-full shadow-lg hover:bg-slate-100 transition-colors"
                      >
                        <Play className="w-4 h-4 fill-slate-900" />
                        Play Business Video
                      </button>
                      <p className="mt-3 text-xs text-slate-200 font-mono">
                        YouTube ID: {ytId}
                      </p>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="aspect-video rounded-xl overflow-hidden border border-slate-200">
                <SafeImage
                  src={activePhoto || business.bigPhotoUrl}
                  alt={business.businessName}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {gallery.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {gallery.map((photoUrl, idx) => {
                  const selected = (activePhoto || business.bigPhotoUrl) === photoUrl && !playingVideo;
                  return (
                    <button
                      key={`${photoUrl}-${idx}`}
                      type="button"
                      onClick={() => {
                        setPlayingVideo(false);
                        setActivePhoto(photoUrl);
                      }}
                      aria-label={`Preview gallery photo ${idx + 1}`}
                      className={`w-24 h-16 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                        selected
                          ? 'border-blue-700 ring-2 ring-blue-700/20'
                          : 'border-slate-200 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <SafeImage
                        src={photoUrl}
                        alt={`${business.businessName} gallery ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}

            <p className="text-xs text-slate-500">
              Domain: <span className="font-mono text-slate-700">{displayDomain}</span> · Category
              template automatically matched to {business.category}.
            </p>
          </div>
        </div>
      </section>

      {/* Verified Customer Reviews */}
      <section id="microsite-reviews" className="max-w-6xl mx-auto px-6 pt-16 pb-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Customer Reviews</h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {ratingSummary.count > 0
                    ? `${ratingSummary.average.toFixed(1)} average across ${ratingSummary.count} verified review${ratingSummary.count > 1 ? 's' : ''}`
                    : 'No reviews yet — be the first to rate this business.'}
                </p>
              </div>
              {ratingSummary.count > 0 && (
                <div className="inline-flex items-center gap-1.5 text-lg font-bold text-slate-900 tabular-nums">
                  <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                  {ratingSummary.average.toFixed(1)}
                </div>
              )}
            </div>

            <div className="space-y-3">
              {(business.reviews || []).map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900">{rev.authorName}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600 tabular-nums">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (reviewAuthor.trim().length < 2 || reviewComment.trim().length < 3) return;
              setSubmittingReview(true);
              try {
                await onAddReview(business.id, {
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
            className="lg:col-span-5 border border-slate-200 rounded-xl p-5 bg-white space-y-3.5"
          >
            <h3 className="text-sm font-bold text-slate-900">Rate {business.businessName}</h3>
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Microsite star rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  aria-label={`Give ${star} star${star > 1 ? 's' : ''}`}
                  className="p-1"
                >
                  <Star
                    className={`w-5 h-5 ${
                      star <= reviewRating ? 'text-amber-500 fill-amber-500' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <input
              type="text"
              required
              placeholder="Your Name *"
              value={reviewAuthor}
              onChange={(e) => setReviewAuthor(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <textarea
              rows={3}
              required
              placeholder="Share your feedback..."
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              disabled={submittingReview}
              className={`w-full py-2.5 px-4 text-xs font-semibold text-white rounded-lg ${template.accentBg} hover:opacity-90 disabled:opacity-50`}
            >
              {submittingReview ? 'Publishing Review...' : 'Submit Customer Review'}
            </button>
          </form>
        </div>
      </section>

      {/* Contact & Direct Lead Capture */}
      <section id="microsite-contact" className="max-w-6xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-2xl font-bold text-slate-900">Get in Touch Directly</h2>
            <p className="text-sm text-slate-600">
              Call, message on WhatsApp, or request a callback from {business.ownerName}.
            </p>
            <div className="space-y-2 text-sm text-slate-800 pt-2">
              <p className="tabular-nums">
                <span className="text-slate-500">Mobile:</span> {business.mobile}
              </p>
              {business.alternateNo && (
                <p className="tabular-nums">
                  <span className="text-slate-500">Alternate:</span> {business.alternateNo}
                </p>
              )}
              <p className="tabular-nums">
                <span className="text-slate-500">WhatsApp:</span> {business.whatsappNo}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 border border-slate-200 rounded-xl p-6 bg-white">
            {submitted ? (
              <div className="py-6 text-center space-y-2">
                <p className="text-base font-semibold text-emerald-800">
                  Enquiry sent to {business.businessName}
                </p>
                <p className="text-sm text-slate-600">
                  The business owner will reach back on your phone or WhatsApp shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="mt-3 px-4 py-2 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Send Another Enquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="inq-name" className="block text-xs font-medium text-slate-700 mb-1">
                      Your Name *
                    </label>
                    <input
                      id="inq-name"
                      type="text"
                      required
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                  <div>
                    <label htmlFor="inq-phone" className="block text-xs font-medium text-slate-700 mb-1">
                      Phone / WhatsApp *
                    </label>
                    <input
                      id="inq-phone"
                      type="tel"
                      required
                      value={senderPhone}
                      onChange={(e) => setSenderPhone(e.target.value)}
                      placeholder="+91 98..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="inq-msg" className="block text-xs font-medium text-slate-700 mb-1">
                    Requirement
                  </label>
                  <textarea
                    id="inq-msg"
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={`Hi ${business.businessName}, I need details about...`}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <button
                  type="submit"
                  className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white rounded-lg ${template.accentBg} hover:opacity-90 transition-opacity`}
                >
                  <Send className="w-4 h-4" />
                  Send Enquiry
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-6 px-6 text-center text-xs text-slate-500">
        {business.businessName} · Hosted at <span className="font-mono">{displayDomain}</span> ·
        Powered by {platformBrand}
      </footer>
      {showQrModal && (
        <QrCardModal business={business} onClose={() => setShowQrModal(false)} />
      )}
    </div>
  );
}
