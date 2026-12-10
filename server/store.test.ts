import test from 'node:test';
import assert from 'node:assert/strict';
import { DirectoryStore } from './store';
import { isAllowedPublicHostname } from './dns';
import { formatE164Phone } from './messaging';

test('DirectoryStore creates, updates, reviews, and deletes businesses cleanly', () => {
  const store = new DirectoryStore(null);
  const initialCount = store.getState().businesses.length;

  const created = store.upsertBusiness({
    id: 'biz_test_store_1',
    ownerId: 'demo_owner_1',
    businessName: 'Vidarbha Solar Lab',
    businessType: 'Service',
    category: 'Home & Construction',
    subCategory: 'Solar Rooftop',
    ownerName: 'Prakash Deshmukh',
    address: 'Plot 12, MIDC Road',
    city: 'Nagpur',
    state: 'Maharashtra',
    mobile: '+91 98230 11223',
    whatsappNo: '+91 98230 11223',
    details: 'Commercial solar EPC installations and maintenance.',
    services: ['Solar EPC', 'AMC'],
    experienceStartYear: 2018,
    openTime: '09:00 AM',
    closeTime: '07:00 PM',
    bigPhotoUrl: '/src/assets/images/solar_business.png',
    photos: [],
    verified: false,
    tier: 'Royal',
    customDomain: 'vidarbhasolar.in',
    websiteEnabled: true,
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  assert.equal(store.getState().businesses.length, initialCount + 1);
  assert.equal(created.businessName, 'Vidarbha Solar Lab');

  const review = store.addBusinessReview('biz_test_store_1', {
    authorName: 'Sneha Patil',
    rating: 6, // should clamp to 5
    comment: 'Prompt rooftop installation and clean wiring.',
  });
  assert.ok(review);
  assert.equal(review.rating, 5);
  assert.equal(store.getState().businesses[0].reviews?.length, 1);

  assert.equal(store.deleteBusiness('biz_test_store_1'), true);
  assert.equal(store.getState().businesses.length, initialCount);
});

test('DirectoryStore enforces atomic WhatsApp balance deduction and bulk shortfall', () => {
  const store = new DirectoryStore(null);
  // Set low balance via reset & inspect
  store.getState().userProfile.whatsappBalance = 1;
  const scheduled = store.getState().reminders.filter((r) => r.status === 'scheduled');
  assert.ok(scheduled.length >= 2);

  const plan = store.planBulkDispatch();
  assert.equal(plan.dispatchable, 1);
  assert.equal(plan.remainingBalance, 0);
  assert.equal(plan.shortfall, scheduled.length - 1);

  const first = scheduled[0];
  const singleRes = store.recordSingleReminderDispatch(first.id, {
    id: 'rcpt_test_1',
    messageId: 'WAMID-TEST1',
    gateway: 'Meta Cloud API (Sandbox)',
    mode: 'sandbox_gateway',
    channel: first.channel,
    recipientName: first.customerName,
    recipientPhone: first.customerPhone,
    creditsDeducted: 1,
    summary: 'Dispatched test reminder',
    status: 'delivered',
    createdAt: new Date().toISOString(),
  });
  assert.equal(singleRes.ok, true);
  assert.equal(singleRes.balance, 0);
  assert.equal(singleRes.reminder?.status, 'sent');

  // Second dispatch should fail due to zero balance
  const secondRes = store.recordSingleReminderDispatch(scheduled[1].id, {
    id: 'rcpt_test_2',
    messageId: 'WAMID-TEST2',
    gateway: 'Meta Cloud API (Sandbox)',
    mode: 'sandbox_gateway',
    channel: scheduled[1].channel,
    recipientName: scheduled[1].customerName,
    recipientPhone: scheduled[1].customerPhone,
    creditsDeducted: 1,
    summary: 'Should not succeed',
    status: 'delivered',
    createdAt: new Date().toISOString(),
  });
  assert.equal(secondRes.ok, false);
  assert.equal(secondRes.balance, 0);
});

test('DirectoryStore redeems license keys atomically and blocks double redemption', () => {
  const store = new DirectoryStore(null);
  const activeKey = store.getState().licenseKeys.find((k) => k.status === 'active');
  assert.ok(activeKey);
  const beforeBalance = store.getState().userProfile.whatsappBalance;

  const first = store.redeemLicenseKey(activeKey.keyCode);
  assert.equal(first.ok, true);
  assert.equal(
    store.getState().userProfile.whatsappBalance,
    beforeBalance + activeKey.whatsappCredits,
  );

  const second = store.redeemLicenseKey(activeKey.keyCode);
  assert.equal(second.ok, false);
  assert.match(second.message, /already redeemed/i);
});

test('DirectoryStore KYC approval stamps target business as verified', () => {
  const store = new DirectoryStore(null);
  const pendingKyc = store.getState().kycRequests.find((k) => k.status === 'pending');
  assert.ok(pendingKyc);

  const updated = store.decideKyc(pendingKyc.id, 'verified');
  assert.equal(updated?.status, 'verified');
  const biz = store.getState().businesses.find((b) => b.id === pendingKyc.businessId);
  assert.equal(biz?.verified, true);
});

test('isAllowedPublicHostname blocks localhost, private suffixes, and raw IPs', () => {
  assert.equal(isAllowedPublicHostname('suryagridsolar.in'), true);
  assert.equal(isAllowedPublicHostname('https://clinic.bazaargrid.in/path'), true);
  assert.equal(isAllowedPublicHostname('localhost'), false);
  assert.equal(isAllowedPublicHostname('127.0.0.1'), false);
  assert.equal(isAllowedPublicHostname('metadata.google.internal'), false);
  assert.equal(isAllowedPublicHostname('printer.local'), false);
});

test('formatE164Phone normalizes 10-digit Indian numbers and strips formatting', () => {
  assert.equal(formatE164Phone('98234 55110'), '919823455110');
  assert.equal(formatE164Phone('+91 98234-55110'), '919823455110');
});

test('DirectoryStore deleteManagedUser removes regular accounts and protects super_owner', () => {
  const store = new DirectoryStore(null);
  const superOwner = store.getState().managedUsers.find((u) => u.role === 'super_owner');
  assert.ok(superOwner);
  assert.equal(store.deleteManagedUser(superOwner.id).ok, false);

  const regular = store.getState().managedUsers.find((u) => u.role !== 'super_owner');
  assert.ok(regular);
  const before = store.getState().managedUsers.length;
  assert.equal(store.deleteManagedUser(regular.id).ok, true);
  assert.equal(store.getState().managedUsers.length, before - 1);
  assert.equal(store.deleteManagedUser('usr_missing_id').ok, false);
});

test('DirectoryStore checkout enforces server pricing, UPI pending queue, and idempotent fulfillment', () => {
  const store = new DirectoryStore(null);
  const startBalance = store.getState().userProfile.whatsappBalance;

  // 1. Instant online credit pack checkout credits balance immediately
  const instant = store.createCheckoutOrder({
    itemType: 'whatsapp_credits',
    itemId: 'credits_500',
    billingCycle: 'one_time',
    paymentMethod: 'online_card',
    buyerName: 'Rohan Motors',
    buyerPhone: '+91 98230 55441',
  });
  assert.equal(instant.ok, true);
  assert.equal(instant.order?.status, 'paid');
  assert.equal(instant.order?.fulfilled, true);
  assert.equal(store.getState().userProfile.whatsappBalance, startBalance + 500);

  // 2. UPI QR checkout stays pending until owner approves, then fulfills exactly once
  const upiOrder = store.createCheckoutOrder({
    itemType: 'sponsored_ad',
    itemId: 'ad_spotlight_7d',
    billingCycle: 'one_time',
    couponCode: 'LAUNCH20',
    paymentMethod: 'upi_qr',
    paymentReference: 'UTR634299110022',
    buyerName: 'Apex Solar',
    buyerPhone: '+91 98230 99887',
    adTitle: 'Monsoon Solar Checkup Offer',
    adSubtitle: 'Book free rooftop checkup this week.',
  });
  assert.equal(upiOrder.ok, true);
  assert.equal(upiOrder.order?.status, 'pending_verification');
  assert.equal(upiOrder.order?.couponCode, 'LAUNCH20');
  const adsBefore = store.getState().ads.length;

  const approved = store.verifyBillingOrder(upiOrder.order!.id, 'paid');
  assert.equal(approved.ok, true);
  assert.equal(approved.order?.status, 'paid');
  assert.equal(store.getState().ads.length, adsBefore + 1);
  assert.equal(store.getState().ads[0].title, 'Monsoon Solar Checkup Offer');

  // Double-approving same order is blocked cleanly
  const secondApprove = store.verifyBillingOrder(upiOrder.order!.id, 'paid');
  assert.equal(secondApprove.ok, false);
  assert.equal(store.getState().ads.length, adsBefore + 1);
});

test('DirectoryStore supports review replies, engagement counters, and CRM lead stage pipeline', () => {
  const store = new DirectoryStore(null);
  const biz = store.getState().businesses.find((b) => (b.reviews || []).length > 0);
  assert.ok(biz);
  const targetReview = biz.reviews![0];

  const repliedReview = store.replyToBusinessReview(
    biz.id,
    targetReview.id,
    'Thank you for choosing our verified service team!',
  );
  assert.ok(repliedReview);
  assert.equal(repliedReview.ownerReply, 'Thank you for choosing our verified service team!');
  assert.ok(repliedReview.ownerReplyAt);

  const viewsBefore = biz.viewsCount || 0;
  const callsBefore = biz.callClicks || 0;
  const waBefore = biz.whatsappClicks || 0;
  const afterView = store.recordBusinessEngagement(biz.id, 'view');
  const afterCall = store.recordBusinessEngagement(biz.id, 'call');
  const afterWa = store.recordBusinessEngagement(biz.id, 'whatsapp');
  assert.equal(afterView?.viewsCount, viewsBefore + 1);
  assert.equal(afterCall?.callClicks, callsBefore + 1);
  assert.equal(afterWa?.whatsappClicks, waBefore + 1);

  const inq = store.getState().inquiries[0];
  assert.ok(inq);
  const updatedInq = store.updateInquiryStage(inq.id, 'won', 45000);
  assert.ok(updatedInq);
  assert.equal(updatedInq.leadStage, 'won');
  assert.equal(updatedInq.dealValueInr, 45000);
  assert.equal(updatedInq.status, 'resolved');
});


