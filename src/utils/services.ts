import type { BusinessListing, HomeServicePackage } from '../types/directory.ts';
import { computeBusinessRating } from './domain.ts';

export const HOME_SERVICE_PACKAGES: HomeServicePackage[] = [
  {
    id: 'pkg_ac_foam_jet',
    title: 'Split / Window AC Foam-Jet Service',
    category: 'Home & Local Services',
    subCategory: 'AC & Appliance Repair',
    basePriceInr: 599,
    durationLabel: '60 mins',
    warrantyLabel: '30-day service warranty',
    summary: 'High-pressure foam jet cleaning of cooling coil, drain tray flush, filter wash, and gas pressure diagnostics.',
    inclusions: [
      'Indoor & outdoor coil foam jet wash',
      'Drain line & tray anti-clog flushing',
      'Cooling airflow & gas pressure check',
      'Zero-mess AC jacket protection cover',
    ],
    addOns: [
      { id: 'addon_anti_rust', label: 'Anti-rust coil spray protection', priceInr: 249 },
      { id: 'addon_gas_check', label: 'Nitrogen leak test & valve seal', priceInr: 399 },
      { id: 'addon_stabilizer', label: 'Stabilizer & MCB load check', priceInr: 149 },
    ],
    popular: true,
  },
  {
    id: 'pkg_kitchen_3d_visit',
    title: 'Modular Kitchen 3D Measurement & Quote',
    category: 'Home & Local Services',
    subCategory: 'Interior & Modular Kitchen',
    basePriceInr: 0,
    durationLabel: '45 mins',
    warrantyLabel: '10-yr BWP ply warranty',
    summary: 'On-site laser measurement, BWP marine ply laminate sample showcase, and itemized 3D kitchen estimate.',
    inclusions: [
      'Laser site measurement by interior engineer',
      'BWP plywood & Hettich/Hafele hardware samples',
      'Itemized factory-finish quotation within 24 hrs',
      'Free 3D layout walkthrough preview',
    ],
    addOns: [
      { id: 'addon_wardrobe_quote', label: 'Include bedroom wardrobe measurement', priceInr: 0 },
      { id: 'addon_false_ceiling', label: 'Include false ceiling lighting layout', priceInr: 299 },
    ],
    popular: true,
  },
  {
    id: 'pkg_solar_subsidy_survey',
    title: 'Rooftop Solar PM Surya Ghar Site Survey',
    category: 'Solar & Industrial',
    subCategory: 'Solar EPC & Panels',
    basePriceInr: 0,
    durationLabel: '45 mins',
    warrantyLabel: '25-yr panel output warranty',
    summary: 'MNRE engineer roof shading audit, 3kW–10kW generation estimate, and ₹78,000 subsidy eligibility filing check.',
    inclusions: [
      'Roof load & shadow analysis report',
      'Monthly electricity bill savings projection',
      'MSEDCL net-metering & subsidy paperwork checklist',
    ],
    addOns: [
      { id: 'addon_thermal_scan', label: 'Thermal hotspot inspection (existing plant)', priceInr: 499 },
      { id: 'addon_earthing_test', label: 'AC/DC earthing & surge arrester test', priceInr: 349 },
    ],
    popular: true,
  },
  {
    id: 'pkg_cctv_setup',
    title: '4-Camera HD / IP CCTV Installation Visit',
    category: 'Retail & Electronics',
    subCategory: 'Computers & CCTV',
    basePriceInr: 1499,
    durationLabel: '2–3 hrs',
    warrantyLabel: '1-yr installation warranty',
    summary: 'Professional mounting, concealed cabling, DVR/NVR setup, and mobile live-view configuration for shops & homes.',
    inclusions: [
      '4-camera wall/ceiling bracket installation',
      'DVR/NVR hard-disk & mobile app pairing',
      'Night-vision angle calibration',
    ],
    addOns: [
      { id: 'addon_extra_cam', label: 'Install 2 additional cameras', priceInr: 699 },
      { id: 'addon_biometric', label: 'Configure biometric attendance terminal', priceInr: 799 },
    ],
  },
  {
    id: 'pkg_car_ev_service',
    title: 'Multi-Brand Car Periodic Service & EV Scan',
    category: 'Automotive & Transport',
    subCategory: 'EV Charging & Repair',
    basePriceInr: 1999,
    durationLabel: '90 mins',
    warrantyLabel: '6-month / 5,000 km warranty',
    summary: '40-point multi-brand inspection, OBD-II / EV battery SOH scan, brake pad cleaning, and doorstep pickup option.',
    inclusions: [
      'Full OBD-II fault & EV battery health diagnostic',
      'Air & cabin filter cleaning + fluid top-up',
      'Brake inspection, wheel balancing & wash',
    ],
    addOns: [
      { id: 'addon_doorstep_pickup', label: 'Insured doorstep pickup & drop', priceInr: 299 },
      { id: 'addon_ac_disinfect', label: 'Car AC vent anti-bacterial sanitization', priceInr: 449 },
    ],
  },
  {
    id: 'pkg_dental_health_check',
    title: 'Family Dental Scaling & Preventive Checkup',
    category: 'Healthcare & Clinics',
    subCategory: 'Multi-Specialty Clinic',
    basePriceInr: 799,
    durationLabel: '40 mins',
    warrantyLabel: 'Certified specialist clinic',
    summary: 'Ultrasonic dental scaling, digital oral scan, blood pressure & fasting sugar screening at verified clinic.',
    inclusions: [
      'Senior dentist consultation & digital scan',
      'Ultrasonic scaling & polishing session',
      'Preventive vitals & ECG screening option',
    ],
    addOns: [
      { id: 'addon_home_blood', label: 'Home blood sample collection (CBC + HbA1c)', priceInr: 599 },
      { id: 'addon_second_member', label: 'Add 2nd family member screening', priceInr: 649 },
    ],
  },
];

