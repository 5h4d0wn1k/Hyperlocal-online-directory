import type {
  BillingOrder,
  BusinessListing,
  DeviceCategory,
  ReferralPartner,
  TrafficVisitLog,
} from '../types/directory';

export interface ListingHealthCheckItem {
  id: string;
  label: string;
  points: number;
  done: boolean;
  actionHint: string;
}

export interface ListingHealthResult {
  score: number;
  grade: 'Excellent' | 'Good' | 'Needs Boost';
  checklist: ListingHealthCheckItem[];
  nextBestAction: string;
}

export interface CampaignUrlParams {
  source: string;
  medium: string;
  campaign: string;
  referralCode?: string;
  view?: string;
}

export interface GrowthFunnelSummary {
  totalVisits: number;
  totalReferralClicks: number;
  totalReferralConversions: number;
  conversionRatePercent: number;
  totalCommissionOwedInr: number;
  deviceBreakdown: Record<DeviceCategory, number>;
  topSources: { source: string; visits: number }[];
  avgListingHealth: number;
}

export interface MarketingTemplate {
  id: string;
  title: string;
  audience: string;
  language: 'English' | 'Hindi' | 'Marathi';
  channel: 'WhatsApp' | 'SMS' | 'Social';
  body: string;
}

export function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function generateReferralCode(partnerName: string, suffix?: string): string {
  const stem = partnerName
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
  const cleanStem = stem || 'PARTNER';
  const tail =
    suffix?.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) ||
    String(Math.floor(100 + Math.random() * 900));
  return `BG-${cleanStem}${tail}`;
}

export function computeListingHealthScore(biz: BusinessListing): ListingHealthResult {
  const checklist: ListingHealthCheckItem[] = [
    {
      id: 'kyc',
      label: 'KYC Verified & Trusted Stamp',
      points: 25,
      done: Boolean(biz.verified),
      actionHint: 'Submit GST/Udyam KYC to earn the Verified stamp (+25 pts)',
    },
    {
      id: 'microsite',
      label: 'Live One-Page Website & Domain',
      points: 20,
      done: Boolean(biz.websiteEnabled && biz.customDomain?.trim()),
      actionHint: 'Enable your one-page microsite & custom domain (+20 pts)',
    },
    {
      id: 'contact',
      label: 'Direct Call & WhatsApp Enabled',
      points: 15,
      done: Boolean(biz.mobile?.trim() && biz.whatsappNo?.trim()),
      actionHint: 'Add both Call and WhatsApp numbers for instant leads (+15 pts)',
    },
    {
      id: 'media',
      label: 'Cover Photo & Rich Gallery',
      points: 15,
      done: Boolean(biz.bigPhotoUrl?.trim() && (biz.photos?.length || 0) >= 2),
      actionHint: 'Upload at least 2 gallery photos to boost clicks (+15 pts)',
    },
    {
      id: 'services',
      label: 'Detailed Services & Open Hours',
      points: 15,
      done: Boolean((biz.services?.length || 0) >= 3 && biz.openTime && biz.closeTime),
      actionHint: 'List 3+ services and opening hours (+15 pts)',
    },
    {
      id: 'reviews',
      label: 'Verified Customer Reviews',
      points: 10,
      done: Boolean((biz.reviews?.length || 0) >= 1),
      actionHint: 'Share your Shop QR Standee to collect your first review (+10 pts)',
    },
  ];

  const score = checklist.reduce((sum, item) => sum + (item.done ? item.points : 0), 0);
  const grade: ListingHealthResult['grade'] =
    score >= 85 ? 'Excellent' : score >= 60 ? 'Good' : 'Needs Boost';
  const firstPending = checklist.find((item) => !item.done);

  return {
    score,
    grade,
    checklist,
    nextBestAction: firstPending
      ? firstPending.actionHint
      : '100% optimized! Share your QR standee & boost placement with Sponsored Ads.',
  };
}

export function buildTrackedCampaignUrl(baseOrigin: string, params: CampaignUrlParams): string {
  const safeBase = baseOrigin.trim().replace(/\/+$/, '') || 'https://bazaargrid.in';
  let url: URL;
  try {
    url = new URL(safeBase);
  } catch {
    url = new URL('https://bazaargrid.in');
  }

  const slug = (v: string) =>
    v
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48);

  if (params.view && params.view !== 'directory') {
    url.searchParams.set('view', slug(params.view));
  }
  if (params.source.trim()) {
    url.searchParams.set('utm_source', slug(params.source));
  }
  if (params.medium.trim()) {
    url.searchParams.set('utm_medium', slug(params.medium));
  }
  if (params.campaign.trim()) {
    url.searchParams.set('utm_campaign', slug(params.campaign));
  }
  if (params.referralCode?.trim()) {
    url.searchParams.set(
      'ref',
      params.referralCode
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '')
        .slice(0, 24),
    );
  }

  return url.toString();
}

export function detectDeviceCategory(userAgent: string, viewportWidth: number): DeviceCategory {
  const ua = (userAgent || '').toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobi))/i.test(ua)) {
    return 'tablet';
  }
  if (/mobi|iphone|ipod|android.*mobile|windows phone/i.test(ua)) {
    return 'mobile';
  }
  if (viewportWidth > 0 && viewportWidth < 640) return 'mobile';
  if (viewportWidth >= 640 && viewportWidth < 1024) return 'tablet';
  return 'desktop';
}

