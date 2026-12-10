import type {
  AdPackageDefinition,
  BillingCycle,
  BillingItemType,
  BillingOrder,
  CouponCode,
  CreditPackDefinition,
  PlanTier,
  WhiteLabelPackageDefinition,
} from '../types/directory.ts';
import { PLAN_DEFINITIONS } from '../data/seedData.ts';

export const CREDIT_PACKS: CreditPackDefinition[] = [
  {
    id: 'credits_500',
    name: 'Starter 500 Credits',
    credits: 500,
    priceInr: 399,
    tagline: '₹0.80 / reminder · WhatsApp & SMS API',
  },
  {
    id: 'credits_2000',
    name: 'Growth 2,000 Credits',
    credits: 2000,
    priceInr: 1299,
    tagline: '₹0.65 / reminder · Best for active clinics & dealers',
    popular: true,
  },
  {
    id: 'credits_5000',
    name: 'Scale 5,000 Credits',
    credits: 5000,
    priceInr: 2799,
    tagline: '₹0.56 / reminder · High-volume AMC & renewal alerts',
  },
  {
    id: 'credits_15000',
    name: 'Agency 15,000 Credits',
    credits: 15000,
    priceInr: 6999,
    tagline: '₹0.47 / reminder · Reseller & franchise bundle',
  },
];

export const AD_PACKAGES: AdPackageDefinition[] = [
  {
    id: 'ad_spotlight_7d',
    name: '7-Day Directory Spotlight Ad',
    placement: 'directory_spotlight',
    durationDays: 7,
    priceInr: 999,
    description: 'Featured sponsor card directly inside the Online Directory feed with click tracking.',
  },
  {
    id: 'ad_banner_30d',
    name: '30-Day Top Banner Placement',
    placement: 'top_banner',
    durationDays: 30,
    priceInr: 2999,
    description: 'High-visibility top banner across all directory searches with custom CTA button.',
  },
];

export const WHITE_LABEL_PACKAGES: WhiteLabelPackageDefinition[] = [
  {
    id: 'wl_city_franchise',
    name: 'City White-Label Franchise License',
    priceInr: 19999,
    validityDays: 365,
    includedCredits: 10000,
    description:
      'Your own branded directory domain, Android & iOS WebView wrapper config, 5-role admin panel, and 10,000 WhatsApp credits.',
  },
];

export interface ResolvedCatalogItem {
  itemType: BillingItemType;
  itemId: string;
  itemName: string;
  billingCycle: BillingCycle;
  subtotalInr: number;
  planTier?: PlanTier;
  creditsIncluded?: number;
  adPlacement?: 'top_banner' | 'directory_spotlight';
}

export function resolveCatalogItem(
  itemType: BillingItemType,
  itemId: string,
  billingCycle: BillingCycle = 'yearly',
): ResolvedCatalogItem | null {
  if (itemType === 'plan') {
    const plan = PLAN_DEFINITIONS.find(
      (p) => p.key === itemId || p.tier.toLowerCase() === itemId.toLowerCase(),
    );
    if (!plan) return null;
    const cycle: BillingCycle = billingCycle === 'monthly' ? 'monthly' : 'yearly';
    const price = cycle === 'monthly' ? plan.monthlyPriceInr : plan.yearlyPriceInr;
    return {
      itemType: 'plan',
      itemId: plan.key,
      itemName: `${plan.tier} Plan (${cycle === 'monthly' ? 'Monthly' : 'Annual'})`,
      billingCycle: cycle,
      subtotalInr: price,
      planTier: plan.tier,
      creditsIncluded: plan.whatsappCredits,
    };
  }

  if (itemType === 'whatsapp_credits') {
    const pack = CREDIT_PACKS.find((c) => c.id === itemId);
    if (!pack) return null;
    return {
      itemType: 'whatsapp_credits',
      itemId: pack.id,
      itemName: pack.name,
      billingCycle: 'one_time',
      subtotalInr: pack.priceInr,
      creditsIncluded: pack.credits,
    };
  }

  if (itemType === 'sponsored_ad') {
    const pkg = AD_PACKAGES.find((a) => a.id === itemId);
    if (!pkg) return null;
    return {
      itemType: 'sponsored_ad',
      itemId: pkg.id,
      itemName: pkg.name,
      billingCycle: 'one_time',
      subtotalInr: pkg.priceInr,
      adPlacement: pkg.placement,
    };
  }

  if (itemType === 'white_label') {
    const pkg = WHITE_LABEL_PACKAGES.find((w) => w.id === itemId);
    if (!pkg) return null;
    return {
      itemType: 'white_label',
      itemId: pkg.id,
      itemName: pkg.name,
      billingCycle: 'yearly',
      subtotalInr: pkg.priceInr,
      creditsIncluded: pkg.includedCredits,
    };
  }

  return null;
}

