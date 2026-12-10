import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Building2,
  Check,
  Copy,
  CreditCard,
  QrCode,
  ShieldCheck,
  Tag,
  X,
} from 'lucide-react';
import type {
  AdCampaign,
  BillingCycle,
  BillingItemType,
  BillingOrder,
  CouponCode,
  LicenseKey,
  MonetizationSettings,
  PaymentMethod,
  UserProfile,
} from '../types/directory';
import {
  buildUpiPaymentUri,
  calculateOrderQuote,
  formatInr,
  resolveCatalogItem,
  type OrderQuote,
} from '../utils/billing';
import { api } from '../lib/api';

export interface CheckoutSelection {
  itemType: BillingItemType;
  itemId: string;
  billingCycle: BillingCycle;
}

interface CheckoutModalProps {
  selection: CheckoutSelection;
  settings: MonetizationSettings;
  coupons: CouponCode[];
  userProfile: UserProfile;
  onClose: () => void;
  onCompleted: (result: {
    order: BillingOrder;
    userProfile?: UserProfile;
    ads?: AdCampaign[];
    licenseKeys?: LicenseKey[];
    coupons?: CouponCode[];
  }) => void;
}

export function CheckoutModal({
  selection,
  settings,
  coupons,
  userProfile,
  onClose,
  onCompleted,
}: CheckoutModalProps) {
  const catalogItem = resolveCatalogItem(
    selection.itemType,
    selection.itemId,
    selection.billingCycle,
  );

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi_qr');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [quote, setQuote] = useState<OrderQuote>(() =>
    calculateOrderQuote({
      subtotalInr: catalogItem?.subtotalInr || 0,
      gstPercent: settings.gstPercent,
    }),
  );
  const [upiQrSvg, setUpiQrSvg] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [buyerName, setBuyerName] = useState(userProfile.displayName || '');
  const [buyerPhone, setBuyerPhone] = useState(userProfile.phone || '');
  const [buyerEmail, setBuyerEmail] = useState(userProfile.email || '');
  const [paymentRef, setPaymentRef] = useState('');
  const [adTitle, setAdTitle] = useState('');
  const [adSubtitle, setAdSubtitle] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  useEffect(() => {
    if (!catalogItem) return;
    const upiUri = buildUpiPaymentUri({
      upiId: settings.upiId,
      payeeName: settings.upiPayeeName,
      amountInr: quote.totalInr,
      note: catalogItem.itemName,
    });
    let active = true;
    QRCode.toString(upiUri, {
      type: 'svg',
      width: 180,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((svg) => {
        if (active) setUpiQrSvg(svg);
      })
      .catch(() => {
        if (active) setUpiQrSvg('');
      });
    return () => {
      active = false;
    };
  }, [catalogItem, quote.totalInr, settings.upiId, settings.upiPayeeName]);

  if (!catalogItem) return null;

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    setError('');
    try {
      const res = await api.quoteCheckout({
        itemType: selection.itemType,
        itemId: selection.itemId,
        billingCycle: selection.billingCycle,
        couponCode: code,
      });
      setQuote(res.quote);
      setAppliedCoupon(res.quote.couponApplied ? res.quote.couponCode || '' : '');
    } catch {
      const localCoupon = coupons.find((c) => c.code.toUpperCase() === code) || null;
      const next = calculateOrderQuote({
        subtotalInr: catalogItem.subtotalInr,
        gstPercent: settings.gstPercent,
        coupon: localCoupon,
        requestedCouponCode: code,
      });
      setQuote(next);
      setAppliedCoupon(next.couponApplied ? next.couponCode || '' : '');
    }
  };

  const handleCopyUpi = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(settings.upiId).catch(() => {});
    }
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (buyerName.trim().length < 2 || buyerPhone.replace(/\D/g, '').length < 7) {
      setError('Enter your name and valid mobile number.');
      return;
    }
    if (
      quote.totalInr > 0 &&
      (paymentMethod === 'upi_qr' || paymentMethod === 'bank_transfer') &&
      paymentRef.trim().length < 6
    ) {
      setError('Enter your 12-digit UPI UTR or bank transaction reference to submit for verification.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createCheckoutOrder({
        itemType: selection.itemType,
        itemId: selection.itemId,
        billingCycle: selection.billingCycle,
        couponCode: appliedCoupon || undefined,
        paymentMethod,
        paymentReference: paymentRef.trim() || undefined,
        buyerName: buyerName.trim(),
        buyerPhone: buyerPhone.trim(),
        buyerEmail: buyerEmail.trim() || undefined,
        adTitle: selection.itemType === 'sponsored_ad' ? adTitle.trim() : undefined,
        adSubtitle: selection.itemType === 'sponsored_ad' ? adSubtitle.trim() : undefined,
      });
      onCompleted({
        order: res.order,
        userProfile: res.userProfile,
        ads: res.ads,
        licenseKeys: res.licenseKeys,
        coupons: res.coupons,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed. Please check details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl animate-scale-in">
        <div className="sticky top-0 z-10 bg-slate-950 text-white px-6 py-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-emerald-400 font-medium flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Server-Verified GST Checkout · {settings.businessLegalName}
            </p>
            <h2 id="checkout-modal-title" className="font-display text-base font-bold truncate mt-0.5">
              {catalogItem.itemName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Price Summary & Promo Code */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-7 space-y-3">
              <p className="text-xs font-semibold text-slate-900">Buyer & Billing Details</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  aria-label="Buyer or business name"
                  placeholder="Your Name / Business Name *"
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="tel"
                  required
                  aria-label="Buyer phone"
                  placeholder="Mobile / WhatsApp No. *"
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <input
                type="email"
                aria-label="Buyer email for invoice"
                placeholder="Email for GST Invoice (optional)"
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />

              {selection.itemType === 'sponsored_ad' && (
                <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-lg space-y-2.5">
                  <p className="text-xs font-semibold text-blue-950">Ad Banner Copy (Published Automatically)</p>
                  <input
                    type="text"
                    required
                    placeholder="Ad Headline (e.g. Festive 20% Off Rooftop Solar) *"
                    value={adTitle}
                    onChange={(e) => setAdTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-blue-200 rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Short Ad Description *"
                    value={adSubtitle}
                    onChange={(e) => setAdSubtitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-blue-200 rounded-lg"
                  />
                </div>
              )}

              {/* Coupon Input */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-blue-700" />
                  Promo / Discount Code (try LAUNCH20 or FIRST500)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    aria-label="Promo coupon code"
                    placeholder="Enter coupon code"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    className="flex-1 px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-900 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200"
                  >
                    Apply
                  </button>
                </div>
                {quote.couponMessage && (
                  <p
                    className={`text-xs font-medium ${
                      quote.couponApplied ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {quote.couponMessage}
                  </p>
                )}
              </div>
            </div>

            {/* Order Totals Card */}
            <div className="md:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs h-fit">
              <p className="font-semibold text-slate-900 text-sm border-b border-slate-200 pb-2">
                Order Summary
              </p>
              <div className="flex justify-between text-slate-600">
                <span>Base Price</span>
                <span className="font-mono tabular-nums">{formatInr(quote.subtotalInr)}</span>
              </div>
              {quote.discountInr > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Coupon ({quote.couponCode})</span>
                  <span className="font-mono tabular-nums">-{formatInr(quote.discountInr)}</span>
                </div>
              )}
              {quote.gstPercent > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>GST ({quote.gstPercent}%)</span>
                  <span className="font-mono tabular-nums">{formatInr(quote.gstInr)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-slate-900 border-t border-slate-200 pt-2">
                <span>Total Payable</span>
                <span className="font-mono tabular-nums" data-testid="checkout-total-amount">
                  {formatInr(quote.totalInr)}
                </span>
              </div>
              {catalogItem.creditsIncluded ? (
                <p className="text-[11px] text-emerald-700 pt-1">
                  Includes +{catalogItem.creditsIncluded.toLocaleString('en-IN')} WhatsApp API credits
                </p>
              ) : null}
            </div>
          </div>

          {/* Payment Method Selector */}
          {quote.totalInr > 0 && (
            <div className="space-y-4 border-t border-slate-200 pt-4">
              <p className="text-xs font-semibold text-slate-900">Choose Payment Method</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(
                  [
                    ['upi_qr', 'Direct UPI QR (0% Fee)', <QrCode key="u" className="w-4 h-4" />],
                    ['bank_transfer', 'Bank NEFT / IMPS', <Building2 key="b" className="w-4 h-4" />],
                    ['online_card', 'Instant Card / Online', <CreditCard key="c" className="w-4 h-4" />],
                  ] as const
                ).map(([method, label, icon]) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(method);
                      setError('');
                    }}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded-lg border transition-colors ${
                      paymentMethod === method
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {icon}
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {paymentMethod === 'upi_qr' && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-5 flex flex-col items-center bg-white border border-slate-200 rounded-lg p-3">
                    {upiQrSvg ? (
                      <div
                        className="w-36 h-36 [&>svg]:w-full [&>svg]:h-full"
                        data-testid="checkout-upi-qr"
                        dangerouslySetInnerHTML={{ __html: upiQrSvg }}
                      />
                    ) : (
                      <div className="w-36 h-36 bg-slate-100 rounded animate-pulse" />
                    )}
                    <p className="text-[11px] text-slate-500 mt-1.5">
                      Scan with GPay, PhonePe, Paytm
                    </p>
                  </div>
                  <div className="sm:col-span-7 space-y-2.5 text-xs">
                    <p className="font-semibold text-slate-900">
                      Pay {formatInr(quote.totalInr)} directly to {settings.upiPayeeName}
                    </p>
                    <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
                      <span className="font-mono text-slate-800 truncate">{settings.upiId}</span>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="inline-flex items-center gap-1 text-blue-700 font-semibold shrink-0 hover:underline"
                      >
                        {copiedUpi ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedUpi ? 'Copied' : 'Copy UPI'}
                      </button>
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Enter 12-Digit UPI UTR / Reference No. *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. UTR634219884512"
                        value={paymentRef}
                        onChange={(e) => setPaymentRef(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'bank_transfer' && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-white border border-slate-200 rounded-lg p-3">
                    <div>
                      <p className="text-slate-500">Account Name</p>
                      <p className="font-semibold text-slate-900">{settings.bankAccountName}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Account Number</p>
                      <p className="font-mono font-semibold text-slate-900">
                        {settings.bankAccountNumber}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">IFSC Code</p>
                      <p className="font-mono font-semibold text-slate-900">{settings.bankIfsc}</p>
                    </div>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      NEFT / IMPS Transaction Reference *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. NEFT261208001922"
                      value={paymentRef}
                      onChange={(e) => setPaymentRef(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              )}

              {paymentMethod === 'online_card' && (
                <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs text-emerald-950 space-y-1">
                  <p className="font-semibold">Instant Activation Checkout (Built-In Sandbox)</p>
                  <p>
                    Completes immediately, unlocks your plan/credits/ad right away, and generates an
                    official GST invoice. Connect live Razorpay or Stripe keys later whenever ready.
                  </p>
                </div>
              )}
            </div>
          )}

          {error && <p className="text-xs font-medium text-red-700">{error}</p>}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50"
            >
              {submitting
                ? 'Processing...'
                : quote.totalInr === 0
                  ? 'Activate Free Plan'
                  : paymentMethod === 'online_card'
                    ? `Pay ${formatInr(quote.totalInr)} & Activate Now`
                    : `Submit ${formatInr(quote.totalInr)} Payment for Verification`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
