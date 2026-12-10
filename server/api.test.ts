import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp } from '../server.ts';
import { DirectoryStore } from './store.ts';

async function withTestServer(
  fn: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const store = new DirectoryStore(null);
  const app = createApp(store);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test('HTTP E2E: Health, Bootstrap, SEO Sitemap, Robots & Play Store Asset Links', async () => {
  await withTestServer(async (baseUrl) => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as {
      ok: boolean;
      counts: { businesses: number; bookings: number; quotes: number };
    };
    assert.equal(health.ok, true);
    assert.ok(health.counts.businesses >= 6);
    assert.ok(health.counts.bookings >= 2);
    assert.ok(health.counts.quotes >= 1);

    const bootstrapRes = await fetch(`${baseUrl}/api/bootstrap`);
    assert.equal(bootstrapRes.status, 200);
    const boot = (await bootstrapRes.json()) as { state: Record<string, unknown> };
    assert.ok(Array.isArray(boot.state.serviceBookings));
    assert.ok(Array.isArray(boot.state.quoteRequests));
    // Ensure credential hashes are never leaked in bootstrap payload
    assert.equal('passwordHashes' in boot.state, false);

    const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
    assert.equal(sitemapRes.status, 200);
    assert.match(await sitemapRes.text(), /<urlset/);

    const robotsRes = await fetch(`${baseUrl}/robots.txt`);
    assert.equal(robotsRes.status, 200);
    assert.match(await robotsRes.text(), /Sitemap:/);

    const assetLinksRes = await fetch(`${baseUrl}/.well-known/assetlinks.json`);
    assert.equal(assetLinksRes.status, 200);
    const links = (await assetLinksRes.json()) as unknown[];
    assert.ok(Array.isArray(links));
  });
});