export interface OrderQuote {
  subtotalInr: number;
  discountInr: number;
  taxableInr: number;
  gstPercent: number;
  gstInr: number;
  totalInr: number;
  couponCode?: string;
  couponApplied: boolean;
  couponMessage?: string;
}

export function calculateOrderQuote(params: {
  subtotalInr: number;
  gstPercent: number;
  coupon?: CouponCode | null;
  requestedCouponCode?: string;
}): OrderQuote {
  const subtotal = Math.max(0, Math.round(params.subtotalInr));
  const safeGstPercent = Math.max(0, Math.min(28, Number(params.gstPercent) || 0));
  let discount = 0;
  let couponApplied = false;
  let couponCode: string | undefined;
  let couponMessage: string | undefined;

  const trimmedReq = params.requestedCouponCode?.trim().toUpperCase();
  if (trimmedReq) {
    if (!params.coupon) {
      couponMessage = `Coupon "${trimmedReq}" was not found.`;
    } else if (!params.coupon.active) {
      couponMessage = `Coupon "${params.coupon.code}" is currently paused.`;
    } else if (params.coupon.maxUses > 0 && params.coupon.usedCount >= params.coupon.maxUses) {
      couponMessage = `Coupon "${params.coupon.code}" has reached its redemption limit.`;
    } else if (subtotal < params.coupon.minOrderInr) {
      couponMessage = `Minimum order ₹${params.coupon.minOrderInr.toLocaleString('en-IN')} required for ${params.coupon.code}.`;
    } else {
      if (params.coupon.discountType === 'percent') {
        discount = Math.round((subtotal * Math.min(90, Math.max(1, params.coupon.value))) / 100);
      } else {
        discount = Math.min(subtotal, Math.max(0, Math.round(params.coupon.value)));
      }
      couponApplied = discount > 0;
      couponCode = params.coupon.code;
      couponMessage = `Applied ${params.coupon.code} (-₹${discount.toLocaleString('en-IN')})`;
    }
  }

  const taxable = Math.max(0, subtotal - discount);
  const gst = Math.round((taxable * safeGstPercent) / 100);
  const total = taxable + gst;

  return {
    subtotalInr: subtotal,
    discountInr: discount,
    taxableInr: taxable,
    gstPercent: safeGstPercent,
    gstInr: gst,
    totalInr: total,
    couponCode,
    couponApplied,
    couponMessage,
  };
}

export function isValidUpiId(upiId: string): boolean {
  const cleaned = upiId.trim();
  return /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9]{2,32}$/.test(cleaned);
}

