import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  BadgeCheck,
  Check,
  Contact,
  Copy,
  Download,
  Globe,
  Printer,
  QrCode,
  X,
} from 'lucide-react';
import type { BusinessListing } from '../types/directory';
import { buildBusinessShareUrl, downloadBusinessVCard } from '../utils/vcard';

interface QrCardModalProps {
  business: BusinessListing;
  onClose: () => void;
}

export function QrCardModal({ business, onClose }: QrCardModalProps) {
  const shareUrl = buildBusinessShareUrl(business);
  const displayDomain =
    business.customDomain ||
    `${business.businessName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18)}.bazaargrid.in`;
  const [qrSvg, setQrSvg] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toString(shareUrl, {
      type: 'svg',
      width: 220,
      margin: 1,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((svg) => {
        if (active) setQrSvg(svg);
      })
      .catch(() => {
        if (active) setQrSvg('');
      });
    return () => {
      active = false;
    };
  }, [shareUrl]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQrSvg = () => {
    if (!qrSvg) return;
    const blob = new Blob([qrSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = business.businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
    link.href = url;
    link.download = `${slug || 'business'}-qr.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadStandeePng = async () => {
    try {
      const standeeUrl = `${shareUrl}${shareUrl.includes('?') ? '&' : '?'}utm_source=qr_standee&utm_medium=offline_counter&utm_campaign=shop_qr`;
      const qrDataUrl = await QRCode.toDataURL(standeeUrl, {
        width: 520,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' },
      });

      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 1200;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Clean white poster base
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 900, 1200);

      // Top dark slate architectural banner
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 900, 260);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(0, 252, 900, 8);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#93c5fd';
      ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        business.verified ? 'VERIFIED BUSINESS · SCAN TO CONNECT' : 'SCAN TO CONNECT',
        450,
        82,
      );

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 44px system-ui, -apple-system, sans-serif';
      const title =
        business.businessName.length > 30
          ? `${business.businessName.slice(0, 29)}…`
          : business.businessName;
      ctx.fillText(title, 450, 152);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '24px system-ui, -apple-system, sans-serif';
      ctx.fillText(`${business.category} · ${business.city}, ${business.state}`, 450, 206);

      // QR frame
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 4;
      ctx.strokeRect(180, 315, 540, 540);

      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('QR image decode failed'));
        img.src = qrDataUrl;
      });
      ctx.drawImage(img, 190, 325, 520, 520);

      // Callout instructions
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
      ctx.fillText('Call · WhatsApp · Services · Reviews', 450, 930);

      ctx.fillStyle = '#1d4ed8';
      ctx.font = 'bold 26px monospace';
      ctx.fillText(displayDomain, 450, 982);

      ctx.fillStyle = '#475569';
      ctx.font = '24px system-ui, -apple-system, sans-serif';
      ctx.fillText(`${business.ownerName} · ${business.mobile}`, 450, 1032);

      // Footer strip
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 1105, 900, 95);
      ctx.fillStyle = '#64748b';
      ctx.font = '20px system-ui, -apple-system, sans-serif';
      ctx.fillText('Powered by BazaarGrid · Verified Online Directory & Microsites', 450, 1160);

      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      const slug = business.businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
      link.href = pngUrl;
      link.download = `${slug || 'business'}-counter-standee.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // Ignore canvas export errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-card-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-2xl overflow-hidden animate-scale-in">
        <div className="px-5 py-4 bg-slate-950 text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-slate-300 flex items-center gap-1.5">
              <QrCode className="w-3.5 h-3.5 text-emerald-400" />
              Digital Visiting Card & Shop QR Standee
            </p>
            <h2 id="qr-card-title" className="font-display text-base font-bold truncate mt-0.5">
              {business.businessName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close digital business card"
            className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 shrink-0 no-print"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 text-center">
          <div className="inline-flex flex-col items-center p-4 bg-white border border-slate-200 rounded-xl">
            {qrSvg ? (
              <div
                className="w-[200px] h-[200px] [&>svg]:w-full [&>svg]:h-full"
                data-testid="scannable-qr-svg"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
            ) : (
              <div className="w-[200px] h-[200px] bg-slate-100 rounded-lg animate-pulse" />
            )}
            <p className="mt-3 text-xs font-mono text-slate-700 flex items-center gap-1.5 max-w-[240px] truncate">
              <Globe className="w-3.5 h-3.5 text-blue-700 shrink-0" />
              <span className="truncate">{displayDomain}</span>
            </p>
          </div>

          <div className="space-y-1 text-xs text-slate-600">
            <p className="font-semibold text-slate-900 text-sm flex items-center justify-center gap-1.5">
              {business.ownerName}
              {business.verified && (
                <BadgeCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-label="Verified" />
              )}
            </p>
            <p>
              {business.category} · {business.city}, {business.state}
            </p>
            <p className="font-mono text-slate-700 tabular-nums">{business.mobile}</p>
          </div>

          <div className="space-y-2.5 pt-1 no-print">
            <button
              type="button"
              onClick={handleDownloadStandeePng}
              data-testid="download-standee-png-btn"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download Print-Ready Shop Counter Standee (PNG)
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => downloadBusinessVCard(business, shareUrl)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
              >
                <Contact className="w-3.5 h-3.5" />
                Save Contact (.vcf)
              </button>
              <button
                type="button"
                onClick={handleDownloadQrSvg}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download QR SVG
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Link Copied' : 'Copy Link'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Card
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
