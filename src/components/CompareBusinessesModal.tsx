import React, { useEffect } from 'react';
import {
  BadgeCheck,
  Clock,
  Globe,
  MessageCircle,
  Phone,
  Star,
  Tag,
  X,
} from 'lucide-react';
import type { BusinessListing } from '../types/directory';
import {
  buildWhatsAppUrl,
  computeBusinessRating,
  computeExperienceYears,
  isBusinessOpenNow,
} from '../utils/domain';
import { SafeImage } from './SafeImage';

interface CompareBusinessesModalProps {
  businesses: BusinessListing[];
  onClose: () => void;
  onRemove: (businessId: string) => void;
  onOpenWebsite: (business: BusinessListing) => void;
  onEngage?: (businessId: string, metric: 'view' | 'call' | 'whatsapp') => void;
}

export function CompareBusinessesModal({
  businesses,
  onClose,
  onRemove,
  onOpenWebsite,
  onEngage,
}: CompareBusinessesModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (businesses.length === 0) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col shadow-xl animate-scale-in">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 id="compare-modal-title" className="font-display text-lg font-bold text-slate-900">
              Side-by-Side Business Comparison
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compare ratings, KYC trust, experience, offers, and services before you call.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-x-auto overflow-y-auto p-6">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 align-top">
                <th className="py-3 pr-4 w-36 font-semibold text-slate-500">Attribute</th>
                {businesses.map((biz) => (
                  <th key={biz.id} className="py-3 px-3 align-top">
                    <div className="space-y-2">
                      <div className="aspect-[16/9] rounded-lg overflow-hidden border border-slate-200 bg-slate-100 relative">
                        <SafeImage
                          src={biz.bigPhotoUrl}
                          alt={biz.businessName}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => onRemove(biz.id)}
                          aria-label={`Remove ${biz.businessName} from comparison`}
                          className="absolute top-1.5 right-1.5 p-1 rounded-md bg-slate-950/75 text-white hover:bg-slate-900"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div>
                        <p className="font-display text-sm font-bold text-slate-900 leading-snug">
                          {biz.businessName}
                        </p>
                        <p className="text-[11px] font-normal text-slate-500 mt-0.5">
                          {biz.category} · {biz.city}
                        </p>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-500">KYC Verification</td>
                {businesses.map((biz) => (
                  <td key={biz.id} className="py-3 px-3">
                    {biz.verified ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        Verified & Trusted
                      </span>
                    ) : (
                      <span className="text-slate-500">KYC Pending</span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-500">Customer Rating</td>
                {businesses.map((biz) => {
                  const rating = computeBusinessRating(biz);
                  return (
                    <td key={biz.id} className="py-3 px-3 font-semibold text-slate-900 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        {rating.count > 0 ? `${rating.average.toFixed(1)} (${rating.count} reviews)` : 'New Listing'}
                      </span>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-500">Experience</td>
                {businesses.map((biz) => (
                  <td key={biz.id} className="py-3 px-3 text-slate-800 tabular-nums">
                    {computeExperienceYears(biz.experienceStartYear)}+ years (Est. {biz.experienceStartYear})
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-500">Operating Hours</td>
                {businesses.map((biz) => {
                  const openNow = isBusinessOpenNow(biz.openTime, biz.closeTime);
                  return (
                    <td key={biz.id} className="py-3 px-3 tabular-nums">
                      <span className={openNow ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                        {openNow ? 'Open Now' : 'Closed'}
                      </span>
                      <p className="text-slate-500 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        {biz.openTime} – {biz.closeTime}
                      </p>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-500">Special Offer</td>
                {businesses.map((biz) => (
                  <td key={biz.id} className="py-3 px-3">
                    {biz.specialOffer ? (
                      <span className="inline-flex items-start gap-1 text-emerald-800 font-medium">
                        <Tag className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span>{biz.specialOffer}</span>
                      </span>
                    ) : (
                      <span className="text-slate-400">Standard pricing</span>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-500">Core Services</td>
                {businesses.map((biz) => (
                  <td key={biz.id} className="py-3 px-3 text-slate-700 leading-relaxed">
                    {biz.services.join(' · ')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-500">Membership & Web</td>
                {businesses.map((biz) => (
                  <td key={biz.id} className="py-3 px-3 text-slate-700">
                    <span className="font-semibold text-slate-900">{biz.tier}</span>
                    {biz.customDomain && (
                      <p className="font-mono text-[11px] text-slate-500 mt-0.5">{biz.customDomain}</p>
                    )}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-slate-500">Direct Actions</td>
                {businesses.map((biz) => (
                  <td key={biz.id} className="py-3 px-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <a
                        href={`tel:${biz.mobile}`}
                        onClick={() => onEngage?.(biz.id, 'call')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
                      >
                        <Phone className="w-3 h-3" />
                        Call
                      </a>
                      <a
                        href={buildWhatsAppUrl(
                          biz.whatsappNo,
                          `Hello ${biz.businessName}, I compared your listing on BazaarGrid and would like a quotation.`,
                        )}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => onEngage?.(biz.id, 'whatsapp')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 whitespace-nowrap"
                      >
                        <MessageCircle className="w-3 h-3" />
                        WhatsApp
                      </a>
                      {biz.websiteEnabled && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenWebsite(biz);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 whitespace-nowrap"
                        >
                          <Globe className="w-3 h-3" />
                          Site
                        </button>
                      )}
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
