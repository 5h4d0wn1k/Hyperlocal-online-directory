import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMarketingTemplates,
  buildTrackedCampaignUrl,
  buildVerifiedBadgeHtml,
  computeGrowthMetrics,
  computeListingHealthScore,
  detectDeviceCategory,
  generateReferralCode,
} from './growth';
import { INITIAL_BILLING_ORDERS, INITIAL_BUSINESSES } from '../data/seedData';
import type { ReferralPartner, TrafficVisitLog } from '../types/directory';

test('computeListingHealthScore scores fully verified microsites higher than basic listings', () => {
  const topBiz = INITIAL_BUSINESSES[0];
  const basicBiz = INITIAL_BUSINESSES.find((b) => !b.verified && !b.websiteEnabled)!;
  const topRes = computeListingHealthScore(topBiz);
  const basicRes = computeListingHealthScore(basicBiz);

  assert.equal(topRes.score, 100);
  assert.equal(topRes.grade, 'Excellent');
  assert.ok(basicRes.score < topRes.score);
  assert.ok(basicRes.nextBestAction.includes('KYC'));
});

test('generateReferralCode and buildTrackedCampaignUrl produce clean sanitized tracking URLs', () => {
  const code = generateReferralCode('Nagpur Growth Hub', '42');
  assert.equal(code, 'BG-NAGPUR42');

  const url = buildTrackedCampaignUrl('https://bazaargrid.in/', {
    source: 'WhatsApp Broadcast',
    medium: 'Social',
    campaign: 'Diwali Launch 2026',
    referralCode: code,
    view: 'plans',
  });
  assert.ok(url.includes('utm_source=whatsapp_broadcast'));
  assert.ok(url.includes('utm_medium=social'));
  assert.ok(url.includes('utm_campaign=diwali_launch_2026'));
  assert.ok(url.includes('ref=BG-NAGPUR42'));
  assert.ok(url.includes('view=plans'));
});

test('detectDeviceCategory accurately separates mobile, tablet, and desktop clients', () => {
  assert.equal(
    detectDeviceCategory('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148', 390),
    'mobile',
  );
  assert.equal(
    detectDeviceCategory('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)', 820),
    'tablet',
  );
  assert.equal(
    detectDeviceCategory('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 1440),
    'desktop',
  );
  assert.equal(detectDeviceCategory('', 768), 'tablet');
});

test('computeGrowthMetrics, buildMarketingTemplates, and buildVerifiedBadgeHtml work end-to-end safely', () => {
  const referrals: ReferralPartner[] = [
    {
      id: 'ref_1',
      code: 'BG-NAGPUR10',
      partnerName: 'Nagpur Partner',
      partnerPhone: '+91 98230 11223',
      city: 'Nagpur',
      commissionPercent: 15,
      clicks: 20,
      signups: 6,
      paidConversions: 2,
      earnedCommissionInr: 1498,
      active: true,
      createdAt: '2026-12-01T10:00:00.000Z',
    },
  ];
  const visits: TrafficVisitLog[] = [
    {
      id: 'v1',
      source: 'whatsapp',
      medium: 'outreach',
      campaign: 'launch',
      referralCode: 'BG-NAGPUR10',
      device: 'mobile',
      landingView: 'directory',
      createdAt: '2026-12-01T10:00:00.000Z',
    },
    {
      id: 'v2',
      source: 'google',
      medium: 'organic',
      campaign: 'seo',
      device: 'desktop',
      landingView: 'microsite',
      createdAt: '2026-12-01T10:05:00.000Z',
    },
  ];

  const metrics = computeGrowthMetrics(referrals, visits, INITIAL_BILLING_ORDERS, INITIAL_BUSINESSES);
  assert.equal(metrics.totalVisits, 2);
  assert.equal(metrics.totalReferralClicks, 20);
  assert.equal(metrics.conversionRatePercent, 10);
  assert.equal(metrics.deviceBreakdown.mobile, 1);
  assert.equal(metrics.deviceBreakdown.desktop, 1);
  assert.ok(metrics.avgListingHealth >= 70);

  const templates = buildMarketingTemplates({
    brandName: 'BazaarGrid',
    portalUrl: 'https://bazaargrid.in',
    referralCode: 'BG-NAGPUR10',
    supportPhone: '+91 98230 00100',
  });
  assert.equal(templates.length, 4);
  assert.ok(templates.some((t) => t.language === 'Hindi'));
  assert.ok(templates.some((t) => t.language === 'Marathi'));

  const badge = buildVerifiedBadgeHtml({
    businessName: 'Acme <script>alert(1)</script>',
    micrositeUrl: 'https://bazaargrid.in/?site=biz_1',
    brandName: 'BazaarGrid',
  });
  assert.ok(!badge.includes('<script>'));
  assert.ok(badge.includes('&lt;script&gt;'));
});
