import type {
  BusinessListing,
  JobPost,
  NewsArticle,
  PropertyListing,
  PublicVertical,
  WhiteLabelTenant,
} from '../types/directory';

export function escapeXml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function isValidSha256Fingerprint(value: string): boolean {
  const normalized = value.trim().toUpperCase();
  return /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(normalized);
}

export function buildAssetLinksJson(options: {
  androidPackageId: string;
  sha256Fingerprints: string[];
}): Array<{
  relation: string[];
  target: {
    namespace: string;
    package_name: string;
    sha256_cert_fingerprints: string[];
  };
}> {
  const pkg = options.androidPackageId.trim() || 'com.bazaargrid.directory';
  const validFingerprints = options.sha256Fingerprints
    .map((fp) => fp.trim().toUpperCase())
    .filter((fp) => isValidSha256Fingerprint(fp));

  return [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: pkg,
        sha256_cert_fingerprints:
          validFingerprints.length > 0
            ? validFingerprints
            : [
                '00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00:00',
              ],
      },
    },
  ];
}

export function buildPlayStoreTwaManifest(options: {
  tenant: WhiteLabelTenant;
  hostOrigin: string;
  sha256Fingerprint?: string;
}) {
  const cleanOrigin = options.hostOrigin.replace(/\/+$/, '');
  const host = cleanOrigin.replace(/^https?:\/\//i, '');
  const brand = options.tenant.brandName.trim() || 'BazaarGrid';

  return {
    packageId: options.tenant.androidPackageId || 'com.bazaargrid.directory',
    host,
    name: `${brand} — Online Directory`,
    launcherName: brand.slice(0, 12),
    display: 'standalone',
    themeColor: options.tenant.accentHex || '#1d4ed8',
    themeColorDark: '#0f172a',
    navigationColor: '#ffffff',
    navigationColorDark: '#0f172a',
    backgroundColor: '#f8fafc',
    enableNotifications: true,
    startUrl: '/',
    iconUrl: `${cleanOrigin}/pwa-512x512.png`,
    maskableIconUrl: `${cleanOrigin}/pwa-maskable-512x512.png`,
    splashScreenFadeOutDuration: 300,
    signingKey: {
      path: './android.keystore',
      alias: 'bazaargrid-release',
    },
    appVersionName: '1.0.0',
    appVersionCode: 1,
    shortcuts: [
      {
        name: 'Directory',
        shortName: 'Directory',
        url: `${cleanOrigin}/?view=directory`,
        chosenIconUrl: `${cleanOrigin}/pwa-192x192.png`,
      },
      {
        name: 'Job Portal',
        shortName: 'Jobs',
        url: `${cleanOrigin}/?view=jobs`,
        chosenIconUrl: `${cleanOrigin}/pwa-192x192.png`,
      },
    ],
    generatorApp: 'bubblewrap-cli',
    webManifestUrl: `${cleanOrigin}/manifest.webmanifest`,
    fallbackType: 'customtabs',
    features: {
      playBilling: { enabled: false },
      locationDelegation: { enabled: false },
    },
    alphaDependencies: { enabled: false },
    enableSiteSettingsShortcut: true,
    isChromeOSOnly: false,
    orientation: 'portrait',
    fingerprints:
      options.sha256Fingerprint && isValidSha256Fingerprint(options.sha256Fingerprint)
        ? [{ name: 'play-signing', value: options.sha256Fingerprint.trim().toUpperCase() }]
        : [],
  };
}

export function buildSitemapXml(options: {
  origin: string;
  businesses: BusinessListing[];
  jobs: JobPost[];
  properties: PropertyListing[];
  news: NewsArticle[];
}): string {
  const base = options.origin.replace(/\/+$/, '');
  const today = new Date().toISOString().slice(0, 10);

  const staticPaths = [
    { loc: `${base}/`, priority: '1.0', changefreq: 'daily' },
    { loc: `${base}/?view=jobs`, priority: '0.9', changefreq: 'daily' },
    { loc: `${base}/?view=real_estate`, priority: '0.9', changefreq: 'daily' },
    { loc: `${base}/?view=pg_hostel`, priority: '0.8', changefreq: 'daily' },
    { loc: `${base}/?view=news`, priority: '0.8', changefreq: 'daily' },
    { loc: `${base}/?view=plans`, priority: '0.8', changefreq: 'weekly' },
    { loc: `${base}/?view=help`, priority: '0.6', changefreq: 'monthly' },
  ];

  const micrositeUrls = options.businesses
    .filter((b) => b.status === 'active' && b.websiteEnabled)
    .map((b) => {
      const slug = encodeURIComponent(b.customDomain || b.id);
      const lastmod = (b.updatedAt || b.createdAt || today).slice(0, 10);
      return {
        loc: `${base}/?site=${slug}`,
        lastmod,
        priority: b.tier === 'Super Premium' ? '0.9' : '0.7',
        changefreq: 'weekly',
      };
    });

  const allUrls = [
    ...staticPaths.map((entry) => ({ ...entry, lastmod: today })),
    ...micrositeUrls,
  ];

  const rows = allUrls
    .map(
      (u) =>
        `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${escapeXml(u.lastmod)}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`,
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`;
}

export function buildRobotsTxt(origin: string): string {
  const base = origin.replace(/\/+$/, '');
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    '',
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ].join('\n');
}

export function buildLocalBusinessJsonLd(business: BusinessListing, pageUrl: string) {
  const reviews = business.reviews || [];
  const avgRating =
    reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
      : undefined;

  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: business.businessName,
    description: business.websiteTagline || business.details,
    url: pageUrl,
    telephone: business.mobile,
    image: business.bigPhotoUrl,
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address,
      addressLocality: business.city,
      addressRegion: business.state,
      addressCountry: 'IN',
    },
    ...(avgRating
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: avgRating,
            reviewCount: reviews.length,
          },
        }
      : {}),
  };
}

export function getPageMetaForRoute(options: {
  brandName: string;
  surface: 'public' | 'admin' | 'microsite';
  publicVertical: PublicVertical;
  microsite?: BusinessListing | null;
}): { title: string; description: string } {
  const brand = options.brandName || 'BazaarGrid';

  if (options.surface === 'microsite' && options.microsite) {
    const b = options.microsite;
    return {
      title: `${b.businessName} — ${b.category} in ${b.city} | ${brand}`,
      description: (
        b.websiteTagline ||
        `${b.businessName} (${b.subCategory}) in ${b.city}, ${b.state}. Contact ${b.mobile} for verified local services.`
      ).slice(0, 160),
    };
  }

  if (options.surface === 'admin') {
    return {
      title: `Workspace & Owner Panel — ${brand}`,
      description: `Manage listings, revenue, UPI payouts, WhatsApp reminders, KYC approvals, and Play Store app launch settings in ${brand}.`,
    };
  }

  switch (options.publicVertical) {
    case 'jobs':
      return {
        title: `Local Job Portal — Verified Vacancies | ${brand}`,
        description: `Browse verified local full-time, part-time, and contract openings across cities and apply directly via WhatsApp or in-app on ${brand}.`,
      };
    case 'real_estate':
      return {
        title: `Real Estate & Commercial Properties | ${brand}`,
        description: `Explore verified homes, commercial showrooms, plots, and rental listings directly from owners and RERA-verified brokers on ${brand}.`,
      };
    case 'pg_hostel':
      return {
        title: `PG, Hostels & Co-Living Residences | ${brand}`,
        description: `Find verified student hostels, working-professional PGs, and co-living spaces with meals, Wi-Fi, and direct owner contact on ${brand}.`,
      };
    case 'news':
      return {
        title: `Regional Business & City News | ${brand}`,
        description: `Read breaking local updates, photo briefings, and YouTube video reports from verified city publishers on ${brand}.`,
      };
    case 'plans':
      return {
        title: `Plans, WhatsApp Credits & Franchise Pricing | ${brand}`,
        description: `Upgrade to Royal, Premium, or Super Premium plans, top up WhatsApp API credits, book sponsored ads, or launch a white-label city directory.`,
      };
    case 'help':
      return {
        title: `Help Center & Owner Support | ${brand}`,
        description: `Get help with business KYC verification, custom domains, WhatsApp API setup, and billing support on ${brand}.`,
      };
    default:
      return {
        title: `${brand} — Online Directory, Jobs, Property & Websites`,
        description: `Discover verified local businesses, jobs, real estate, PG/hostels, and regional news, or launch your category one-page business website with ${brand}.`,
      };
  }
}