export function computeGrowthMetrics(
  referrals: ReferralPartner[],
  trafficLogs: TrafficVisitLog[],
  orders: BillingOrder[],
  businesses: BusinessListing[],
): GrowthFunnelSummary {
  const deviceBreakdown: Record<DeviceCategory, number> = {
    mobile: 0,
    tablet: 0,
    desktop: 0,
  };
  const sourceCounts = new Map<string, number>();

  for (const visit of trafficLogs) {
    deviceBreakdown[visit.device] = (deviceBreakdown[visit.device] || 0) + 1;
    const src = visit.source || 'direct';
    sourceCounts.set(src, (sourceCounts.get(src) || 0) + 1);
  }

  const totalReferralClicks = referrals.reduce((sum, r) => sum + r.clicks, 0);
  const totalReferralConversions = referrals.reduce((sum, r) => sum + r.paidConversions, 0);
  const totalCommissionOwedInr = referrals.reduce((sum, r) => sum + r.earnedCommissionInr, 0);
  const paidOrdersCount = orders.filter((o) => o.status === 'paid').length;
  const totalVisits = trafficLogs.length;

  const conversionRatePercent =
    totalReferralClicks > 0
      ? Math.round((totalReferralConversions / totalReferralClicks) * 1000) / 10
      : totalVisits > 0
        ? Math.round((paidOrdersCount / totalVisits) * 1000) / 10
        : 0;

  const topSources = Array.from(sourceCounts.entries())
    .map(([source, visits]) => ({ source, visits }))
    .sort((a, b) => b.visits - a.visits)
    .slice(0, 5);

  const avgListingHealth =
    businesses.length > 0
      ? Math.round(
          businesses.reduce((sum, b) => sum + computeListingHealthScore(b).score, 0) /
            businesses.length,
        )
      : 0;

  return {
    totalVisits,
    totalReferralClicks,
    totalReferralConversions,
    conversionRatePercent,
    totalCommissionOwedInr,
    deviceBreakdown,
    topSources,
    avgListingHealth,
  };
}

export function buildMarketingTemplates(input: {
  brandName: string;
  portalUrl: string;
  referralCode?: string;
  supportPhone?: string;
}): MarketingTemplate[] {
  const link = input.referralCode
    ? buildTrackedCampaignUrl(input.portalUrl, {
        source: 'whatsapp',
        medium: 'outreach',
        campaign: 'merchant_onboarding',
        referralCode: input.referralCode,
      })
    : input.portalUrl;

  const phoneLine = input.supportPhone ? `Call/WhatsApp: ${input.supportPhone}` : '';

  return [
    {
      id: 'tpl_en_merchant',
      title: 'Local Business Onboarding Pitch',
      audience: 'Shops, Clinics, Contractors & Services',
      language: 'English',
      channel: 'WhatsApp',
      body: `Namaste! List your business on ${input.brandName} and get a Verified KYC badge, direct WhatsApp/Call leads, and your own Category One-Page Website with custom domain.\n\nStart free or unlock Royal/Premium plans here: ${link}\n${phoneLine}`.trim(),
    },
    {
      id: 'tpl_hi_merchant',
      title: 'व्यवसाय लिस्टिंग और वन-पेज वेबसाइट पिच',
      audience: 'स्थानीय दुकानें, क्लिनिक और सेवा प्रदाता',
      language: 'Hindi',
      channel: 'WhatsApp',
      body: `नमस्ते! अपने बिज़नेस को ${input.brandName} पर रजिस्टर करें और पाएं Verified KYC बैज, सीधे Call/WhatsApp ग्राहक और खुद की वन-पेज वेबसाइट।\n\nअभी जुड़ें: ${link}\n${phoneLine}`.trim(),
    },
    {
      id: 'tpl_mr_merchant',
      title: 'स्थानिक व्यवसाय नोंदणी संदेश',
      audience: 'दुकाने, क्लिनिक, रिअल इस्टेट आणि क्लासेस',
      language: 'Marathi',
      channel: 'WhatsApp',
      body: `नमस्कार! तुमचा व्यवसाय ${input.brandName} वर जोडा आणि मिळवा Verified KYC बॅज, थेट Call/WhatsApp ग्राहक आणि स्वतःची वन-पेज वेबसाईट.\n\nआजच नोंदणी करा: ${link}\n${phoneLine}`.trim(),
    },
    {
      id: 'tpl_en_franchise',
      title: 'City Franchise & White-Label Partner Pitch',
      audience: 'Digital Agencies & City Entrepreneurs',
      language: 'English',
      channel: 'Social',
      body: `Launch your own city Business Directory, Jobs, Real Estate & PG portal on Web, Android Play Store & iOS using ${input.brandName} White-Label SaaS. Collect 100% direct UPI revenue from local businesses in your city!\n\nPreview live portal: ${link}`.trim(),
    },
  ];
}

export function buildVerifiedBadgeHtml(input: {
  businessName: string;
  micrositeUrl: string;
  brandName: string;
}): string {
  const safeBiz = escapeHtml(input.businessName);
  const safeBrand = escapeHtml(input.brandName);
  const safeUrl = escapeHtml(input.micrositeUrl);
  return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;font-family:system-ui,sans-serif;font-size:13px;font-weight:600;text-decoration:none;">✓ Verified on ${safeBrand} — ${safeBiz}</a>`;
}
