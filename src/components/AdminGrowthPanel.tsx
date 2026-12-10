import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Link2,
  Megaphone,
  Monitor,
  Plus,
  Send,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import type {
  BillingOrder,
  BusinessListing,
  ReferralPartner,
  TrafficVisitLog,
  WhiteLabelTenant,
} from '../types/directory';
import {
  buildMarketingTemplates,
  buildTrackedCampaignUrl,
  buildVerifiedBadgeHtml,
  computeGrowthMetrics,
  computeListingHealthScore,
} from '../utils/growth';
import { buildBusinessShareUrl } from '../utils/vcard';

interface AdminGrowthPanelProps {
  activeWhiteLabel: WhiteLabelTenant;
  businesses: BusinessListing[];
  billingOrders: BillingOrder[];
  referrals: ReferralPartner[];
  trafficLogs: TrafficVisitLog[];
  onCreateReferral: (payload: {
    partnerName: string;
    partnerPhone: string;
    city: string;
    commissionPercent: number;
    code?: string;
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onToggleReferral: (id: string) => void;
  onDeleteReferral: (id: string) => void;
  onOpenEditBusiness: (biz: BusinessListing) => void;
}

export function AdminGrowthPanel({
  activeWhiteLabel,
  businesses,
  billingOrders,
  referrals,
  trafficLogs,
  onCreateReferral,
  onToggleReferral,
  onDeleteReferral,
  onOpenEditBusiness,
}: AdminGrowthPanelProps) {
  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : `https://${activeWhiteLabel.domain || 'bazaargrid.in'}`;

  const metrics = useMemo(
    () => computeGrowthMetrics(referrals, trafficLogs, billingOrders, businesses),
    [referrals, trafficLogs, billingOrders, businesses],
  );

  // UTM Campaign Builder State
  const [utmView, setUtmView] = useState('directory');
  const [utmSource, setUtmSource] = useState('whatsapp');
  const [utmMedium, setUtmMedium] = useState('broadcast');
  const [utmCampaign, setUtmCampaign] = useState('city_merchant_drive');
  const [utmRef, setUtmRef] = useState(referrals[0]?.code || '');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // New Referral Partner Form State
  const [partnerName, setPartnerName] = useState('');
  const [partnerPhone, setPartnerPhone] = useState('');
  const [partnerCity, setPartnerCity] = useState('');
  const [partnerPct, setPartnerPct] = useState('15');
  const [partnerCode, setPartnerCode] = useState('');
  const [refFeedback, setRefFeedback] = useState('');

  const trackedUrl = useMemo(
    () =>
      buildTrackedCampaignUrl(origin, {
        source: utmSource,
        medium: utmMedium,
        campaign: utmCampaign,
        referralCode: utmRef || undefined,
        view: utmView,
      }),
    [origin, utmSource, utmMedium, utmCampaign, utmRef, utmView],
  );

  const templates = useMemo(
    () =>
      buildMarketingTemplates({
        brandName: activeWhiteLabel.brandName,
        portalUrl: origin,
        referralCode: utmRef || referrals[0]?.code,
        supportPhone: activeWhiteLabel.supportPhone,
      }),
    [activeWhiteLabel.brandName, activeWhiteLabel.supportPhone, origin, utmRef, referrals],
  );

  const healthRows = useMemo(
    () =>
      businesses
        .map((biz) => ({
          biz,
          health: computeListingHealthScore(biz),
        }))
        .sort((a, b) => a.health.score - b.health.score),
    [businesses],
  );

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleAddPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerName.trim()) return;
    setRefFeedback('');
    const res = await onCreateReferral({
      partnerName: partnerName.trim(),
      partnerPhone: partnerPhone.trim(),
      city: partnerCity.trim() || 'All India',
      commissionPercent: Number(partnerPct) || 15,
      code: partnerCode.trim() || undefined,
    });
    if (res.ok) {
      setPartnerName('');
      setPartnerPhone('');
      setPartnerCity('');
      setPartnerCode('');
      setRefFeedback('Referral partner created and live for tracking.');
    } else {
      setRefFeedback(res.error || 'Could not create referral partner.');
    }
  };

