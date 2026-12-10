import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Wrench,
  X,
} from 'lucide-react';
import type {
  BusinessListing,
  QuoteRequest,
  QuoteUrgency,
  ServiceBooking,
  UserProfile,
} from '../types/directory';
import {
  BOOKING_TIME_SLOTS,
  calculateBookingTotal,
  generateUpcomingBookingDates,
  HOME_SERVICE_PACKAGES,
} from '../utils/services';
import { buildWhatsAppUrl, CATEGORY_TREE, computeBusinessRating } from '../utils/domain';
import { formatInr } from '../utils/billing';

export interface ServiceBookingModalProps {
  initialMode: 'instant_book' | 'get_quotes';
  initialPackageId?: string;
  initialBusiness?: BusinessListing | null;
  initialCategory?: string;
  userProfile: UserProfile;
  businesses: BusinessListing[];
  gstPercent: number;
  onClose: () => void;
  onCreateBooking: (payload: {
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
  }) => Promise<{ ok: boolean; booking?: ServiceBooking; error?: string }>;
  onCreateQuote: (payload: {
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
  }) => Promise<{
    ok: boolean;
    quote?: QuoteRequest;
    matchedBusinesses?: BusinessListing[];
    error?: string;
  }>;
  onOpenWebsite?: (business: BusinessListing) => void;
}

const SCOPE_OPTIONS = [
  '1–2 BHK Apartment',
  '3+ BHK / Independent Villa',
  'Shop / Retail Showroom',
  'Commercial Office / Clinic',
  'Industrial Unit / Warehouse',
];

const BUDGET_BANDS = [
  'Under ₹5,000',
  '₹5,000 – ₹25,000',
  '₹25,000 – ₹1 Lakh',
  '₹1 Lakh – ₹5 Lakh',
  '₹5 Lakh+',
];

const URGENCY_OPTIONS: { value: QuoteUrgency; label: string }[] = [
  { value: 'immediate', label: 'Immediate (Today / Tomorrow)' },
  { value: 'within_3_days', label: 'Within 3 Days' },
  { value: 'this_week', label: 'This Week' },
  { value: 'flexible', label: 'Flexible / Planning' },
];

