import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBookingTotal,
  findServicePackage,
  generateUpcomingBookingDates,
  HOME_SERVICE_PACKAGES,
  matchBusinessesForQuote,
} from './services.ts';
import { INITIAL_BUSINESSES } from '../data/seedData.ts';

test('calculateBookingTotal computes base price, selected add-ons, quantity, and 18% GST accurately', () => {
  const acPkg = findServicePackage('pkg_ac_foam_jet');
  assert.ok(acPkg);
  const res = calculateBookingTotal(acPkg, ['addon_anti_rust', 'addon_stabilizer'], 2, 18);
  assert.equal(res.baseAmountInr, 599 * 2);
  assert.equal(res.addOnsAmountInr, 249 + 149);
  assert.equal(res.subtotalInr, 599 * 2 + 249 + 149);
  assert.equal(res.gstInr, Math.round(res.subtotalInr * 0.18));
  assert.equal(res.totalAmountInr, res.subtotalInr + res.gstInr);
  assert.equal(res.selectedAddOnLabels.length, 2);

  // Zero-price free inspection visits have ₹0 GST and ₹0 total when no paid add-ons selected
  const solarPkg = findServicePackage('pkg_solar_subsidy_survey');
  assert.ok(solarPkg);
  const freeRes = calculateBookingTotal(solarPkg, [], 1, 18);
  assert.equal(freeRes.totalAmountInr, 0);
  assert.equal(freeRes.gstInr, 0);
});

test('generateUpcomingBookingDates produces sequential ISO dates with availability statuses', () => {
  const base = new Date('2026-12-10T10:00:00Z');
  const slots = generateUpcomingBookingDates(6, base);
  assert.equal(slots.length, 6);
  assert.equal(slots[0].dayShort, 'Today');
  assert.equal(slots[1].dayShort, 'Tomorrow');
  assert.match(slots[0].isoDate, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(HOME_SERVICE_PACKAGES.length >= 6, true);
});

test('matchBusinessesForQuote ranks exact category, city, and KYC-verified listings first', () => {
  const solarMatches = matchBusinessesForQuote(INITIAL_BUSINESSES, {
    category: 'Solar & Industrial',
    subService: 'Solar EPC',
    city: 'Nagpur',
    limit: 3,
  });
  assert.equal(solarMatches.length, 3);
  assert.equal(solarMatches[0].id, 'biz_surya_solar');

  const kitchenMatches = matchBusinessesForQuote(INITIAL_BUSINESSES, {
    category: 'Home & Local Services',
    subService: 'Modular Kitchen',
    city: 'Nagpur',
    limit: 2,
  });
  assert.equal(kitchenMatches.length, 2);
  assert.equal(kitchenMatches[0].id, 'biz_sahara_interiors');
});
