import type {
  AdminTab,
  BusinessListing,
  BusinessReview,
  BusinessType,
  DirectorySortOption,
  FeatureKey,
  FeatureLockConfig,
  PlanTier,
  SearchKeywordLog,
  UserRole,
} from '../types/directory';

export const CATEGORY_TREE: Record<string, string[]> = {
  'Healthcare & Clinics': ['Multi-Specialty Clinic', 'Dental Studio', 'Diagnostics & Pathology', 'Pharmacy'],
  'Solar & Industrial': ['Solar EPC & Panels', 'Electrical Contracting', 'CNC & Fabrication', 'Industrial Hardware'],
  'Home & Local Services': ['AC & Appliance Repair', 'Interior & Modular Kitchen', 'Plumbing & Waterproofing', 'Pest Control'],
  'Retail & Electronics': ['Mobiles & Repairs', 'Computers & CCTV', 'Furniture & Furnishings', 'Hardware & Paints'],
  'Real Estate & Builders': ['Commercial Leasing', 'Residential Projects', 'RERA Consultants', 'Property Management'],
  'Hospitality & Events': ['Banquet Halls', 'Catering Services', 'Boutique Hotels', 'Fine Dining'],
  'Education & Coaching': ['Competitive Exam Academy', 'Computer Institute', 'Skill Training Center', 'Preschool'],
  'Automotive & Transport': ['Car Service & Detailing', 'EV Charging & Spares', 'Fleet & Logistics', 'Driving Schools'],
};

export interface CategoryWebsiteTemplate {
  category: string;
  layoutStyle: string;
  accentBg: string;
  accentText: string;
  surfaceTint: string;
  heroCta: string;
  sectionTitle: string;
  trustHighlight: string;
}

export const CATEGORY_SITE_TEMPLATES: Record<string, CategoryWebsiteTemplate> = {
  'Healthcare & Clinics': {
    category: 'Healthcare & Clinics',
    layoutStyle: 'Clinical Care & Appointment Microsite',
    accentBg: 'bg-teal-700',
    accentText: 'text-teal-700',
    surfaceTint: 'bg-teal-50/70',
    heroCta: 'Book Consultation',
    sectionTitle: 'Treatments & Clinical Facilities',
    trustHighlight: 'Patient-first diagnostics with scheduled follow-up reminders',
  },
  'Solar & Industrial': {
    category: 'Solar & Industrial',
    layoutStyle: 'Engineering & Technical Specification Microsite',
    accentBg: 'bg-blue-700',
    accentText: 'text-blue-700',
    surfaceTint: 'bg-blue-50/70',
    heroCta: 'Request Site Survey',
    sectionTitle: 'Engineering Capabilities & Products',
    trustHighlight: 'Certified installation, AMC scheduling, and technical support',
  },
  'Home & Local Services': {
    category: 'Home & Local Services',
    layoutStyle: 'Rapid Dispatch & Service Booking Microsite',
    accentBg: 'bg-slate-900',
    accentText: 'text-slate-900',
    surfaceTint: 'bg-slate-100/80',
    heroCta: 'Schedule Technician',
    sectionTitle: 'Service Packages & Coverage',
    trustHighlight: 'Transparent quotes with on-time doorstep technicians',
  },
  'Retail & Electronics': {
    category: 'Retail & Electronics',
    layoutStyle: 'Showroom Catalogue & Direct Order Microsite',
    accentBg: 'bg-indigo-700',
    accentText: 'text-indigo-700',
    surfaceTint: 'bg-indigo-50/70',
    heroCta: 'Enquire on WhatsApp',
    sectionTitle: 'Featured Products & Brands',
    trustHighlight: 'Genuine warranty products with local after-sales support',
  },
  'Hospitality & Events': {
    category: 'Hospitality & Events',
    layoutStyle: 'Venue Showcase & Booking Inquiry Microsite',
    accentBg: 'bg-amber-700',
    accentText: 'text-amber-700',
    surfaceTint: 'bg-amber-50/70',
    heroCta: 'Check Date Availability',
    sectionTitle: 'Packages & Venue Facilities',
    trustHighlight: 'Dedicated event coordination and customized menus',
  },
  'Education & Coaching': {
    category: 'Education & Coaching',
    layoutStyle: 'Batch Schedule & Admission Microsite',
    accentBg: 'bg-emerald-700',
    accentText: 'text-emerald-700',
    surfaceTint: 'bg-emerald-50/70',
    heroCta: 'Request Batch Brochure',
    sectionTitle: 'Courses & Mentorship Programs',
    trustHighlight: 'Structured curriculum with weekend doubt-clearing sessions',
  },
  'Real Estate & Builders': {
    category: 'Real Estate & Builders',
    layoutStyle: 'Property Showcase & Site Visit Microsite',
    accentBg: 'bg-cyan-800',
    accentText: 'text-cyan-800',
    surfaceTint: 'bg-cyan-50/70',
    heroCta: 'Book Site Visit',
    sectionTitle: 'Featured Projects & Advisory Services',
    trustHighlight: 'RERA-registered properties with transparent legal due diligence',
  },
  'Automotive & Transport': {
    category: 'Automotive & Transport',
    layoutStyle: 'Service Bay & Fleet Booking Microsite',
    accentBg: 'bg-zinc-900',
    accentText: 'text-zinc-900',
    surfaceTint: 'bg-zinc-100/80',
    heroCta: 'Book Service Bay',
    sectionTitle: 'Workshop & Fleet Services',
    trustHighlight: 'Genuine OEM spares with scheduled maintenance reminders',
  },
};

