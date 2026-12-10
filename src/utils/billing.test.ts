import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrdersCsv,
  buildUpiPaymentUri,
  calculateOrderQuote,
  computeRevenueMetrics,
  isValidUpiId,
  resolveCatalogItem,
} from './billing';
import { INITIAL_BILLING_ORDERS, INITIAL_COUPONS } from '../data/seedData';

test('resolveCatalogItem resolves plans, credit packs, sponsored ads, and white-label licenses', () => {
  const yearlyPremium = resolveCatalogItem('plan', 'premium', 'yearly');
  assert.ok(yearlyPremium);
  assert.equal(yearlyPremium.subtotalInr, 16999);
  assert.equal(yearlyPremium.planTier, 'Premium');

  const monthlyRoyal = resolveCatalogItem('plan', 'royal', 'monthly');
  assert.ok(monthlyRoyal);
  assert.equal(monthlyRoyal.subtotalInr, 799);

  const credits = resolveCatalogItem('whatsapp_credits', 'credits_2000', 'one_time');
  assert.ok(credits);
  assert.equal(credits.creditsIncluded, 2000);
  assert.equal(credits.subtotalInr, 1299);

  const adPkg = resolveCatalogItem('sponsored_ad', 'ad_banner_30d', 'one_time');
  assert.ok(adPkg);
  assert.equal(adPkg.adPlacement, 'top_banner');

  const wl = resolveCatalogItem('white_label', 'wl_city_franchise', 'yearly');
  assert.ok(wl);
  assert.equal(wl.subtotalInr, 19999);

  assert.equal(resolveCatalogItem('plan', 'nonexistent', 'yearly'), null);
});

test('calculateOrderQuote applies valid percent/flat coupons, rejects invalid/min-order, and computes GST', () => {
  const launch20 = INITIAL_COUPONS.find((c) => c.code === 'LAUNCH20')!;
  const q1 = calculateOrderQuote({
    subtotalInr: 4999,
    gstPercent: 18,
    coupon: launch20,
    requestedCouponCode: 'LAUNCH20',
  });
  assert.equal(q1.couponApplied, true);
  assert.equal(q1.discountInr, 1000);
  assert.equal(q1.taxableInr, 3999);
  assert.equal(q1.gstInr, 720);
  assert.equal(q1.totalInr, 4719);

  // Below minimum order amount
  const first500 = INITIAL_COUPONS.find((c) => c.code === 'FIRST500')!;
  const qLow = calculateOrderQuote({
    subtotalInr: 399,
    gstPercent: 18,
    coupon: first500,
    requestedCouponCode: 'FIRST500',
  });
  assert.equal(qLow.couponApplied, false);
  assert.equal(qLow.discountInr, 0);

  // 0% GST mode
  const qZeroGst = calculateOrderQuote({ subtotalInr: 1999, gstPercent: 0 });
  assert.equal(qZeroGst.gstInr, 0);
  assert.equal(qZeroGst.totalInr, 1999);
});

test('isValidUpiId and buildUpiPaymentUri validate handles and encode UPI deep-links safely', () => {
  assert.equal(isValidUpiId('nikhil@okaxis'), true);
  assert.equal(isValidUpiId('bazaar.grid-01@ybl'), true);
  assert.equal(isValidUpiId('invalid upi'), false);
  assert.equal(isValidUpiId('no-at-sign'), false);

  const uri = buildUpiPaymentUri({
    upiId: 'nikhil@okaxis',
    payeeName: 'BazaarGrid SaaS',
    amountInr: 4719,
    note: 'Premium Plan\nAnnual',
  });
  assert.ok(uri.startsWith('upi://pay?'));
  assert.ok(uri.includes('pa=nikhil%40okaxis'));
  assert.ok(uri.includes('am=4719.00'));
  assert.ok(uri.includes('cu=INR'));
});

test('computeRevenueMetrics aggregates paid revenue, pending verification, and ARR accurately', () => {
  const metrics = computeRevenueMetrics(INITIAL_BILLING_ORDERS);
  assert.equal(metrics.paidOrdersCount, 3);
  assert.equal(metrics.pendingCount, 1);
  assert.equal(metrics.totalCollectedInr, 11799 + 2713 + 18879);
  assert.equal(metrics.pendingVerificationInr, 4719);
  assert.equal(metrics.estimatedArrInr, 9999 + 15999);
});

test('buildOrdersCsv neutralizes spreadsheet formula injection in buyer fields', () => {
  const csv = buildOrdersCsv([
    {
      ...INITIAL_BILLING_ORDERS[0],
      buyerName: '=CMD("calc")',
      paymentReference: '+SUM(A1:A2)',
    },
  ]);
  assert.ok(csv.includes(`"'=CMD(""calc"")"`));
  assert.ok(csv.includes(`"'+SUM(A1:A2)"`));
});