export function ServiceBookingModal({
  initialMode,
  initialPackageId,
  initialBusiness,
  initialCategory,
  userProfile,
  businesses,
  gstPercent,
  onClose,
  onCreateBooking,
  onCreateQuote,
  onOpenWebsite,
}: ServiceBookingModalProps) {
  const [mode, setMode] = useState<'instant_book' | 'get_quotes'>(initialMode);

  // Instant Booking State
  const upcomingDates = useMemo(() => generateUpcomingBookingDates(6), []);
  const defaultPkg = useMemo(() => {
    if (initialPackageId) {
      const found = HOME_SERVICE_PACKAGES.find((p) => p.id === initialPackageId);
      if (found) return found;
    }
    if (initialBusiness) {
      const byCat = HOME_SERVICE_PACKAGES.find((p) => p.category === initialBusiness.category);
      if (byCat) return byCat;
    }
    return HOME_SERVICE_PACKAGES[0];
  }, [initialPackageId, initialBusiness]);

  const [selectedPkgId, setSelectedPkgId] = useState(defaultPkg.id);
  const [quantity, setQuantity] = useState(1);
  const [selectedAddOnIds, setSelectedAddOnIds] = useState<string[]>([]);
  const [scheduledDate, setScheduledDate] = useState(upcomingDates[0]?.isoDate || '');
  const [timeSlot, setTimeSlot] = useState(BOOKING_TIME_SLOTS[0]?.slots[0] || '09:00 AM – 10:30 AM');
  const [paymentMode, setPaymentMode] = useState<'pay_after_service' | 'upi_online'>(
    'pay_after_service',
  );
  const [bkName, setBkName] = useState(
    userProfile.displayName !== 'Guest Explorer' ? userProfile.displayName : '',
  );
  const [bkPhone, setBkPhone] = useState(userProfile.phone || '');
  const [bkCity, setBkCity] = useState(initialBusiness?.city || 'Pune');
  const [bkAddress, setBkAddress] = useState('');
  const [bkNotes, setBkNotes] = useState('');
  const [submittingBk, setSubmittingBk] = useState(false);
  const [bkError, setBkError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<ServiceBooking | null>(null);

  // Sulekha Multi-Step Quote Wizard State
  const categoryNames = useMemo(() => Object.keys(CATEGORY_TREE), []);
  const [quoteStep, setQuoteStep] = useState<1 | 2 | 3>(1);
  const [qCategory, setQCategory] = useState(
    initialCategory && CATEGORY_TREE[initialCategory]
      ? initialCategory
      : initialBusiness?.category || categoryNames[0],
  );
  const subServices = useMemo(() => CATEGORY_TREE[qCategory] || ['General'], [qCategory]);
  const [qSubService, setQSubService] = useState(
    initialBusiness?.subCategory || (CATEGORY_TREE[qCategory]?.[0] ?? 'General'),
  );
  const [qScope, setQScope] = useState(SCOPE_OPTIONS[0]);
  const [qBudget, setQBudget] = useState(BUDGET_BANDS[1]);
  const [qUrgency, setQUrgency] = useState<QuoteUrgency>('within_3_days');
  const [qCity, setQCity] = useState(initialBusiness?.city || 'Pune');
  const [qLocality, setQLocality] = useState('');
  const [qName, setQName] = useState(
    userProfile.displayName !== 'Guest Explorer' ? userProfile.displayName : '',
  );
  const [qPhone, setQPhone] = useState(userProfile.phone || '');
  const [qRequirements, setQRequirements] = useState('');
  const [submittingQuote, setSubmittingQuote] = useState(false);
  const [quoteError, setQuoteError] = useState('');
  const [submittedQuote, setSubmittedQuote] = useState<{
    quote: QuoteRequest;
    matchedBusinesses: BusinessListing[];
  } | null>(null);

  const cities = useMemo(() => {
    const unique = Array.from(new Set(businesses.map((b) => b.city))).sort();
    return unique.length > 0 ? unique : ['Pune', 'Nagpur', 'Nashik', 'Mumbai', 'Bengaluru'];
  }, [businesses]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activePackage = useMemo(
    () => HOME_SERVICE_PACKAGES.find((p) => p.id === selectedPkgId) || HOME_SERVICE_PACKAGES[0],
    [selectedPkgId],
  );

  const pricing = useMemo(
    () => calculateBookingTotal(activePackage, selectedAddOnIds, quantity, gstPercent),
    [activePackage, selectedAddOnIds, quantity, gstPercent],
  );

  const handleToggleAddOn = (id: string) => {
    setSelectedAddOnIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSelectPackage = (pkgId: string) => {
    setSelectedPkgId(pkgId);
    setSelectedAddOnIds([]);
    setQuantity(1);
    setBkError('');
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBkError('');
    setSubmittingBk(true);
    try {
      const res = await onCreateBooking({
        packageId: activePackage.id,
        businessId: initialBusiness?.id,
        customerName: bkName,
        customerPhone: bkPhone,
        address: bkAddress,
        city: bkCity,
        scheduledDate,
        timeSlot,
        quantity,
        selectedAddOnIds,
        paymentMode,
        notes: bkNotes,
      });
      if (!res.ok || !res.booking) {
        setBkError(res.error || 'Could not confirm booking. Please check all fields.');
      } else {
        setConfirmedBooking(res.booking);
      }
    } finally {
      setSubmittingBk(false);
    }
  };

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuoteError('');
    setSubmittingQuote(true);
    try {
      const res = await onCreateQuote({
        category: qCategory,
        subService: qSubService,
        propertyOrScope: qScope,
        budgetBand: qBudget,
        urgency: qUrgency,
        city: qCity,
        locality: qLocality,
        customerName: qName,
        customerPhone: qPhone,
        requirements: qRequirements,
      });
      if (!res.ok || !res.quote) {
        setQuoteError(res.error || 'Could not match experts. Please verify your details.');
      } else {
        setSubmittedQuote({
          quote: res.quote,
          matchedBusinesses: res.matchedBusinesses || [],
        });
      }
    } finally {
      setSubmittingQuote(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Home Services & Free Quotes"
      data-testid="service-booking-modal"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header with Mode Switcher */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMode('instant_book');
                setSubmittedQuote(null);
              }}
              data-testid="tab-instant-book"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
                mode === 'instant_book'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              Instant Home Service Booking
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('get_quotes');
                setConfirmedBooking(null);
              }}
              data-testid="tab-get-quotes"
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
                mode === 'get_quotes'
                  ? 'bg-blue-700 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Get Free Quotes (Compare 3+ Pros)
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/70"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1">
          {mode === 'instant_book' ? (
            confirmedBooking ? (
              <div className="max-w-xl mx-auto py-4 space-y-5" data-testid="booking-confirmation">
                <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                  <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                      Booking Confirmed
                    </p>
                    <h3 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                      {confirmedBooking.packageTitle}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Reference Code:{' '}
                      <span className="font-mono font-bold text-slate-900">
                        {confirmedBooking.bookingCode}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border border-slate-200 rounded-xl p-4">
                  <div>
                    <p className="text-slate-500">Assigned Service Partner</p>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {confirmedBooking.businessName}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Scheduled Slot</p>
                    <p className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                      {confirmedBooking.scheduledDate} · {confirmedBooking.timeSlot}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Service Address</p>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {confirmedBooking.address}, {confirmedBooking.city}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Payable Total (incl. GST)</p>
                    <p className="font-mono font-bold text-slate-900 mt-0.5 tabular-nums">
                      {confirmedBooking.totalAmountInr === 0
                        ? 'FREE Site Survey'
                        : `${formatInr(confirmedBooking.totalAmountInr)} (${
                            confirmedBooking.paymentMode === 'upi_online'
                              ? 'UPI Online'
                              : 'Pay After Service'
                          })`}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmedBooking(null)}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
                  >
                    Book Another Service
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Package & Rate Card Selector */}
                <div className="lg:col-span-7 space-y-5">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      1. Choose Transparent Rate-Card Service
                    </h2>
                    {initialBusiness && (
                      <p className="text-xs text-blue-700 font-medium mt-0.5">
                        Booking directly with {initialBusiness.businessName} ({initialBusiness.city})
                      </p>
                    )}
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {HOME_SERVICE_PACKAGES.map((pkg) => {
                        const active = pkg.id === activePackage.id;
                        return (
                          <button
                            key={pkg.id}
                            type="button"
                            onClick={() => handleSelectPackage(pkg.id)}
                            className={`text-left p-3 rounded-xl border transition-colors ${
                              active
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-slate-200 bg-white hover:border-slate-400 text-slate-900'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-bold leading-snug">{pkg.title}</p>
                              <span
                                className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                                  active ? 'text-emerald-300' : 'text-emerald-700'
                                }`}
                              >
                                {pkg.basePriceInr === 0 ? 'FREE' : formatInr(pkg.basePriceInr)}
                              </span>
                            </div>
                            <p
                              className={`text-[11px] mt-1 ${
                                active ? 'text-slate-300' : 'text-slate-500'
                              }`}
                            >
                              {pkg.durationLabel} · {pkg.warrantyLabel}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Rate Card Details + Add-Ons */}
                  <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-900">{activePackage.title}</p>
                        <p className="text-[11px] text-slate-600">{activePackage.summary}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] text-slate-500">Units</span>
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          className="w-7 h-7 flex items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-5 text-center text-xs font-mono font-bold tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => setQuantity((q) => Math.min(5, q + 1))}
                          className="w-7 h-7 flex items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-700 pt-1">
                      {activePackage.inclusions.map((inc) => (
                        <div key={inc} className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span>{inc}</span>
                        </div>
                      ))}
                    </div>

                    {activePackage.addOns.length > 0 && (
                      <div className="pt-2.5 border-t border-slate-200 space-y-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          Optional Transparent Add-Ons
                        </p>
                        <div className="space-y-1.5">
                          {activePackage.addOns.map((addon) => {
                            const checked = selectedAddOnIds.includes(addon.id);
                            return (
                              <label
                                key={addon.id}
                                className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border cursor-pointer text-xs ${
                                  checked
                                    ? 'border-blue-600 bg-blue-50/60'
                                    : 'border-slate-200 bg-white hover:bg-slate-50'
                                }`}
                              >
                                <span className="flex items-center gap-2 font-medium text-slate-800">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => handleToggleAddOn(addon.id)}
                                    className="rounded border-slate-300 text-blue-700"
                                  />
                                  {addon.label}
                                </span>
                                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                                  +{formatInr(addon.priceInr)}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Date & Time Slot Picker */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-blue-700" />
                      2. Select Visit Date & Time Window
                    </h3>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {upcomingDates.map((d) => {
                        const selected = scheduledDate === d.isoDate;
                        return (
                          <button
                            key={d.isoDate}
                            type="button"
                            onClick={() => setScheduledDate(d.isoDate)}
                            className={`p-2 rounded-lg border text-center transition-colors ${
                              selected
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                            }`}
                          >
                            <p className="text-[11px] font-semibold">{d.dayShort}</p>
                            <p className="text-xs font-mono font-bold mt-0.5 tabular-nums">
                              {d.dateLabel}
                            </p>
                            <p
                              className={`text-[10px] mt-0.5 ${
                                selected
                                  ? 'text-emerald-300'
                                  : d.availability === 'Available'
                                    ? 'text-emerald-700'
                                    : 'text-amber-700'
                              }`}
                            >
                              {d.availability}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {BOOKING_TIME_SLOTS.map((group) => (
                        <div
                          key={group.window}
                          className="border border-slate-200 rounded-lg p-2.5 bg-slate-50/60 space-y-1.5"
                        >
                          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-blue-700" />
                            {group.window}
                          </p>
                          <div className="space-y-1.5">
                            {group.slots.map((slotLabel) => {
                              const selected = timeSlot === slotLabel;
                              return (
                                <button
                                  key={slotLabel}
                                  type="button"
                                  onClick={() => setTimeSlot(slotLabel)}
                                  className={`w-full px-2.5 py-2 rounded-md border text-left text-[11px] font-mono font-semibold transition-colors tabular-nums ${
                                    selected
                                      ? 'border-blue-700 bg-blue-700 text-white'
                                      : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                                  }`}
                                >
                                  {slotLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: Contact Details + Price Breakdown */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                      3. Service Location & Contact
                    </h3>
                    <div className="space-y-2.5 text-xs">
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">Full Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Ananya Deshmukh"
                          value={bkName}
                          onChange={(e) => setBkName(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block font-medium text-slate-700 mb-1">Phone *</label>
                          <input
                            type="tel"
                            required
                            placeholder="+91 98230 00000"
                            value={bkPhone}
                            onChange={(e) => setBkPhone(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block font-medium text-slate-700 mb-1">City *</label>
                          <select
                            aria-label="Service city"
                            value={bkCity}
                            onChange={(e) => setBkCity(e.target.value)}
                            className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                          >
                            {cities.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Flat / Street / Landmark *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Flat 402, Green Park Residency, Baner"
                          value={bkAddress}
                          onChange={(e) => setBkAddress(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Notes (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Call at gate / bring ladder"
                          value={bkNotes}
                          onChange={(e) => setBkNotes(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block font-medium text-slate-700 mb-1.5">
                          Payment Preference
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setPaymentMode('pay_after_service')}
                            className={`px-3 py-2 rounded-lg border text-xs font-semibold ${
                              paymentMode === 'pay_after_service'
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-slate-200 bg-white text-slate-700'
                            }`}
                          >
                            Pay After Service
                          </button>
                          <button
                            type="button"
                            onClick={() => setPaymentMode('upi_online')}
                            className={`px-3 py-2 rounded-lg border text-xs font-semibold ${
                              paymentMode === 'upi_online'
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-slate-200 bg-white text-slate-700'
                            }`}
                          >
                            UPI Online
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Live Itemized Bill */}
                  <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span>
                        Base Package × {quantity}
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatInr(pricing.baseAmountInr)}
                      </span>
                    </div>
                    {pricing.addOnsAmountInr > 0 && (
                      <div className="flex items-center justify-between text-slate-600">
                        <span>Add-ons ({pricing.selectedAddOnLabels.length})</span>
                        <span className="font-mono tabular-nums">
                          {formatInr(pricing.addOnsAmountInr)}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Taxes & GST ({gstPercent}%)</span>
                      <span className="font-mono tabular-nums">{formatInr(pricing.gstInr)}</span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm font-bold text-slate-900">
                      <span>Estimated Total</span>
                      <span className="font-mono tabular-nums" data-testid="booking-total-price">
                        {pricing.totalAmountInr === 0 ? 'FREE' : formatInr(pricing.totalAmountInr)}
                      </span>
                    </div>

                    {bkError && <p className="text-xs font-medium text-red-700 pt-1">{bkError}</p>}

                    <button
                      type="submit"
                      disabled={submittingBk}
                      data-testid="confirm-booking-btn"
                      className="w-full mt-2 py-2.5 px-4 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors disabled:opacity-60"
                    >
                      {submittingBk ? 'Confirming Slot...' : 'Confirm Instant Booking'}
                    </button>
                    <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1 pt-0.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                      Verified KYC professionals · {activePackage.warrantyLabel}
                    </p>
                  </div>
                </div>
              </form>
            )
          ) : submittedQuote ? (
            <div className="space-y-5" data-testid="quote-matches-result">
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-blue-800 uppercase tracking-wide">
                    Quote Request {submittedQuote.quote.quoteCode} Active
                  </p>
                  <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                    Matched {submittedQuote.matchedBusinesses.length} Verified Local Experts in{' '}
                    {submittedQuote.quote.city}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Average response under 15 minutes · Scope: {submittedQuote.quote.propertyOrScope}{' '}
                    · Budget: {submittedQuote.quote.budgetBand}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedQuote(null);
                    setQuoteStep(1);
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-blue-800 bg-white border border-blue-300 rounded-lg hover:bg-blue-50 shrink-0"
                >
                  New Quote Request
                </button>
              </div>

              {submittedQuote.matchedBusinesses.length === 0 ? (
                <div className="p-6 border border-slate-200 rounded-xl text-center text-sm text-slate-600">
                  Our local concierge team has logged your requirement and will connect verified
                  partners in {submittedQuote.quote.city} shortly.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {submittedQuote.matchedBusinesses.map((biz) => {
                    const rating = computeBusinessRating(biz);
                    return (
                      <div
                        key={biz.id}
                        className="border border-slate-200 rounded-xl p-4 bg-white flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-blue-700 truncate">
                              {biz.subCategory}
                            </span>
                            {biz.verified && (
                              <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-700 shrink-0">
                                <BadgeCheck className="w-3.5 h-3.5" />
                                Verified
                              </span>
                            )}
                          </div>
                          <h4 className="font-display text-sm font-bold text-slate-900">
                            {biz.businessName}
                          </h4>
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            {biz.city}, {biz.state}
                          </p>
                          <p className="text-xs text-slate-700 flex items-center gap-1.5 tabular-nums">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                            <span className="font-semibold">{rating.average.toFixed(1)}</span>
                            <span className="text-slate-400">({rating.count} reviews)</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                          <a
                            href={`tel:${biz.mobile}`}
                            className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            Call
                          </a>
                          <a
                            href={buildWhatsAppUrl(
                              biz.whatsappNo || biz.mobile,
                              `Hello ${biz.businessName}, I submitted Quote ${submittedQuote.quote.quoteCode} on BazaarGrid for ${submittedQuote.quote.subService} (${submittedQuote.quote.propertyOrScope}, ${submittedQuote.quote.budgetBand}).`,
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            WhatsApp
                          </a>
                          {onOpenWebsite && biz.websiteEnabled && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenWebsite(biz);
                              }}
                              className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-50"
                            >
                              <Globe className="w-3.5 h-3.5" />
                              View Business Website
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleQuoteSubmit} className="max-w-2xl mx-auto space-y-6">
              {/* Step Indicator */}
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Get Free Quotes from Top Verified Local Experts
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Answer 3 quick questions — compare up to 3 KYC-verified providers with zero spam.
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-blue-700 shrink-0 tabular-nums">
                  Step {quoteStep} / 3
                </span>
              </div>

              {quoteStep === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      Select Service Category
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {categoryNames.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setQCategory(cat);
                            setQSubService(CATEGORY_TREE[cat]?.[0] || 'General');
                          }}
                          className={`text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                            qCategory === cat
                              ? 'border-blue-700 bg-blue-50 text-blue-950'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Specific Service Needed
                    </label>
                    <select
                      aria-label="Specific service"
                      value={qSubService}
                      onChange={(e) => setQSubService(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                    >
                      {subServices.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => setQuoteStep(2)}
                      data-testid="quote-next-1"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-xl hover:bg-blue-800"
                    >
                      Continue to Scope & Budget
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {quoteStep === 2 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Property / Project Scope
                      </label>
                      <select
                        aria-label="Project scope"
                        value={qScope}
                        onChange={(e) => setQScope(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                      >
                        {SCOPE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Estimated Budget Band
                      </label>
                      <select
                        aria-label="Estimated budget"
                        value={qBudget}
                        onChange={(e) => setQBudget(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                      >
                        {BUDGET_BANDS.map((band) => (
                          <option key={band} value={band}>
                            {band}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        How Soon Do You Need This?
                      </label>
                      <select
                        aria-label="Urgency"
                        value={qUrgency}
                        onChange={(e) => setQUrgency(e.target.value as QuoteUrgency)}
                        className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                      >
                        {URGENCY_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        City *
                      </label>
                      <select
                        aria-label="City"
                        value={qCity}
                        onChange={(e) => setQCity(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                      >
                        {cities.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Locality / Pin Code (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Wakad, Kothrud, Dharampeth, Gangapur Road"
                      value={qLocality}
                      onChange={(e) => setQLocality(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setQuoteStep(1)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuoteStep(3)}
                      data-testid="quote-next-2"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-xl hover:bg-blue-800"
                    >
                      Continue to Contact
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {quoteStep === 3 && (
                <div className="space-y-4">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex flex-wrap gap-x-4 gap-y-1">
                    <span>
                      <strong>Service:</strong> {qSubService} ({qCategory})
                    </span>
                    <span>
                      <strong>Scope:</strong> {qScope}
                    </span>
                    <span>
                      <strong>Budget:</strong> {qBudget}
                    </span>
                    <span>
                      <strong>City:</strong> {qCity}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Your Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Rohan Joshi"
                        value={qName}
                        onChange={(e) => setQName(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Mobile / WhatsApp Number *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="+91 98230 00000"
                        value={qPhone}
                        onChange={(e) => setQPhone(e.target.value)}
                        className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Brief Requirement Details
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Share size, preferred brands, or timing so providers send accurate quotes..."
                      value={qRequirements}
                      onChange={(e) => setQRequirements(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
                    />
                  </div>

                  {quoteError && <p className="text-xs font-medium text-red-700">{quoteError}</p>}

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setQuoteStep(2)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={submittingQuote}
                      data-testid="submit-quote-btn"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-xl hover:bg-blue-800 disabled:opacity-60"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {submittingQuote ? 'Matching Verified Experts...' : 'Match Verified Experts Now'}
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