export function getCategoryTemplate(category: string): CategoryWebsiteTemplate {
  return CATEGORY_SITE_TEMPLATES[category] || CATEGORY_SITE_TEMPLATES['Solar & Industrial'];
}

export const PLAN_RANK: Record<PlanTier, number> = {
  Standard: 0,
  Royal: 1,
  Premium: 2,
  'Super Premium': 3,
};

export const ROLE_RANK: Record<UserRole, number> = {
  customer: 0,
  sub_admin: 1,
  admin: 2,
  owner: 3,
  super_owner: 4,
};

export const ROLE_LABELS: Record<UserRole, string> = {
  super_owner: 'Super Owner',
  owner: 'Owner',
  admin: 'Admin',
  sub_admin: 'Sub Admin',
  customer: 'Customer',
};

export function canAccessAdminTab(role: UserRole, tab: AdminTab): boolean {
  const rank = ROLE_RANK[role];
  switch (tab) {
    case 'overview':
    case 'my_businesses':
    case 'website_builder':
    case 'inquiries':
    case 'reminders':
      return rank >= 0;
    case 'kyc':
    case 'ads_news':
    case 'search_logs':
    case 'activity_logs':
      return rank >= 1; // Sub Admin+
    case 'excel':
    case 'feature_locks':
    case 'users':
    case 'growth':
      return rank >= 2; // Admin+
    case 'revenue':
    case 'white_label':
    case 'license_keys':
      return rank >= 3; // Owner & Super Owner
    default:
      return false;
  }
}

export function isFeatureUnlocked(
  featureKey: FeatureKey,
  role: UserRole,
  planTier: PlanTier,
  locks: Record<FeatureKey, FeatureLockConfig>,
): { unlocked: boolean; reason?: string } {
  const cfg = locks[featureKey];
  if (!cfg) return { unlocked: true };
  if (ROLE_RANK[role] >= ROLE_RANK.admin && !cfg.globallyLocked) {
    return { unlocked: true };
  }
  if (cfg.globallyLocked) {
    return {
      unlocked: false,
      reason: `${cfg.label} is currently locked by the platform administrator.`,
    };
  }
  if (PLAN_RANK[planTier] < PLAN_RANK[cfg.minPlan]) {
    return {
      unlocked: false,
      reason: `Requires ${cfg.minPlan} plan or higher (current: ${planTier}).`,
    };
  }
  return { unlocked: true };
}

