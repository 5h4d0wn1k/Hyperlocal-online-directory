import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAssetLinksJson,
  buildLocalBusinessJsonLd,
  buildPlayStoreTwaManifest,
  buildRobotsTxt,
  buildSitemapXml,
  getPageMetaForRoute,
  isValidSha256Fingerprint,
} from './seo';
import {
  INITIAL_BUSINESSES,
  INITIAL_JOBS,
  INITIAL_NEWS,
  INITIAL_PROPERTIES,
  INITIAL_WHITE_LABELS,
} from '../data/seedData';

test('isValidSha256Fingerprint validates 32-byte colon-separated SHA-256 hex strings', () => {
  const valid =
    '14:6D:E9:83:C5:73:06:50:D8:EE:B9:95:2F:34:FC:64:16:A0:83:42:E6:1D:BE:A8:8A:04:96:B2:3F:CF:44:E5';
  assert.equal(isValidSha256Fingerprint(valid), true);
  assert.equal(isValidSha256Fingerprint('not-a-fingerprint'), false);
  assert.equal(isValidSha256Fingerprint('14:6D:E9'), false);
});

test('buildAssetLinksJson and buildPlayStoreTwaManifest produce valid Android TWA configs', () => {
  const validFp =
    '14:6D:E9:83:C5:73:06:50:D8:EE:B9:95:2F:34:FC:64:16:A0:83:42:E6:1D:BE:A8:8A:04:96:B2:3F:CF:44:E5';
  const links = buildAssetLinksJson({
    androidPackageId: 'com.bazaargrid.directory',
    sha256Fingerprints: [validFp, 'bad-value'],
  });
  assert.equal(links.length, 1);
  assert.equal(links[0].target.package_name, 'com.bazaargrid.directory');
  assert.deepEqual(links[0].target.sha256_cert_fingerprints, [validFp]);

  const twa = buildPlayStoreTwaManifest({
    tenant: INITIAL_WHITE_LABELS[0],
    hostOrigin: 'https://bazaargrid.in/',
    sha256Fingerprint: validFp,
  });
  assert.equal(twa.host, 'bazaargrid.in');
  assert.equal(twa.iconUrl, 'https://bazaargrid.in/pwa-512x512.png');
  assert.equal(twa.maskableIconUrl, 'https://bazaargrid.in/pwa-maskable-512x512.png');
  assert.equal(twa.fingerprints.length, 1);
});

test('buildSitemapXml and buildRobotsTxt generate valid SEO crawl endpoints', () => {
  const xml = buildSitemapXml({
    origin: 'https://bazaargrid.in',
    businesses: INITIAL_BUSINESSES,
    jobs: INITIAL_JOBS,
    properties: INITIAL_PROPERTIES,
    news: INITIAL_NEWS,
  });
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xml.includes('<loc>https://bazaargrid.in/</loc>'));
  assert.ok(xml.includes('?view=jobs'));
  assert.ok(xml.includes('?site=suryagridsolar.in'));

  const robots = buildRobotsTxt('https://bazaargrid.in/');
  assert.ok(robots.includes('Disallow: /api/'));
  assert.ok(robots.includes('Sitemap: https://bazaargrid.in/sitemap.xml'));
});

test('buildLocalBusinessJsonLd and getPageMetaForRoute produce route-specific structured SEO metadata', () => {
  const biz = INITIAL_BUSINESSES[0];
  const jsonLd = buildLocalBusinessJsonLd(biz, 'https://bazaargrid.in/?site=suryagridsolar.in');
  assert.equal(jsonLd['@type'], 'LocalBusiness');
  assert.equal(jsonLd.name, biz.businessName);
  assert.equal(jsonLd.address.addressLocality, biz.city);

  const meta = getPageMetaForRoute({
    brandName: 'BazaarGrid',
    surface: 'microsite',
    publicVertical: 'directory',
    microsite: biz,
  });
  assert.ok(meta.title.includes(biz.businessName));
  assert.ok(meta.description.length <= 160);
});
