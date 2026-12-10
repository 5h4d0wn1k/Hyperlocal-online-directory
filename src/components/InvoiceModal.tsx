import React, { useEffect } from 'react';
import { CheckCircle2, Clock, Printer, Receipt, X, XCircle } from 'lucide-react';
import type { BillingOrder, MonetizationSettings } from '../types/directory';
import { formatInr } from '../utils/billing';

interface InvoiceModalProps {
  order: BillingOrder;
  settings: MonetizationSettings;
  onClose: () => void;
}

export function InvoiceModal({ order, settings, onClose }: InvoiceModalProps) {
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

  const halfGst = Math.round(order.gstInr / 2);
  const otherHalfGst = Math.max(0, order.gstInr - halfGst);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl animate-scale-in">
        {/* Top Action Strip */}
        <div className="px-6 py-4 bg-slate-950 text-white flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2 min-w-0">
            <Receipt className="w-4 h-4 text-emerald-400 shrink-0" />
            <h2 id="invoice-modal-title" className="font-display text-sm font-bold truncate">
              Tax Invoice · {order.invoiceNumber}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-white rounded-lg hover:bg-slate-100"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div className="p-6 sm:p-8 space-y-6 text-slate-800" data-testid="gst-invoice-body">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="font-display text-xl font-extrabold text-slate-900">
                {settings.businessLegalName}
              </p>
              {settings.gstin && (
                <p className="text-xs font-mono text-slate-600 mt-1">GSTIN: {settings.gstin}</p>
              )}
              <p className="text-xs text-slate-500 mt-0.5">
                Support: {settings.billingSupportEmail} · UPI: {settings.upiId}
              </p>
            </div>
            <div className="sm:text-right space-y-1">
              <p className="text-xs font-mono font-bold text-slate-900">{order.invoiceNumber}</p>
              <p className="text-xs text-slate-500 tabular-nums">
                Date: {new Date(order.createdAt).toLocaleDateString('en-IN')}
              </p>
              <div className="pt-1">
                {order.status === 'paid' && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    PAID & FULFILLED
                  </span>
                )}
                {order.status === 'pending_verification' && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                    <Clock className="w-3.5 h-3.5" />
                    PENDING UPI VERIFICATION
                  </span>
                )}
                {order.status === 'rejected' && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                    <XCircle className="w-3.5 h-3.5" />
                    PAYMENT REJECTED
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <p className="text-slate-500 font-medium">Billed To</p>
              <p className="font-semibold text-slate-900 text-sm">{order.buyerName}</p>
              <p className="font-mono text-slate-700">{order.buyerPhone}</p>
              {order.buyerEmail && <p className="text-slate-600">{order.buyerEmail}</p>}
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <p className="text-slate-500 font-medium">Payment Reference</p>
              <p className="font-semibold text-slate-900 capitalize">
                {order.paymentMethod.replace('_', ' ')}
              </p>
              <p className="font-mono text-slate-700">
                Ref / UTR: {order.paymentReference || 'N/A'}
              </p>
              <p className="text-slate-500">SAC Code: 998314 (SaaS & Digital Directory)</p>
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Description</th>
                  <th className="py-2.5 px-4 font-semibold">Cycle</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-slate-900">{order.itemName}</p>
                    {order.adTitle && (
                      <p className="text-slate-500 mt-0.5">Ad Headline: {order.adTitle}</p>
                    )}
                    {order.generatedLicenseKey && (
                      <p className="font-mono text-emerald-700 mt-1">
                        Issued License Key: {order.generatedLicenseKey}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-4 capitalize text-slate-600">
                    {order.billingCycle.replace('_', ' ')}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-medium">
                    {formatInr(order.subtotalInr)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex justify-end">
            <div className="w-full sm:w-72 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatInr(order.subtotalInr)}</span>
              </div>
              {order.discountInr > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Discount ({order.couponCode})</span>
                  <span className="font-mono tabular-nums">-{formatInr(order.discountInr)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Taxable Value</span>
                <span className="font-mono tabular-nums">{formatInr(order.taxableInr)}</span>
              </div>
              {order.gstPercent > 0 && (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>CGST ({order.gstPercent / 2}%)</span>
                    <span className="font-mono tabular-nums">{formatInr(halfGst)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>SGST ({order.gstPercent / 2}%)</span>
                    <span className="font-mono tabular-nums">{formatInr(otherHalfGst)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-sm font-bold text-slate-900 border-t border-slate-200 pt-2">
                <span>Total Invoice Amount</span>
                <span className="font-mono tabular-nums">{formatInr(order.totalInr)}</span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-4">
            This is a computer-generated GST tax invoice issued by {settings.businessLegalName}. For
            billing assistance contact {settings.billingSupportEmail}.
          </p>
        </div>
      </div>
    </div>
  );
}