export function extractYouTubeId(url: string | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
  ];
  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match && match[1]) return match[1];
  }
  return null;
}

export function computeExperienceYears(startYear: number, currentYear = new Date().getFullYear()): number {
  if (!Number.isFinite(startYear) || startYear < 1900 || startYear > currentYear) return 1;
  return Math.max(1, currentYear - Math.floor(startYear));
}

export function parseTimeToMinutes(timeStr: string): number | null {
  const clean = timeStr.trim().toUpperCase();
  const match = clean.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3];
  if (minutes < 0 || minutes > 59 || hours < 0 || hours > 23) return null;
  if (period === 'PM' && hours < 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export function isBusinessOpenNow(openTime: string, closeTime: string, now = new Date()): boolean {
  const openMin = parseTimeToMinutes(openTime);
  const closeMin = parseTimeToMinutes(closeTime);
  if (openMin === null || closeMin === null) return true;
  const currentMin = now.getHours() * 60 + now.getMinutes();
  if (closeMin >= openMin) {
    return currentMin >= openMin && currentMin <= closeMin;
  }
  return currentMin >= openMin || currentMin <= closeMin;
}

export function normalizeDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/\s+/g, '');
}

export function validateDomainName(raw: string): boolean {
  const domain = normalizeDomain(raw);
  if (domain.length < 4 || domain.length > 120) return false;
  return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z]{2,})+$/.test(domain);
}

export function sanitizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  const fullNumber = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

export function generateLicenseKey(
  planTier: 'Royal' | 'Premium' | 'Super Premium' | 'White-Label',
  randomFn: () => number = Math.random,
): string {
  const prefixMap: Record<typeof planTier, string> = {
    Royal: 'RYL',
    Premium: 'PRM',
    'Super Premium': 'SPR',
    'White-Label': 'WLB',
  };
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const block = () =>
    Array.from({ length: 4 }, () => alphabet[Math.floor(randomFn() * alphabet.length)]).join('');
  return `BG-${prefixMap[planTier]}-${block()}-${block()}-${block()}`;
}

export function computeBusinessRating(
  input?: BusinessReview[] | BusinessListing,
): {
  average: number;
  count: number;
} {
  const reviews = Array.isArray(input) ? input : input?.reviews;
  if (!reviews || reviews.length === 0) return { average: 0, count: 0 };
  const valid = reviews.filter((r) => Number.isFinite(r.rating) && r.rating >= 1 && r.rating <= 5);
  if (valid.length === 0) return { average: 0, count: 0 };
  const sum = valid.reduce((acc, r) => acc + r.rating, 0);
  return {
    average: Math.round((sum / valid.length) * 10) / 10,
    count: valid.length,
  };
}