test('HTTP E2E: Account Registration, scrypt Login, Bearer /api/auth/me & Logout Revocation', async () => {
  await withTestServer(async (baseUrl) => {
    // Reject unauthenticated /api/auth/me
    const unauthRes = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(unauthRes.status, 401);

    // Reject weak password on register
    const weakRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: 'Test User',
        email: 'weak@example.com',
        password: 'short',
      }),
    });
    assert.equal(weakRes.status, 400);

    // Register valid account
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: 'Priya Kulkarni',
        email: 'priya.kulkarni@example.com',
        phone: '+91 98230 11122',
        password: 'StrongPassword2026',
      }),
    });
    assert.equal(regRes.status, 201);
    const regBody = (await regRes.json()) as {
      ok: boolean;
      token: string;
      userProfile: { email: string; role: string; displayName: string };
    };
    assert.equal(regBody.ok, true);
    assert.ok(regBody.token.split('.').length === 3);
    assert.equal(regBody.userProfile.email, 'priya.kulkarni@example.com');
    assert.equal(regBody.userProfile.role, 'customer');

    // Reject wrong password
    const badLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'priya.kulkarni@example.com',
        password: 'WrongPassword999',
      }),
    });
    assert.equal(badLoginRes.status, 401);

    // Login with correct password
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'priya.kulkarni@example.com',
        password: 'StrongPassword2026',
      }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = (await loginRes.json()) as { token: string; userProfile: { email: string } };
    assert.equal(loginBody.userProfile.email, 'priya.kulkarni@example.com');

    // Validate Bearer token on /api/auth/me
    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${loginBody.token}` },
    });
    assert.equal(meRes.status, 200);
    const meBody = (await meRes.json()) as { userProfile: { displayName: string } };
    assert.equal(meBody.userProfile.displayName, 'Priya Kulkarni');

    // Logout revokes token immediately
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${loginBody.token}` },
    });
    assert.equal(logoutRes.status, 200);

    const revokedRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${loginBody.token}` },
    });
    assert.equal(revokedRes.status, 401);
  });
});

test('HTTP E2E: Home Service Instant Booking (Server-Authoritative Pricing) & Technician Status', async () => {
  await withTestServer(async (baseUrl) => {
    const catalogRes = await fetch(`${baseUrl}/api/services/catalog`);
    assert.equal(catalogRes.status, 200);
    const catalog = (await catalogRes.json()) as { packages: { id: string }[] };
    assert.ok(catalog.packages.length >= 6);

    // Create instant booking with quantity 2 + add-on
    const createRes = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        packageId: 'pkg_ac_foam_jet',
        customerName: 'Siddharth Rao',
        customerPhone: '+91 98230 44556',
        address: 'Flat 901, Blue Ridge, Hinjewadi',
        city: 'Pune',
        scheduledDate: '2026-12-15',
        timeSlot: '09:00 AM – 12:00 PM',
        quantity: 2,
        selectedAddOnIds: ['addon_anti_rust'],
        paymentMode: 'pay_after_service',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as {
      ok: boolean;
      booking: {
        id: string;
        bookingCode: string;
        baseAmountInr: number;
        addOnsAmountInr: number;
        gstInr: number;
        totalAmountInr: number;
        status: string;
      };
      inquiry: { id: string; customerName: string };
    };
    assert.equal(created.ok, true);
    assert.match(created.booking.bookingCode, /^BG-SVC-\d{4}$/);
    assert.equal(created.booking.baseAmountInr, 1198);
    assert.equal(created.booking.addOnsAmountInr, 249);
    assert.equal(created.booking.gstInr, 260);
    assert.equal(created.booking.totalAmountInr, 1707);
    assert.equal(created.inquiry.customerName, 'Siddharth Rao');

    // Assign technician and transition to assigned -> completed
    const patchRes = await fetch(`${baseUrl}/api/bookings/${created.booking.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'assigned', assignedTechnician: 'Mahesh Patil' }),
    });
    assert.equal(patchRes.status, 200);
    const patched = (await patchRes.json()) as {
      booking: { status: string; assignedTechnician: string };
    };
    assert.equal(patched.booking.status, 'assigned');
    assert.equal(patched.booking.assignedTechnician, 'Mahesh Patil');

    // Reject invalid status
    const badPatch = await fetch(`${baseUrl}/api/bookings/${created.booking.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'invalid_state' }),
    });
    assert.equal(badPatch.status, 400);
  });
});

test('HTTP E2E: Sulekha Multi-Step Quote Matching & Status Transitions', async () => {
  await withTestServer(async (baseUrl) => {
    const createRes = await fetch(`${baseUrl}/api/quotes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'Solar & Industrial',
        subService: 'Rooftop Solar EPC',
        propertyOrScope: '3+ BHK / Independent Villa',
        budgetBand: '₹1 Lakh – ₹5 Lakh',
        urgency: 'immediate',
        city: 'Pune',
        locality: 'Baner',
        customerName: 'Neha Deshpande',
        customerPhone: '+91 98230 99887',
        requirements: 'Need 5kW on-grid solar installation with net metering.',
      }),
    });
    assert.equal(createRes.status, 201);
    const body = (await createRes.json()) as {
      ok: boolean;
      quote: { id: string; quoteCode: string; status: string; matchedBusinessIds: string[] };
      matchedBusinesses: { id: string; businessName: string }[];
    };
    assert.equal(body.ok, true);
    assert.match(body.quote.quoteCode, /^BG-QTE-\d{4}$/);
    assert.ok(body.matchedBusinesses.length >= 1);
    assert.equal(body.quote.status, 'matched');

    const patchRes = await fetch(`${baseUrl}/api/quotes/${body.quote.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'booked' }),
    });
    assert.equal(patchRes.status, 200);
    const patched = (await patchRes.json()) as { quote: { status: string } };
    assert.equal(patched.quote.status, 'booked');
  });
});

test('HTTP E2E: Billing Checkout, UPI Verification, Idempotent Refund & Accounting CSV', async () => {
  await withTestServer(async (baseUrl) => {
    // 1. Checkout WhatsApp credits pack via UPI QR
    const checkoutRes = await fetch(`${baseUrl}/api/billing/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        itemType: 'whatsapp_credits',
        itemId: 'credits_500',
        billingCycle: 'one_time',
        paymentMethod: 'upi_qr',
        paymentReference: 'UTR667788990011',
        buyerName: 'Ramesh Traders',
        buyerPhone: '+91 98220 55443',
      }),
    });
    assert.equal(checkoutRes.status, 201);
    const checkout = (await checkoutRes.json()) as {
      order: { id: string; status: string; totalInr: number };
    };
    assert.equal(checkout.order.status, 'pending_verification');

    // 2. Owner verifies UPI order
    const verifyRes = await fetch(`${baseUrl}/api/billing/orders/${checkout.order.id}/verify`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'paid' }),
    });
    assert.equal(verifyRes.status, 200);
    const verified = (await verifyRes.json()) as { order: { status: string } };
    assert.equal(verified.order.status, 'paid');

    // 3. Issue refund on paid order
    const refundRes = await fetch(`${baseUrl}/api/billing/orders/${checkout.order.id}/refund`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Duplicate payment reversal' }),
    });
    assert.equal(refundRes.status, 200);
    const refunded = (await refundRes.json()) as {
      order: { status: string; refundReason: string };
    };
    assert.equal(refunded.order.status, 'refunded');
    assert.equal(refunded.order.refundReason, 'Duplicate payment reversal');

    // 4. Reject duplicate refund (idempotent guard)
    const doubleRefund = await fetch(`${baseUrl}/api/billing/orders/${checkout.order.id}/refund`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Double attempt' }),
    });
    assert.equal(doubleRefund.status, 400);

    // 5. Accounting CSV export works
    const csvRes = await fetch(`${baseUrl}/api/billing/export-csv`);
    assert.equal(csvRes.status, 200);
    const csv = await csvRes.text();
    assert.match(csv, /Invoice Number/);
    assert.match(csv, /refunded/);
  });
});
