import type { BusinessListing } from '../types/directory';

function sanitizeVCardValue(value: string): string {
  return value
    .replace(/\r?\n/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .trim();
}

export function buildBusinessShareUrl(
  business: Pick<BusinessListing, 'id' | 'customDomain'>,
  origin = typeof window !== 'undefined' ? window.location.origin : 'https://bazaargrid.in',
): string {
  const siteSlug = (business.customDomain || business.id).trim();
  const base = origin.replace(/\/+$/, '');
  return `${base}/?site=${encodeURIComponent(siteSlug)}`;
}

export function buildBusinessVCard(
  business: BusinessListing,
  shareUrl?: string,
): string {
  const url = shareUrl || buildBusinessShareUrl(business);
  const adrParts = [
    '',
    '',
    sanitizeVCardValue(
      [business.address, business.village].filter(Boolean).join(', '),
    ),
    sanitizeVCardValue(business.city),
    sanitizeVCardValue(business.state),
    '',
    'India',
  ].join(';');

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${sanitizeVCardValue(business.businessName)}`,
    `N:${sanitizeVCardValue(business.ownerName)};;;;`,
    `ORG:${sanitizeVCardValue(business.businessName)};${sanitizeVCardValue(business.category)}`,
    `TITLE:${sanitizeVCardValue(business.subCategory)}`,
    `TEL;TYPE=WORK,VOICE:${business.mobile.replace(/[^\d+]/g, '')}`,
  ];

  if (business.whatsappNo) {
    lines.push(`TEL;TYPE=CELL:${business.whatsappNo.replace(/[^\d+]/g, '')}`);
  }
  if (business.alternateNo) {
    lines.push(`TEL;TYPE=WORK:${business.alternateNo.replace(/[^\d+]/g, '')}`);
  }

  lines.push(`ADR;TYPE=WORK:${adrParts}`);
  lines.push(`URL:${url}`);
  lines.push(
    `NOTE:${sanitizeVCardValue(
      `Hours: ${business.openTime} - ${business.closeTime} | Services: ${business.services.join(', ')}`,
    )}`,
  );
  lines.push('END:VCARD');
  return lines.join('\r\n');
}

export function downloadBusinessVCard(business: BusinessListing, shareUrl?: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const content = buildBusinessVCard(business, shareUrl);
  const blob = new Blob([content], { type: 'text/vcard;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = business.businessName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
  link.href = objectUrl;
  link.download = `${safeName || 'business'}.vcf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}