  const totalDevices =
    metrics.deviceBreakdown.mobile +
    metrics.deviceBreakdown.tablet +
    metrics.deviceBreakdown.desktop;

  const pct = (count: number) =>
    totalDevices > 0 ? Math.round((count / totalDevices) * 100) : 0;

  return (
    <div className="space-y-6" data-testid="growth-marketing-panel">
      {/* 1. Top Growth KPIs & Device Mix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 min-w-0">
          <p className="text-xs font-medium text-slate-500">Tracked Campaign Visits</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {metrics.totalVisits}
          </p>
          <div className="mt-2.5 flex items-center gap-3 text-[11px] text-slate-600 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <Smartphone className="w-3 h-3 text-blue-700" />
              {pct(metrics.deviceBreakdown.mobile)}% Mobile
            </span>
            <span className="inline-flex items-center gap-1">
              <Tablet className="w-3 h-3 text-indigo-600" />
              {pct(metrics.deviceBreakdown.tablet)}% Tab
            </span>
            <span className="inline-flex items-center gap-1">
              <Monitor className="w-3 h-3 text-slate-700" />
              {pct(metrics.deviceBreakdown.desktop)}% Web
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 min-w-0">
          <p className="text-xs font-medium text-slate-500">Referral Clicks & Conversion</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {metrics.totalReferralClicks}
          </p>
          <p className="text-xs text-emerald-700 font-medium mt-2">
            {metrics.totalReferralConversions} paid conversions ({metrics.conversionRatePercent}%)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 min-w-0">
          <p className="text-xs font-medium text-slate-500">Partner Commission Accrued</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            ₹{metrics.totalCommissionOwedInr.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Across {referrals.filter((r) => r.active).length} active city ambassadors
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 min-w-0">
          <p className="text-xs font-medium text-slate-500">Avg. Listing Health Score</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {metrics.avgListingHealth} / 100
          </p>
          <p className="text-xs text-blue-700 font-medium mt-2">
            Higher score = more Call & WhatsApp leads
          </p>
        </div>
      </div>

      {/* 2. UTM Campaign Link Builder + Top Acquisition Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 min-w-0 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div>
            <p className="text-xs font-semibold text-blue-700 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5" />
              UTM Campaign & Referral Link Generator
            </p>
            <h2 className="font-display text-base font-bold text-slate-900 mt-0.5">
              Build Trackable Marketing Links for Every Channel
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Share these URLs on WhatsApp groups, Instagram bio, Google Business Profile, and
              printed flyers to see which channel brings paying businesses.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Landing Page</label>
              <select
                value={utmView}
                onChange={(e) => setUtmView(e.target.value)}
                className="w-full min-w-0 px-3 py-2 bg-white border border-slate-300 rounded-lg"
              >
                <option value="directory">Public Business Directory</option>
                <option value="plans">Pricing & Monetization Plans</option>
                <option value="jobs">Job Portal</option>
                <option value="real_estate">Real Estate Portal</option>
                <option value="pg_hostel">PG & Hostel Portal</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Traffic Source</label>
              <select
                value={utmSource}
                onChange={(e) => setUtmSource(e.target.value)}
                className="w-full min-w-0 px-3 py-2 bg-white border border-slate-300 rounded-lg"
              >
                <option value="whatsapp">WhatsApp Broadcast</option>
                <option value="instagram">Instagram Bio / Reels</option>
                <option value="google">Google Business / Ads</option>
                <option value="facebook">Facebook Local Groups</option>
                <option value="qr_standee">Shop Counter QR Standee</option>
                <option value="youtube">YouTube Demo Video</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Medium</label>
              <input
                type="text"
                value={utmMedium}
                onChange={(e) => setUtmMedium(e.target.value)}
                placeholder="broadcast / cpc / flyer"
                className="w-full min-w-0 px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Campaign Name</label>
              <input
                type="text"
                value={utmCampaign}
                onChange={(e) => setUtmCampaign(e.target.value)}
                placeholder="nagpur_launch_offer"
                className="w-full min-w-0 px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-700 mb-1">
                Attribute to Affiliate / Referral Partner (Optional)
              </label>
              <select
                value={utmRef}
                onChange={(e) => setUtmRef(e.target.value)}
                className="w-full min-w-0 px-3 py-2 bg-white border border-slate-300 rounded-lg"
              >
                <option value="">None (Direct Platform Campaign)</option>
                {referrals.map((r) => (
                  <option key={r.id} value={r.code}>
                    {r.code} — {r.partnerName} ({r.city})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="p-3.5 bg-slate-950 text-slate-100 rounded-lg font-mono text-xs break-all">
            {trackedUrl}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleCopy('utm_url', trackedUrl)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
            >
              {copiedId === 'utm_url' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copiedId === 'utm_url' ? 'Copied Tracking Link' : 'Copy Tracking Link'}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Discover verified businesses, jobs & properties on ${activeWhiteLabel.brandName}: ${trackedUrl}`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
            >
              <Send className="w-3.5 h-3.5" />
              Share on WhatsApp
            </a>
          </div>
        </div>

        {/* Acquisition Sources & Multi-Device Distribution */}
        <div className="lg:col-span-5 min-w-0 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-700 shrink-0" />
              Top Acquisition Channels & Devices
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Live attribution from incoming UTM links, QR counter scans, and partner referrals.
            </p>
          </div>

          <div className="space-y-3">
            {metrics.topSources.length === 0 ? (
              <p className="text-xs text-slate-500">No tracked visits recorded yet.</p>
            ) : (
              metrics.topSources.map((src) => {
                const share =
                  metrics.totalVisits > 0
                    ? Math.max(8, Math.round((src.visits / metrics.totalVisits) * 100))
                    : 0;
                return (
                  <div key={src.source} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-slate-800 capitalize">
                        {src.source.replace(/_/g, ' ')}
                      </span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {src.visits} visits ({Math.round((src.visits / Math.max(1, metrics.totalVisits)) * 100)}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-700 rounded-full"
                        style={{ width: `${share}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="pt-3 border-t border-slate-200">
            <p className="text-xs font-semibold text-slate-900 mb-2">Recent Tracked Visits</p>
            <div className="space-y-1.5 max-h-40 overflow-y-auto text-[11px]">
              {trafficLogs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 last:border-0"
                >
                  <span className="text-slate-700 truncate">
                    <strong className="font-semibold">{log.source}</strong> · {log.campaign}
                    {log.referralCode ? ` (${log.referralCode})` : ''}
                  </span>
                  <span className="font-mono text-slate-500 uppercase shrink-0">{log.device}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. City Ambassador & Affiliate Referral Engine */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-700 shrink-0" />
              City Ambassadors & Affiliate Referral Program
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Recruit local sales agents, digital agencies, and influencers to onboard shops for a
              commission on every paid plan.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleAddPartner}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-xl p-4"
        >
          <input
            type="text"
            required
            placeholder="Partner / Agency Name *"
            value={partnerName}
            onChange={(e) => setPartnerName(e.target.value)}
            className="w-full min-w-0 px-3 py-2 bg-white border border-slate-300 rounded-lg lg:col-span-2"
          />
          <input
            type="tel"
            placeholder="WhatsApp / Phone"
            value={partnerPhone}
            onChange={(e) => setPartnerPhone(e.target.value)}
            className="w-full min-w-0 px-3 py-2 bg-white border border-slate-300 rounded-lg"
          />
          <input
            type="text"
            placeholder="City (e.g. Indore)"
            value={partnerCity}
            onChange={(e) => setPartnerCity(e.target.value)}
            className="w-full min-w-0 px-3 py-2 bg-white border border-slate-300 rounded-lg"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              max={50}
              value={partnerPct}
              onChange={(e) => setPartnerPct(e.target.value)}
              title="Commission %"
              className="w-20 min-w-0 px-2.5 py-2 bg-white border border-slate-300 rounded-lg font-mono"
            />
            <input
              type="text"
              placeholder="Code (auto)"
              value={partnerCode}
              onChange={(e) => setPartnerCode(e.target.value)}
              className="w-full min-w-0 px-2.5 py-2 bg-white border border-slate-300 rounded-lg font-mono uppercase"
            />
          </div>
          <button
            type="submit"
            data-testid="create-referral-btn"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Partner
          </button>
        </form>

        {refFeedback && <p className="text-xs font-medium text-emerald-700">{refFeedback}</p>}

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
          {referrals.map((partner) => {
            const partnerLink = buildTrackedCampaignUrl(origin, {
              source: 'partner',
              medium: 'referral',
              campaign: partner.city.toLowerCase() || 'city_partner',
              referralCode: partner.code,
            });
            return (
              <div
                key={partner.id}
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{partner.partnerName}</span>
                    <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-blue-50 text-blue-800 border border-blue-200 rounded">
                      {partner.code}
                    </span>
                    <span className="text-xs text-slate-500">
                      {partner.city} · {partner.commissionPercent}% rev-share
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 tabular-nums">
                    {partner.clicks} clicks · {partner.signups} signups · {partner.paidConversions}{' '}
                    paid · Commission:{' '}
                    <strong className="text-slate-900">
                      ₹{partner.earnedCommissionInr.toLocaleString('en-IN')}
                    </strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(partner.id, partnerLink)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
                  >
                    {copiedId === partner.id ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedId === partner.id ? 'Copied' : 'Copy Link'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleReferral(partner.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                      partner.active
                        ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                        : 'text-slate-600 bg-slate-100 border-slate-200'
                    }`}
                  >
                    {partner.active ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteReferral(partner.id)}
                    aria-label={`Delete referral ${partner.partnerName}`}
                    className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 rounded-lg hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Multilingual WhatsApp & Social Pitch Templates */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-blue-700 shrink-0" />
            Ready-to-Send Merchant & Franchise Outreach Kit (EN / HI / MR)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Pre-filled with your live URL and referral tracking code—copy or blast directly on
            WhatsApp to onboard paying businesses faster.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 flex flex-col justify-between gap-3 min-w-0"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">{tpl.title}</p>
                  <span className="text-[11px] font-medium px-2 py-0.5 bg-white border border-slate-200 rounded text-slate-700 shrink-0">
                    {tpl.language} · {tpl.channel}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">Target: {tpl.audience}</p>
                <pre className="text-xs text-slate-700 whitespace-pre-wrap font-sans bg-white border border-slate-200 rounded-lg p-3 leading-relaxed">
                  {tpl.body}
                </pre>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(tpl.id, tpl.body)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
                >
                  {copiedId === tpl.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedId === tpl.id ? 'Copied Pitch' : 'Copy Pitch'}
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(tpl.body)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send on WhatsApp
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Listing Health Optimizer & SEO Backlink Embed Badges */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            Listing Conversion Optimizer & Embeddable SEO Backlink Badges
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Spot incomplete profiles to upsell Royal/Premium upgrades, and copy verified HTML badges
            for businesses to link back to your directory for free Google SEO authority.
          </p>
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
          {healthRows.map(({ biz, health }) => {
            const badgeHtml = buildVerifiedBadgeHtml({
              businessName: biz.businessName,
              micrositeUrl: buildBusinessShareUrl(biz),
              brandName: activeWhiteLabel.brandName,
            });
            const scoreColor =
              health.score >= 85
                ? 'bg-emerald-600'
                : health.score >= 60
                  ? 'bg-amber-500'
                  : 'bg-rose-600';

            return (
              <div
                key={biz.id}
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{biz.businessName}</span>
                    <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
                      {health.score}/100 ({health.grade})
                    </span>
                  </div>
                  <div className="w-full max-w-sm h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${scoreColor}`}
                      style={{ width: `${health.score}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-600">{health.nextBestAction}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(`badge_${biz.id}`, badgeHtml)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 whitespace-nowrap"
                  >
                    {copiedId === `badge_${biz.id}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                    ) : (
                      <Code2 className="w-3.5 h-3.5" />
                    )}
                    {copiedId === `badge_${biz.id}` ? 'Badge HTML Copied' : 'Copy SEO Badge HTML'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenEditBusiness(biz)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
                  >
                    Optimize Listing
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
