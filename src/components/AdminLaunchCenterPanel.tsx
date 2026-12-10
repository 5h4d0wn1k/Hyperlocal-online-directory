import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Rocket,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type { WhiteLabelTenant } from '../types/directory';
import { normalizeDomain } from '../utils/domain';
import { isValidSha256Fingerprint } from '../utils/seo';
import { PWAInstallButton } from './PWAInstallButton';

interface AdminLaunchCenterPanelProps {
  whiteLabels: WhiteLabelTenant[];
  activeWhiteLabelId: string;
  userUid: string;
  liveBusinessesCount: number;
  liveMicrositesCount: number;
  onCreateWhiteLabel: (tenant: WhiteLabelTenant) => void;
  onActivateWhiteLabel: (id: string) => void;
  onUpdateWhiteLabel: (id: string, patch: Partial<WhiteLabelTenant>) => void;
}

export function AdminLaunchCenterPanel({
  whiteLabels,
  activeWhiteLabelId,
  userUid,
  liveBusinessesCount,
  liveMicrositesCount,
  onCreateWhiteLabel,
  onActivateWhiteLabel,
  onUpdateWhiteLabel,
}: AdminLaunchCenterPanelProps) {
  const activeWl = whiteLabels.find((w) => w.id === activeWhiteLabelId) || whiteLabels[0];

  const [devicePreview, setDevicePreview] = useState<'webview' | 'android' | 'ios'>('android');
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Active tenant Play Store & App Store configuration form
  const [pkgDraft, setPkgDraft] = useState(activeWl?.androidPackageId || '');
  const [shaDraft, setShaDraft] = useState(activeWl?.androidSha256Fingerprint || '');
  const [iosDraft, setIosDraft] = useState(activeWl?.iosBundleId || '');
  const [domainDraft, setDomainDraft] = useState(activeWl?.domain || '');
  const [launchSavedMsg, setLaunchSavedMsg] = useState('');

  // Create new white-label tenant form
  const [wlBrand, setWlBrand] = useState('');
  const [wlDomain, setWlDomain] = useState('');
  const [wlAccent, setWlAccent] = useState('#1d4ed8');
  const [wlPhone, setWlPhone] = useState('');
  const [wlAndroid, setWlAndroid] = useState('');
  const [wlIos, setWlIos] = useState('');

  useEffect(() => {
    if (!activeWl) return;
    setPkgDraft(activeWl.androidPackageId);
    setShaDraft(activeWl.androidSha256Fingerprint || '');
    setIosDraft(activeWl.iosBundleId);
    setDomainDraft(activeWl.domain);
    setLaunchSavedMsg('');
  }, [activeWl?.id]);

  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : `https://${activeWl?.domain || 'bazaargrid.in'}`;

  const shaValid = !shaDraft.trim() || isValidSha256Fingerprint(shaDraft);

  const handleSavePlayStoreConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWl) return;
    if (shaDraft.trim() && !isValidSha256Fingerprint(shaDraft)) {
      setLaunchSavedMsg(
        'Enter a valid 32-byte colon-separated SHA-256 fingerprint (e.g. 14:6D:E9:... from Play Console).',
      );
      return;
    }
    onUpdateWhiteLabel(activeWl.id, {
      androidPackageId: pkgDraft.trim() || activeWl.androidPackageId,
      androidSha256Fingerprint: shaDraft.trim().toUpperCase(),
      iosBundleId: iosDraft.trim() || activeWl.iosBundleId,
      domain: domainDraft.trim() ? normalizeDomain(domainDraft) : activeWl.domain,
    });
    setLaunchSavedMsg(
      'Saved! /.well-known/assetlinks.json and Play Store TWA manifest are updated live.',
    );
  };

  const handleCopyOrigin = async () => {
    try {
      await navigator.clipboard.writeText(currentOrigin);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="space-y-6" data-testid="launch-center-panel">
      {/* 1. Website, SEO & Play Store Launch Readiness Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-blue-700 flex items-center gap-1.5">
              <Rocket className="w-3.5 h-3.5" />
              Website, PWA & Google Play Store Launch Center
            </p>
            <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
              Publish Your SaaS on Web, Android Play Store & iOS
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-2xl">
              Your platform is configured as an installable Progressive Web App (PWA) with live SEO
              sitemap, OpenGraph social cards, and Google Play Trusted Web Activity (TWA) asset
              verification.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <PWAInstallButton brandName={activeWl?.brandName || 'BazaarGrid'} />
            <button
              type="button"
              onClick={handleCopyOrigin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedUrl ? 'URL Copied' : 'Copy Live URL'}
            </button>
          </div>
        </div>

        {/* Live Endpoint Verification Links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {[
            {
              title: 'PWA Web Manifest',
              href: '/manifest.webmanifest',
              detail: 'Icons (192/512/maskable) & standalone app mode',
            },
            {
              title: 'Play Store AssetLinks',
              href: '/.well-known/assetlinks.json',
              detail: 'Hides browser bar inside Android Play Store TWA',
            },
            {
              title: 'Dynamic SEO Sitemap',
              href: '/sitemap.xml',
              detail: `${liveBusinessesCount} listings · ${liveMicrositesCount} microsites indexed`,
            },
            {
              title: 'Search Engine Robots',
              href: '/robots.txt',
              detail: 'Guides Googlebot to crawl public pages only',
            },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-3.5 bg-slate-50 border border-slate-200 rounded-lg hover:border-blue-600 transition-colors flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  {item.title}
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-700 shrink-0" />
              </div>
              <p className="text-[11px] text-slate-600">{item.detail}</p>
              <p className="font-mono text-[11px] text-blue-700 truncate">{item.href}</p>
            </a>
          ))}
        </div>
      </div>

      {/* 2. Google Play Store TWA Setup & Social Share Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSavePlayStoreConfig}
          className="lg:col-span-7 min-w-0 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Google Play Store (TWA) & iOS Package Configuration</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure your Android Package ID and Play Console SHA-256 certificate fingerprint to
                verify domain ownership automatically.
              </p>
            </div>
            {activeWl && (
              <a
                href={`/api/whitelabel/${encodeURIComponent(activeWl.id)}/twa-manifest.json`}
                download={`${activeWl.id}-twa-manifest.json`}
                data-testid="download-twa-manifest-btn"
                className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Download Play Store TWA JSON
              </a>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Android Package ID (Play Console)
              </label>
              <input
                type="text"
                required
                value={pkgDraft}
                onChange={(e) => setPkgDraft(e.target.value)}
                placeholder="com.bazaargrid.directory"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                iOS Bundle ID (App Store Connect)
              </label>
              <input
                type="text"
                required
                value={iosDraft}
                onChange={(e) => setIosDraft(e.target.value)}
                placeholder="com.bazaargrid.ios"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-700 mb-1">
                Google Play App Signing SHA-256 Fingerprint (updates /.well-known/assetlinks.json)
              </label>
              <input
                type="text"
                value={shaDraft}
                onChange={(e) => setShaDraft(e.target.value)}
                placeholder="14:6D:E9:83:C5:73:06:50:... (32 hex pairs from Play Console → App Integrity)"
                className={`w-full px-3 py-2 text-xs font-mono border rounded-lg ${
                  shaValid ? 'border-slate-300' : 'border-rose-400 bg-rose-50/40'
                }`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-700 mb-1">
                Production Custom Domain (Web & Universal Links)
              </label>
              <input
                type="text"
                value={domainDraft}
                onChange={(e) => setDomainDraft(e.target.value)}
                placeholder="bazaargrid.in"
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 space-y-1.5 break-words">
            <p className="font-semibold text-slate-900">3-Step Play Store Launch Command</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Publish your live HTTPS URL (or connect your custom domain).</li>
              <li>
                Download <span className="font-mono text-slate-900 break-all">twa-manifest.json</span> above
                and run <span className="font-mono text-slate-900 break-all">npx @bubblewrap/cli build</span>{' '}
                (or upload your URL on PWABuilder) to generate a signed <span className="font-mono">.aab</span> bundle.
              </li>
              <li>
                Paste the SHA-256 fingerprint from Play Console → App Integrity here and click Save
                so Android launches full-screen without a browser URL bar.
              </li>
            </ol>
          </div>

          {launchSavedMsg && (
            <p className="text-xs font-medium text-emerald-700">{launchSavedMsg}</p>
          )}

          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
          >
            Save Play Store & Domain Config
          </button>
        </form>

        {/* Live OpenGraph Social Share Card Preview */}
        <div className="lg:col-span-5 min-w-0 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-700" />
              WhatsApp & Social Share Card Preview
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              How your website link appears when shared on WhatsApp, LinkedIn, X, and Google Search.
            </p>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
            <img
              src="/og-cover.jpg"
              alt="BazaarGrid OpenGraph social preview banner"
              referrerPolicy="no-referrer"
              className="w-full h-40 object-cover"
            />
            <div className="p-3.5 space-y-1">
              <p className="text-[11px] font-mono text-slate-500 uppercase truncate">
                {activeWl?.domain || 'bazaargrid.in'}
              </p>
              <p className="text-sm font-bold text-slate-900 leading-snug">
                {activeWl?.brandName || 'BazaarGrid'} — Online Directory, Jobs, Property & Websites
              </p>
              <p className="text-xs text-slate-600 line-clamp-2">
                Discover verified local businesses, job portal, real estate, PG/hostels, and
                category one-page websites with WhatsApp & SMS API.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 pt-1 text-center text-xs">
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
              <p className="font-semibold text-slate-900">192 & 512px</p>
              <p className="text-[11px] text-slate-500">PNG Icons</p>
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
              <p className="font-semibold text-slate-900">Maskable</p>
              <p className="text-[11px] text-slate-500">Android Safe</p>
            </div>
            <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
              <p className="font-semibold text-slate-900">JSON-LD</p>
              <p className="text-[11px] text-slate-500">Rich SEO</p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. White-Label Tenant Creator + Branded Mobile App Shell Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!wlBrand.trim() || !wlDomain.trim()) return;
            const slug = wlBrand.toLowerCase().replace(/[^a-z0-9]/g, '') || 'partner';
            onCreateWhiteLabel({
              id: `wl_${Date.now()}`,
              brandName: wlBrand.trim(),
              domain: normalizeDomain(wlDomain),
              accentHex: wlAccent,
              supportPhone: wlPhone.trim() || '+91 98230 00100',
              androidPackageId: wlAndroid.trim() || `com.${slug}.directory`,
              iosBundleId: wlIos.trim() || `com.${slug}.ios`,
              webviewUrl: `https://${normalizeDomain(wlDomain)}`,
              active: true,
              createdBy: userUid,
              createdAt: new Date().toISOString(),
            });
            setWlBrand('');
            setWlDomain('');
            setWlPhone('');
            setWlAndroid('');
            setWlIos('');
          }}
          className="lg:col-span-6 min-w-0 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
        >
          <h3 className="font-display text-base font-bold text-slate-900">
            Create City Franchise / White-Label Brand
          </h3>
          <p className="text-xs text-slate-500">
            Launch partner-branded portals with custom colors, domain, Android Package ID, and iOS
            Bundle ID.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <input
              type="text"
              required
              placeholder="Brand Name (e.g. PuneBiz) *"
              value={wlBrand}
              onChange={(e) => setWlBrand(e.target.value)}
              className="w-full min-w-0 px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              required
              placeholder="Portal Domain (e.g. punebiz.in) *"
              value={wlDomain}
              onChange={(e) => setWlDomain(e.target.value)}
              className="w-full min-w-0 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
            <div className="flex items-center gap-2 border border-slate-300 rounded-lg px-3 py-1.5 min-w-0">
              <label htmlFor="wl-color" className="text-xs text-slate-600">
                Accent
              </label>
              <input
                id="wl-color"
                type="color"
                value={wlAccent}
                onChange={(e) => setWlAccent(e.target.value)}
                className="w-8 h-6 border-0 bg-transparent cursor-pointer"
              />
              <span className="text-xs font-mono text-slate-700">{wlAccent}</span>
            </div>
            <input
              type="tel"
              placeholder="Support Phone"
              value={wlPhone}
              onChange={(e) => setWlPhone(e.target.value)}
              className="w-full min-w-0 px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              placeholder="Android Package ID"
              value={wlAndroid}
              onChange={(e) => setWlAndroid(e.target.value)}
              className="w-full min-w-0 px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              placeholder="iOS Bundle ID"
              value={wlIos}
              onChange={(e) => setWlIos(e.target.value)}
              className="w-full min-w-0 px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
          >
            Create White-Label Tenant
          </button>
        </form>

        {/* Software Deployment Wrapper Spec (WebView | Android | iOS) */}
        <div className="lg:col-span-6 min-w-0 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-blue-700 shrink-0" />
              <span>Software Type: WebView | Android | iOS</span>
            </h3>
            <div className="inline-flex self-start bg-slate-100 p-0.5 rounded-lg text-xs shrink-0">
              {(['webview', 'android', 'ios'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDevicePreview(m)}
                  className={`px-2.5 py-1 rounded-md capitalize ${
                    devicePreview === m
                      ? 'bg-white text-slate-900 shadow-sm font-medium'
                      : 'text-slate-600'
                  }`}
                >
                  {m === 'ios' ? 'iOS' : m === 'webview' ? 'WebView' : 'Android'}
                </button>
              ))}
            </div>
          </div>

          {activeWl && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-950 text-slate-200 rounded-lg font-mono text-xs space-y-2 overflow-x-auto break-words">
                <p className="text-slate-400">Active Tenant: {activeWl.brandName}</p>
                {devicePreview === 'webview' && (
                  <>
                    <p>Entry URL: {activeWl.webviewUrl}</p>
                    <p>Viewport: Mobile-first responsive PWA + Safe-Area Insets</p>
                    <p>Deep Links: tel:, https://wa.me/, Custom One-Page Domains</p>
                  </>
                )}
                {devicePreview === 'android' && (
                  <>
                    <p>ApplicationId: {activeWl.androidPackageId}</p>
                    <p>Wrapper: Play Store TWA (Trusted Web Activity) + AssetLinks</p>
                    <p>Intent Bridges: UPI QR, WhatsApp API, Phone Dialer, File Upload</p>
                  </>
                )}
                {devicePreview === 'ios' && (
                  <>
                    <p>Bundle Identifier: {activeWl.iosBundleId}</p>
                    <p>Wrapper: Safari Standalone PWA / WKWebView + Universal Links</p>
                    <p>Icon Asset: 180×180 PNG apple-touch-icon ready</p>
                  </>
                )}
              </div>

              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 flex flex-col sm:flex-row items-center gap-4">
                <div className="w-44 rounded-2xl border-2 border-slate-800 bg-white overflow-hidden shadow-sm shrink-0">
                  <div
                    className="px-3 py-2 text-white flex items-center justify-between text-[11px] font-bold"
                    style={{ backgroundColor: activeWl.accentHex }}
                  >
                    <span className="truncate">{activeWl.brandName}</span>
                    <span className="uppercase text-[9px] opacity-85">{devicePreview}</span>
                  </div>
                  <div className="p-2.5 space-y-2 text-[10px]">
                    <div className="h-5 rounded bg-slate-100 border border-slate-200 px-2 flex items-center text-slate-400">
                      Search city / category...
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="p-1.5 rounded bg-slate-50 border border-slate-200 font-semibold text-slate-800">
                        Directory
                      </div>
                      <div className="p-1.5 rounded bg-slate-50 border border-slate-200 font-semibold text-slate-800">
                        Jobs & PG
                      </div>
                    </div>
                    <div className="pt-1 border-t border-slate-100 text-[9px] font-mono text-slate-500 truncate">
                      {activeWl.domain}
                    </div>
                  </div>
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  <p className="font-semibold text-slate-900">Live White-Label Shell Preview</p>
                  <p>
                    Brand color{' '}
                    <span className="font-mono text-slate-800">{activeWl.accentHex}</span> and
                    domain <span className="font-mono text-slate-800">{activeWl.domain}</span>{' '}
                    automatically apply across Web, Android Play Store TWA, and iOS builds.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4. Active White-Label Franchise Directory */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        {whiteLabels.map((wl) => {
          const isActive = wl.id === activeWhiteLabelId;
          return (
            <div
              key={wl.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="w-8 h-8 rounded-lg shrink-0"
                  style={{ backgroundColor: wl.accentHex }}
                  aria-hidden="true"
                />
                <div className="text-xs min-w-0">
                  <p className="text-sm font-bold text-slate-900">{wl.brandName}</p>
                  <p className="font-mono text-slate-600 truncate">
                    {wl.domain} · Android: {wl.androidPackageId} · iOS: {wl.iosBundleId}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href={`/api/whitelabel/${encodeURIComponent(wl.id)}/twa-manifest.json`}
                  download={`${wl.id}-twa-manifest.json`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Play Store TWA JSON
                </a>
                <a
                  href={`/api/whitelabel/${encodeURIComponent(wl.id)}/manifest.json`}
                  download={`${wl.id}-mobile-config.json`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  App Config JSON
                </a>
                <button
                  type="button"
                  disabled={isActive}
                  onClick={() => onActivateWhiteLabel(wl.id)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {isActive ? 'Live Active Brand' : 'Preview This Brand'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