export const BOOKING_TIME_SLOTS: Array<{
  window: 'Morning' | 'Afternoon' | 'Evening';
  slots: string[];
}> = [
  { window: 'Morning', slots: ['09:00 AM – 10:30 AM', '10:30 AM – 12:00 PM'] },
  { window: 'Afternoon', slots: ['12:30 PM – 02:00 PM', '02:30 PM – 04:00 PM'] },
  { window: 'Evening', slots: ['04:30 PM – 06:00 PM', '06:00 PM – 07:30 PM'] },
];

export interface BookingDateOption {
  isoDate: string;
  dayShort: string;
  dateLabel: string;
  availability: 'Available' | 'Fast Filling' | 'High Demand';
}

export function generateUpcomingBookingDates(
  count = 6,
  fromDate = new Date(),
): BookingDateOption[] {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const list: BookingDateOption[] = [];

  for (let i = 0; i < count; i++) {
    const d = new Date(fromDate.getTime() + i * 86400000);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const dayShort = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : days[d.getDay()];
    const availability: BookingDateOption['availability'] =
      i === 0 ? 'Fast Filling' : d.getDay() === 0 || d.getDay() === 6 ? 'High Demand' : 'Available';
    list.push({
      isoDate: `${yyyy}-${mm}-${dd}`,
      dayShort,
      dateLabel: `${d.getDate()} ${months[d.getMonth()]}`,
      availability,
    });
  }
  return list;
}

export interface BookingPriceBreakdown {
  baseAmountInr: number;
  addOnsAmountInr: number;
  subtotalInr: number;
  gstInr: number;
  totalAmountInr: number;
  selectedAddOnLabels: string[];
}

export function findServicePackage(packageId: string): HomeServicePackage | undefined {
  return HOME_SERVICE_PACKAGES.find((p) => p.id === packageId);
}

export function calculateBookingTotal(
  pkg: HomeServicePackage,
  selectedAddOnIds: string[] = [],
  quantity = 1,
  gstPercent = 18,
): BookingPriceBreakdown {
  const safeQty = Math.min(10, Math.max(1, Math.round(quantity || 1)));
  const uniqueIds = new Set(selectedAddOnIds);
  const matchedAddOns = pkg.addOns.filter((a) => uniqueIds.has(a.id));

  const baseAmountInr = Math.round(pkg.basePriceInr * safeQty);
  const addOnsAmountInr = matchedAddOns.reduce((sum, a) => sum + Math.round(a.priceInr), 0);
  const subtotalInr = baseAmountInr + addOnsAmountInr;
  const gstInr = subtotalInr > 0 ? Math.round((subtotalInr * Math.max(0, gstPercent)) / 100) : 0;
  const totalAmountInr = subtotalInr + gstInr;

  return {
    baseAmountInr,
    addOnsAmountInr,
    subtotalInr,
    gstInr,
    totalAmountInr,
    selectedAddOnLabels: matchedAddOns.map((a) => a.label),
  };
}

const TIER_MATCH_BONUS: Record<BusinessListing['tier'], number> = {
  'Super Premium': 24,
  Premium: 18,
  Royal: 12,
  Standard: 4,
};

/**
 * Sulekha-style algorithmic provider matching:
 * Scores active businesses by category match, city proximity, KYC verification,
 * membership tier, and verified customer rating.
 */
export function matchBusinessesForQuote(
  businesses: BusinessListing[],
  criteria: { category: string; subService?: string; city?: string; limit?: number },
): BusinessListing[] {
  const catLower = criteria.category.trim().toLowerCase();
  const subLower = (criteria.subService || '').trim().toLowerCase();
  const cityLower = (criteria.city || '').trim().toLowerCase();
  const maxMatches = Math.min(6, Math.max(1, criteria.limit || 3));

  const active = businesses.filter((b) => b.status === 'active');
  const scored = active.map((biz) => {
    let score = 0;
    const bizCat = biz.category.toLowerCase();
    const bizSub = biz.subCategory.toLowerCase();
    const bizCity = biz.city.toLowerCase();
    const servicesText = biz.services.join(' ').toLowerCase();

    if (catLower && bizCat === catLower) score += 60;
    else if (catLower && (bizCat.includes(catLower) || servicesText.includes(catLower))) score += 30;

    if (subLower && (bizSub.includes(subLower) || servicesText.includes(subLower))) score += 25;

    if (cityLower && cityLower !== 'all' && bizCity === cityLower) score += 20;

    if (biz.verified) score += 15;
    score += TIER_MATCH_BONUS[biz.tier] || 0;

    const rating = computeBusinessRating(biz);
    score += Math.round(rating.average * 2);

    return { biz, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, maxMatches).map((entry) => entry.biz);
}
