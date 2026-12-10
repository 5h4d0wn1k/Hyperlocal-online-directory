import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppUrl,
  canAccessAdminTab,
  computeExperienceYears,
  extractYouTubeId,
  filterBusinesses,
  generateLicenseKey,
  isBusinessOpenNow,
  isFeatureUnlocked,
  normalizeDomain,
  parseImportedBusinessRows,
  validateBusinessForm,
  validateDomainName,
} from './domain';
import { INITIAL_BUSINESSES, INITIAL_FEATURE_LOCKS } from '../data/seedData';

test('extractYouTubeId handles standard, short, embed, and invalid URLs', () => {
  assert.equal(extractYouTubeId('https://www.youtube.com/watch?v=xKxrkht7CpY'), 'xKxrkht7CpY');
  assert.equal(extractYouTubeId('https://youtu.be/jfKfPfyJRdk?si=abc'), 'jfKfPfyJRdk');
  assert.equal(extractYouTubeId('https://www.youtube.com/embed/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(extractYouTubeId('https://example.com/not-youtube'), null);
});

test('computeExperienceYears and isBusinessOpenNow compute accurately', () => {
  assert.equal(computeExperienceYears(2014, 2026), 12);
  assert.equal(computeExperienceYears(2026, 2026), 1);

  const midday = new Date('2026-12-06T13:30:00');
  const midnight = new Date('2026-12-06T23:30:00');
  assert.equal(isBusinessOpenNow('09:30 AM', '07:30 PM', midday), true);
  assert.equal(isBusinessOpenNow('09:30 AM', '07:30 PM', midnight), false);
});

test('domain normalization and validation enforce proper hostnames', () => {
  assert.equal(normalizeDomain('https://MyClinic.IN/about'), 'myclinic.in');
  assert.equal(validateDomainName('suryagridsolar.in'), true);
  assert.equal(validateDomainName('shop.bazaargrid.in'), true);
  assert.equal(validateDomainName('bad domain'), false);
  assert.equal(validateDomainName('localhost'), false);
});

test('generateLicenseKey produces formatted plan-prefixed keys', () => {
  const key = generateLicenseKey('Super Premium', () => 0.5);
  assert.match(key, /^BG-SPR-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  const wlKey = generateLicenseKey('White-Label', () => 0.1);
  assert.match(wlKey, /^BG-WLB-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
});

test('RBAC tab permissions strictly enforce 5-role hierarchy', () => {
  assert.equal(canAccessAdminTab('customer', 'my_businesses'), true);
  assert.equal(canAccessAdminTab('customer', 'search_logs'), false);
  assert.equal(canAccessAdminTab('sub_admin', 'search_logs'), true);
  assert.equal(canAccessAdminTab('sub_admin', 'feature_locks'), false);
  assert.equal(canAccessAdminTab('admin', 'feature_locks'), true);
  assert.equal(canAccessAdminTab('admin', 'white_label'), false);
  assert.equal(canAccessAdminTab('owner', 'white_label'), true);
  assert.equal(canAccessAdminTab('super_owner', 'license_keys'), true);
});

test('isFeatureUnlocked enforces plan tier and global admin lock', () => {
  const lockedForStandard = isFeatureUnlocked('custom_domain', 'customer', 'Standard', INITIAL_FEATURE_LOCKS);
  assert.equal(lockedForStandard.unlocked, false);

  const unlockedForPremium = isFeatureUnlocked('custom_domain', 'customer', 'Premium', INITIAL_FEATURE_LOCKS);
  assert.equal(unlockedForPremium.unlocked, true);

  const customLocks = {
    ...INITIAL_FEATURE_LOCKS,
    custom_domain: { ...INITIAL_FEATURE_LOCKS.custom_domain, globallyLocked: true },
  };
  const globallyLocked = isFeatureUnlocked('custom_domain', 'customer', 'Super Premium', customLocks);
  assert.equal(globallyLocked.unlocked, false);
});

test('filterBusinesses ranks Super Premium > Premium > Royal > Standard and filters by query/city', () => {
  const all = filterBusinesses(INITIAL_BUSINESSES, {});
  assert.equal(all[0].tier, 'Super Premium');

  const solarNagpur = filterBusinesses(INITIAL_BUSINESSES, { query: 'solar', city: 'Nagpur' });
  assert.equal(solarNagpur.length, 1);
  assert.equal(solarNagpur[0].businessName, 'SuryaGrid Solar & Electricals');
});

test('validateBusinessForm catches missing required fields and invalid domain', () => {
  const errors = validateBusinessForm({
    businessName: 'A',
    businessType: 'Service',
    category: 'Healthcare & Clinics',
    subCategory: 'Dental Studio',
    ownerName: '',
    address: '',
    city: '',
    state: '',
    mobile: '123',
    whatsappNo: '123',
    details: 'hi',
    servicesText: '',
    experienceStartYear: 2020,
    openTime: '09:00 AM',
    closeTime: '06:00 PM',
    customDomain: 'not a domain',
  });
  assert.ok(errors.length >= 5);
});

test('parseImportedBusinessRows sanitizes valid rows and skips incomplete rows', () => {
  const { valid, skipped } = parseImportedBusinessRows(
    [
      {
        'Business Name': 'Narmada Agro Traders',
        'Owner Name': 'Ramesh Verma',
        Category: 'Retail & Electronics',
        'Sub Category': 'Hardware & Paints',
        City: 'Wardha',
        State: 'Maharashtra',
        Mobile: '9822100445',
        Domain: 'narmadaagro.in',
      },
      {
        'Business Name': 'X',
        'Owner Name': '',
        City: '',
        Mobile: '12',
      },
    ],
    'owner_uid_1',
  );
  assert.equal(valid.length, 1);
  assert.equal(skipped, 1);
  assert.equal(valid[0].customDomain, 'narmadaagro.in');
  assert.equal(valid[0].verified, false);
  assert.equal(valid[0].tier, 'Standard');
});

test('buildWhatsAppUrl normalizes 10-digit Indian numbers with 91 prefix', () => {
  const url = buildWhatsAppUrl('98234 55110', 'Hello');
  assert.equal(url, 'https://wa.me/919823455110?text=Hello');
});

test('inquiries and users RBAC permissions match role tiers', () => {
  assert.equal(canAccessAdminTab('customer', 'inquiries'), true);
  assert.equal(canAccessAdminTab('customer', 'users'), false);
  assert.equal(canAccessAdminTab('sub_admin', 'users'), false);
  assert.equal(canAccessAdminTab('admin', 'users'), true);
  assert.equal(canAccessAdminTab('super_owner', 'users'), true);
});

test('calculateBulkReminderDispatch caps dispatches by available WhatsApp balance', async () => {
  const { calculateBulkReminderDispatch } = await import('./domain');
  assert.deepEqual(calculateBulkReminderDispatch(5, 12), {
    dispatchable: 5,
    remainingBalance: 7,
    shortfall: 0,
  });
  assert.deepEqual(calculateBulkReminderDispatch(5, 2), {
    dispatchable: 2,
    remainingBalance: 0,
    shortfall: 3,
  });
});

test('computeBusinessRating, isSafeHttpUrl, and aggregateTopKeywords behave accurately', async () => {
  const { computeBusinessRating, isSafeHttpUrl, aggregateTopKeywords } = await import('./domain');
  const surya = INITIAL_BUSINESSES.find((b) => b.id === 'biz_surya_solar')!;
  const rating = computeBusinessRating(surya);
  assert.ok(rating.count >= 1);
  assert.ok(rating.average >= 4 && rating.average <= 5);

  assert.equal(isSafeHttpUrl('https://example.com/photo.jpg'), true);
  assert.equal(isSafeHttpUrl('/src/assets/images/solar.png'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>'), false);

  const agg = aggregateTopKeywords(
    [
      { id: '1', keyword: 'Solar', vertical: 'directory', resultCount: 2, searchedDate: '2026-12-01', createdAt: '' },
      { id: '2', keyword: 'solar', vertical: 'directory', resultCount: 3, searchedDate: '2026-12-06', createdAt: '' },
      { id: '3', keyword: 'Clinic', vertical: 'directory', resultCount: 1, searchedDate: '2026-12-05', createdAt: '' },
    ],
    5,
  );
  assert.equal(agg[0].keyword.toLowerCase(), 'solar');
  assert.equal(agg[0].count, 2);
  assert.equal(agg[0].lastDate, '2026-12-06');
});

test('filterBusinesses supports savedOnly filter and sorting by rating, experience, and name', () => {
  const saved = filterBusinesses(INITIAL_BUSINESSES, {
    savedOnly: true,
    savedIds: ['biz_wellspring_clinic'],
  });
  assert.equal(saved.length, 1);
  assert.equal(saved[0].id, 'biz_wellspring_clinic');

  const byName = filterBusinesses(INITIAL_BUSINESSES, { sortBy: 'name' });
  assert.ok(byName[0].businessName.localeCompare(byName[1].businessName) <= 0);

  const byExp = filterBusinesses(INITIAL_BUSINESSES, { sortBy: 'experience' });
  assert.ok(byExp[0].experienceStartYear <= byExp[byExp.length - 1].experienceStartYear);
});

test('buildBusinessVCard produces sanitized RFC 6350 vCard and buildBusinessShareUrl encodes slug', async () => {
  const { buildBusinessVCard, buildBusinessShareUrl } = await import('./vcard');
  const surya = INITIAL_BUSINESSES.find((b) => b.id === 'biz_surya_solar')!;
  const shareUrl = buildBusinessShareUrl(surya, 'https://bazaargrid.in');
  assert.equal(shareUrl, 'https://bazaargrid.in/?site=suryagridsolar.in');

  const vcf = buildBusinessVCard(
    {
      ...surya,
      businessName: 'Surya;Grid\r\nSolar',
    },
    shareUrl,
  );
  assert.ok(vcf.startsWith('BEGIN:VCARD\r\nVERSION:3.0\r\n'));
  assert.ok(vcf.includes('ORG:Surya\\;Grid Solar'));
  assert.ok(vcf.includes('URL:https://bazaargrid.in/?site=suryagridsolar.in'));
  assert.ok(vcf.includes('END:VCARD'));
});


