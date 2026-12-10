import dns from 'node:dns/promises';
import type { DomainDnsCheckResult } from '../src/types/directory.ts';
import { normalizeDomain, validateDomainName } from '../src/utils/domain.ts';

const BLOCKED_HOST_SUFFIXES = ['.local', '.internal', '.localhost', '.home.arpa'];
const IPV4_PATTERN = /^\d{1,3}(\.\d{1,3}){3}$/;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('DNS lookup timed out')), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export function isAllowedPublicHostname(rawDomain: string): boolean {
  const domain = normalizeDomain(rawDomain);
  if (!validateDomainName(domain)) return false;
  if (domain === 'localhost' || IPV4_PATTERN.test(domain)) return false;
  if (BLOCKED_HOST_SUFFIXES.some((suffix) => domain.endsWith(suffix))) return false;
  return true;
}

export async function verifyCustomDomainDns(
  rawDomain: string,
  recommendedTarget = 'cname.bazaargrid.in',
): Promise<DomainDnsCheckResult> {
  const domain = normalizeDomain(rawDomain);
  const checkedAt = new Date().toISOString();

  if (!isAllowedPublicHostname(domain)) {
    return {
      domain,
      valid: false,
      resolved: false,
      cnameRecords: [],
      aRecords: [],
      txtRecords: [],
      recommendedTarget,
      checkedAt,
      message: 'Invalid public domain name. Use a standard domain like myclinic.in or shop.bazaargrid.in.',
    };
  }

  const [cnameRes, aRes, txtRes] = await Promise.allSettled([
    withTimeout(dns.resolveCname(domain), 3500),
    withTimeout(dns.resolve4(domain), 3500),
    withTimeout(dns.resolveTxt(domain), 3500),
  ]);

  const cnameRecords = cnameRes.status === 'fulfilled' ? cnameRes.value : [];
  const aRecords = aRes.status === 'fulfilled' ? aRes.value : [];
  const txtRecords =
    txtRes.status === 'fulfilled' ? txtRes.value.map((chunks) => chunks.join('')) : [];

  const pointsToPlatform =
    domain.endsWith('.bazaargrid.in') ||
    cnameRecords.some((c) => c.toLowerCase().includes('bazaargrid')) ||
    txtRecords.some((t) => t.toLowerCase().includes('bazaargrid-verify'));

  const resolved = cnameRecords.length > 0 || aRecords.length > 0 || pointsToPlatform;

  let message: string;
  if (domain.endsWith('.bazaargrid.in')) {
    message = `Managed subdomain ${domain} is active and automatically routed with SSL.`;
  } else if (pointsToPlatform) {
    message = `Verified! DNS records for ${domain} point to BazaarGrid (${cnameRecords.join(', ') || 'TXT verified'}).`;
  } else if (resolved) {
    message = `Domain ${domain} resolves (${aRecords[0] || cnameRecords[0]}). Add CNAME -> ${recommendedTarget} to connect your One-Page Website.`;
  } else {
    message = `No live DNS records found yet for ${domain}. Point CNAME @ / www to ${recommendedTarget} in your registrar.`;
  }

  return {
    domain,
    valid: true,
    resolved,
    cnameRecords,
    aRecords,
    txtRecords: txtRecords.slice(0, 5),
    recommendedTarget,
    checkedAt,
    message,
  };
}