export function isSafeHttpUrl(raw: string | undefined): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function aggregateTopKeywords(
  logs: SearchKeywordLog[],
  maxItems = 6,
): { keyword: string; count: number; lastDate: string }[] {
  const map = new Map<string, { keyword: string; count: number; lastDate: string }>();
  for (const log of logs) {
    const key = log.keyword.trim().toLowerCase();
    if (!key) continue;
    const prev = map.get(key);
    if (prev) {
      prev.count += 1;
      if (log.searchedDate > prev.lastDate) prev.lastDate = log.searchedDate;
    } else {
      map.set(key, { keyword: log.keyword.trim(), count: 1, lastDate: log.searchedDate });
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.count - a.count || b.lastDate.localeCompare(a.lastDate))
    .slice(0, maxItems);
}

export function filterBusinesses(
  businesses: BusinessListing[],
  filters: {
    query?: string;
    category?: string;
    city?: string;
    tier?: PlanTier | 'All';
    verifiedOnly?: boolean;
    openNowOnly?: boolean;
    savedOnly?: boolean;
    savedIds?: Set<string> | string[];
    sortBy?: DirectorySortOption;
  },
): BusinessListing[] {
  const q = (filters.query || '').trim().toLowerCase();
  const cat = filters.category || 'All';
  const city = filters.city || 'All';
  const tier = filters.tier || 'All';
  const sortBy = filters.sortBy || 'featured';
  const savedSet =
    filters.savedIds instanceof Set
      ? filters.savedIds
      : Array.isArray(filters.savedIds)
        ? new Set(filters.savedIds)
        : null;

  return businesses
    .filter((b) => {
      if (b.status === 'suspended') return false;
      if (cat !== 'All' && b.category !== cat) return false;
      if (city !== 'All' && b.city.toLowerCase() !== city.toLowerCase()) return false;
      if (tier !== 'All' && b.tier !== tier) return false;
      if (filters.verifiedOnly && !b.verified) return false;
      if (filters.openNowOnly && !isBusinessOpenNow(b.openTime, b.closeTime)) return false;
      if (filters.savedOnly && savedSet && !savedSet.has(b.id)) return false;
      if (!q) return true;
      const haystack = [
        b.businessName,
        b.category,
        b.subCategory,
        b.ownerName,
        b.address,
        b.village || '',
        b.city,
        b.state,
        b.details,
        b.customDomain || '',
        ...b.services,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    })
    .sort((a, b) => {
      if (sortBy === 'rating') {
        const ra = computeBusinessRating(a.reviews);
        const rb = computeBusinessRating(b.reviews);
        if (rb.average !== ra.average) return rb.average - ra.average;
        if (rb.count !== ra.count) return rb.count - ra.count;
      } else if (sortBy === 'experience') {
        if (a.experienceStartYear !== b.experienceStartYear) {
          return a.experienceStartYear - b.experienceStartYear;
        }
      } else if (sortBy === 'newest') {
        return b.createdAt.localeCompare(a.createdAt);
      } else if (sortBy === 'name') {
        return a.businessName.localeCompare(b.businessName);
      }
      const tierDiff = PLAN_RANK[b.tier] - PLAN_RANK[a.tier];
      if (tierDiff !== 0) return tierDiff;
      if (a.verified !== b.verified) return a.verified ? -1 : 1;
      return a.businessName.localeCompare(b.businessName);
    });
}

export interface BusinessFormInput {
  businessName: string;
  businessType: BusinessType;
  category: string;
  subCategory: string;
  ownerName: string;
  address: string;
  village?: string;
  city: string;
  state: string;
  mobile: string;
  alternateNo?: string;
  whatsappNo: string;
  details: string;
  servicesText: string;
  experienceStartYear: number;
  openTime: string;
  closeTime: string;
  customDomain?: string;
  videoUrl?: string;
}

export function validateBusinessForm(input: BusinessFormInput): string[] {
  const errors: string[] = [];
  if (input.businessName.trim().length < 2 || input.businessName.trim().length > 120) {
    errors.push('Business name must be between 2 and 120 characters.');
  }
  if (input.ownerName.trim().length < 2) {
    errors.push('Owner name is required.');
  }
  if (input.address.trim().length < 2 || input.city.trim().length < 2 || input.state.trim().length < 2) {
    errors.push('Address, city, and state are required.');
  }
  if (sanitizePhone(input.mobile).length < 7 || sanitizePhone(input.whatsappNo).length < 7) {
    errors.push('Valid mobile and WhatsApp numbers (at least 7 digits) are required.');
  }
  if (input.details.trim().length < 5) {
    errors.push('Please describe your services or products (at least 5 characters).');
  }
  if (input.experienceStartYear < 1900 || input.experienceStartYear > new Date().getFullYear()) {
    errors.push('Experience start year must be valid.');
  }
  if (input.customDomain && input.customDomain.trim().length > 0 && !validateDomainName(input.customDomain)) {
    errors.push('Custom domain must look like example.in or shop.bazaargrid.in.');
  }
  return errors;
}

export function parseImportedBusinessRows(
  rows: Record<string, unknown>[],
  ownerId: string,
): { valid: BusinessListing[]; skipped: number } {
  const valid: BusinessListing[] = [];
  let skipped = 0;
  const nowIso = new Date().toISOString();

  rows.forEach((row, index) => {
    const businessName = String(row.businessName || row['Business Name'] || '').trim().slice(0, 120);
    const ownerName = String(row.ownerName || row['Owner Name'] || '').trim().slice(0, 100);
    const category = String(row.category || row['Category'] || 'Home & Local Services').trim().slice(0, 60);
    const subCategory = String(row.subCategory || row['Sub Category'] || 'General').trim().slice(0, 60);
    const city = String(row.city || row['City'] || '').trim().slice(0, 80);
    const state = String(row.state || row['State'] || 'Maharashtra').trim().slice(0, 80);
    const mobile = sanitizePhone(String(row.mobile || row['Mobile'] || '')).slice(0, 24);
    const whatsappNo = sanitizePhone(String(row.whatsappNo || row['WhatsApp'] || mobile)).slice(0, 24);
    const address = String(row.address || row['Address'] || `${city}, ${state}`).trim().slice(0, 240);
    const details = String(row.details || row['Details'] || `${category} specialist in ${city}.`).trim().slice(0, 2000);

    if (businessName.length < 2 || ownerName.length < 2 || city.length < 2 || mobile.length < 7) {
      skipped += 1;
      return;
    }

    const rawType = String(row.businessType || row['Type'] || 'Service').trim();
    const allowedTypes: BusinessType[] = ['Service', 'Product', 'Both', 'B2B', 'B2C'];
    const businessType: BusinessType = allowedTypes.includes(rawType as BusinessType)
      ? (rawType as BusinessType)
      : 'Service';

    const rawServices = String(row.services || row['Services'] || subCategory);
    const services = rawServices
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);

    const startYear = Number(row.experienceStartYear || row['Start Year'] || 2020);
    const domainRaw = String(row.customDomain || row['Domain'] || '').trim();
    const customDomain = domainRaw && validateDomainName(domainRaw) ? normalizeDomain(domainRaw) : '';

    valid.push({
      id: `imp_${Date.now()}_${index}`,
      ownerId,
      businessName,
      businessType,
      category,
      subCategory,
      ownerName,
      address,
      village: String(row.village || row['Village'] || '').trim().slice(0, 80),
      city,
      state,
      mobile,
      alternateNo: sanitizePhone(String(row.alternateNo || row['Alternate No'] || '')).slice(0, 24),
      whatsappNo,
      details,
      services: services.length > 0 ? services : [subCategory],
      experienceStartYear: Number.isFinite(startYear) && startYear >= 1900 && startYear <= 2030 ? startYear : 2020,
      openTime: String(row.openTime || row['Open Time'] || '09:30 AM').trim().slice(0, 16),
      closeTime: String(row.closeTime || row['Close Time'] || '08:30 PM').trim().slice(0, 16),
      bigPhotoUrl: '/src/assets/images/hero_business_district_1796622295162.jpg',
      photos: [],
      videoUrl: String(row.videoUrl || row['Video URL'] || '').trim().slice(0, 500),
      verified: false,
      tier: 'Standard',
      customDomain,
      websiteEnabled: Boolean(customDomain),
      websiteTagline: `Trusted ${subCategory} in ${city}`,
      websiteTheme: category,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  });

  return { valid, skipped };
}

export function formatIsoDate(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function calculateBulkReminderDispatch(
  scheduledCount: number,
  currentBalance: number,
): { dispatchable: number; remainingBalance: number; shortfall: number } {
  const safeScheduled = Math.max(0, Math.floor(scheduledCount));
  const safeBalance = Math.max(0, Math.floor(currentBalance));
  const dispatchable = Math.min(safeScheduled, safeBalance);
  return {
    dispatchable,
    remainingBalance: safeBalance - dispatchable,
    shortfall: Math.max(0, safeScheduled - safeBalance),
  };
}