export function buildUpiPaymentUri(params: {
  upiId: string;
  payeeName: string;
  amountInr: number;
  note: string;
  txnRef?: string;
}): string {
  const safeUpi = isValidUpiId(params.upiId) ? params.upiId.trim() : 'owner@upi';
  const safePayee = params.payeeName.trim().slice(0, 60) || 'BazaarGrid SaaS';
  const safeAmount = Math.max(1, Math.round(params.amountInr));
  const safeNote = params.note.replace(/[\r\n]+/g, ' ').trim().slice(0, 64) || 'SaaS Order';

  const query = new URLSearchParams({
    pa: safeUpi,
    pn: safePayee,
    am: safeAmount.toFixed(2),
    cu: 'INR',
    tn: safeNote,
  });
  if (params.txnRef) {
    query.set('tr', params.txnRef.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32));
  }
  return `upi://pay?${query.toString()}`;
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export interface RevenueMetrics {
  totalCollectedInr: number;
  pendingVerificationInr: number;
  pendingCount: number;
  paidOrdersCount: number;
  refundedInr: number;
  refundedCount: number;
  estimatedArrInr: number;
  estimatedMrrInr: number;
  byStream: {
    stream: BillingItemType;
    label: string;
    totalInr: number;
    orders: number;
  }[];
}

const STREAM_LABELS: Record<BillingItemType, string> = {
  plan: 'Plan Subscriptions',
  whatsapp_credits: 'WhatsApp & SMS Credits',
  sponsored_ad: 'Sponsored Ad Slots',
  white_label: 'White-Label Franchises',
};

export function computeRevenueMetrics(orders: BillingOrder[]): RevenueMetrics {
  let totalCollectedInr = 0;
  let pendingVerificationInr = 0;
  let pendingCount = 0;
  let paidOrdersCount = 0;
  let refundedInr = 0;
  let refundedCount = 0;
  let estimatedArrInr = 0;

  const streamMap: Record<BillingItemType, { totalInr: number; orders: number }> = {
    plan: { totalInr: 0, orders: 0 },
    whatsapp_credits: { totalInr: 0, orders: 0 },
    sponsored_ad: { totalInr: 0, orders: 0 },
    white_label: { totalInr: 0, orders: 0 },
  };

  for (const order of orders) {
    if (order.status === 'paid') {
      totalCollectedInr += order.totalInr;
      paidOrdersCount += 1;
      streamMap[order.itemType].totalInr += order.totalInr;
      streamMap[order.itemType].orders += 1;
      if (order.itemType === 'plan' || order.itemType === 'white_label') {
        estimatedArrInr +=
          order.billingCycle === 'monthly' ? order.taxableInr * 12 : order.taxableInr;
      }
    } else if (order.status === 'pending_verification') {
      pendingVerificationInr += order.totalInr;
      pendingCount += 1;
    } else if (order.status === 'refunded') {
      refundedInr += order.totalInr;
      refundedCount += 1;
    }
  }

  const byStream = (Object.keys(streamMap) as BillingItemType[])
    .map((stream) => ({
      stream,
      label: STREAM_LABELS[stream],
      totalInr: streamMap[stream].totalInr,
      orders: streamMap[stream].orders,
    }))
    .sort((a, b) => b.totalInr - a.totalInr);

  return {
    totalCollectedInr,
    pendingVerificationInr,
    pendingCount,
    paidOrdersCount,
    refundedInr,
    refundedCount,
    estimatedArrInr,
    estimatedMrrInr: Math.round(estimatedArrInr / 12),
    byStream,
  };
}

function escapeCsvCell(value: string | number | undefined): string {
  const raw = String(value ?? '');
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildOrdersCsv(orders: BillingOrder[]): string {
  const headers = [
    'Invoice Number',
    'Date',
    'Buyer Name',
    'Buyer Phone',
    'Buyer Email',
    'Stream',
    'Item Name',
    'Payment Method',
    'UTR / Ref',
    'Subtotal (INR)',
    'Discount (INR)',
    'Coupon',
    'Taxable (INR)',
    'GST (INR)',
    'Total (INR)',
    'Status',
  ];
  const rows = orders.map((o) =>
    [
      o.invoiceNumber,
      o.createdAt.slice(0, 10),
      o.buyerName,
      o.buyerPhone,
      o.buyerEmail || '',
      STREAM_LABELS[o.itemType],
      o.itemName,
      o.paymentMethod,
      o.paymentReference || '',
      o.subtotalInr,
      o.discountInr,
      o.couponCode || '',
      o.taxableInr,
      o.gstInr,
      o.totalInr,
      o.status,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}
