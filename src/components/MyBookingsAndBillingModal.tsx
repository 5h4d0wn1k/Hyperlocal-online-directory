import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Receipt,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import type {
  BillingOrder,
  MonetizationSettings,
  QuoteRequest,
  ServiceBooking,
  UserProfile,
} from '../types/directory';
import { formatInr } from '../utils/billing';
import { InvoiceModal } from './InvoiceModal';

interface MyBookingsAndBillingModalProps {
  initialTab: 'bookings' | 'quotes' | 'billing';
  userProfile: UserProfile;
  bookings: ServiceBooking[];
  quotes: QuoteRequest[];
  orders: BillingOrder[];
  monetizationSettings: MonetizationSettings;
  onClose: () => void;
  onBookNewService: () => void;
  onRequestNewQuote: () => void;
  onUpgradePlan: () => void;
}

const BOOKING_STATUS_COLOR: Record<ServiceBooking['status'], string> = {
  pending: 'text-amber-700',
  confirmed: 'text-blue-700',
  assigned: 'text-indigo-700',
  in_progress: 'text-amber-800',
  completed: 'text-emerald-700',
  cancelled: 'text-red-700',
};

export function MyBookingsAndBillingModal({
  initialTab,
  userProfile,
  bookings,
  quotes,
  orders,
  monetizationSettings,
  onClose,
  onBookNewService,
  onRequestNewQuote,
  onUpgradePlan,
}: MyBookingsAndBillingModalProps) {
  const [tab, setTab] = useState<'bookings' | 'quotes' | 'billing'>(initialTab);
  const [selectedInvoice, setSelectedInvoice] = useState<BillingOrder | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !selectedInvoice) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, selectedInvoice]);

  const isIndividualCustomer =
    userProfile.role === 'customer' && userProfile.uid !== 'demo_owner_1' && Boolean(userProfile.email);

  const visibleOrders = isIndividualCustomer
    ? orders.filter((o) => (o.buyerEmail || '').toLowerCase() === userProfile.email.toLowerCase())
    : orders;

  const paidSpendInr = visibleOrders
    .filter((o) => o.status === 'paid')
    .reduce((sum, o) => sum + o.totalInr, 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="My Bookings, Quotes, and Billing Portal"
      data-testid="my-hub-modal"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 shrink-0">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              My Bookings, Quotes &amp; Billing Portal
            </h2>
            <p className="text-xs text-slate-500">
              {userProfile.displayName} · Plan:{' '}
              <span className="font-semibold capitalize text-slate-700">
                {userProfile.planTier.replace('_', ' ')}
              </span>{' '}
              · WhatsApp Credits:{' '}
              <span className="font-mono font-semibold text-slate-700 tabular-nums">
                {userProfile.whatsappBalance.toLocaleString('en-IN')}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close portal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/70"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-Nav Tabs */}
        <div className="px-5 sm:px-6 pt-3 border-b border-slate-200 flex items-center gap-2 overflow-x-auto shrink-0">
          {(
            [
              ['bookings', `My Service Bookings (${bookings.length})`, Wrench],
              ['quotes', `My Quote Requests (${quotes.length})`, Sparkles],
              ['billing', `Billing & GST Invoices (${visibleOrders.length})`, CreditCard],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              data-testid={`hub-tab-${key}`}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
                tab === key
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {tab === 'bookings' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-slate-600">
                  Track confirmed home-service visits, assigned technicians, and itemized bills.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onBookNewService();
                  }}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
                >
                  + Book Home Service
                </button>
              </div>

              {bookings.length === 0 ? (
                <div className="p-8 border border-slate-200 rounded-xl text-center text-sm text-slate-500">
                  No service bookings yet. Book any fixed-price AC, Solar, Kitchen, or EV service
                  with instant slot confirmation.
                </div>
              ) : (
                <div className="space-y-3">
                  {bookings.map((bk) => (
                    <div
                      key={bk.id}
                      className="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-slate-900">
                            {bk.bookingCode}
                          </span>
                          <span className={`font-semibold capitalize ${BOOKING_STATUS_COLOR[bk.status]}`}>
                            {bk.status.replace('_', ' ')}
                          </span>
                          {bk.assignedTechnician && (
                            <span className="text-slate-500">
                              · Tech: <strong className="text-slate-800">{bk.assignedTechnician}</strong>
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-bold text-slate-900">{bk.packageTitle}</p>
                        <p className="text-slate-600">
                          {bk.businessName} · {bk.address}, {bk.city}
                        </p>
                        <p className="text-slate-500 flex items-center gap-3 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {bk.scheduledDate}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {bk.timeSlot}
                          </span>
                        </p>
                      </div>

                      <div className="text-left sm:text-right shrink-0">
                        <p className="font-mono text-base font-bold text-slate-900 tabular-nums">
                          {bk.totalAmountInr === 0 ? 'FREE' : formatInr(bk.totalAmountInr)}
                        </p>
                        <p className="text-[11px] text-slate-500 capitalize">
                          {bk.paymentMode.replace(/_/g, ' ')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'quotes' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-slate-600">
                  Compare matched local experts for your custom home or business projects.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestNewQuote();
                  }}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
                >
                  + Get Free Quotes
                </button>
              </div>

              {quotes.length === 0 ? (
                <div className="p-8 border border-slate-200 rounded-xl text-center text-sm text-slate-500">
                  No quote requests yet. Use our 3-step Sulekha quote matcher to compare 3 verified
                  experts in your city.
                </div>
              ) : (
                <div className="space-y-3">
                  {quotes.map((qt) => (
                    <div
                      key={qt.id}
                      className="border border-slate-200 rounded-xl p-4 space-y-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono font-bold text-blue-700">{qt.quoteCode}</span>
                        <span className="font-semibold capitalize text-emerald-700">
                          {qt.status}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900">
                        {qt.subService} · {qt.city}
                      </p>
                      <p className="text-slate-600">
                        Scope: {qt.propertyOrScope} · Budget: {qt.budgetBand} · Urgency:{' '}
                        {qt.urgency.replace(/_/g, ' ')}
                      </p>
                      {qt.matchedBusinessNames.length > 0 && (
                        <p className="text-slate-700 pt-1 border-t border-slate-100">
                          <strong>Matched Verified Pros:</strong>{' '}
                          {qt.matchedBusinessNames.join(' · ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'billing' && (
            <div className="space-y-5">
              {/* Account Billing Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Active Subscription</p>
                  <p className="font-display text-lg font-bold text-slate-900 capitalize mt-1">
                    {userProfile.planTier.replace('_', ' ')} Plan
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onUpgradePlan();
                    }}
                    className="mt-2 text-xs font-semibold text-blue-700 hover:underline"
                  >
                    Upgrade Plan or Buy Credits →
                  </button>
                </div>
                <div className="border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">WhatsApp &amp; SMS Wallet</p>
                  <p className="font-display text-lg font-bold text-slate-900 tabular-nums mt-1">
                    {userProfile.whatsappBalance.toLocaleString('en-IN')} Credits
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">Ready for reminder automation</p>
                </div>
                <div className="border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Total Billed (Paid)</p>
                  <p className="font-display text-lg font-bold text-emerald-700 tabular-nums mt-1">
                    {formatInr(paidSpendInr)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    GST {monetizationSettings.gstPercent}% compliant invoices
                  </p>
                </div>
              </div>

              {/* Invoices List */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900">
                    Subscription &amp; Credit Billing History
                  </h3>
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {visibleOrders.length} records
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {visibleOrders.length === 0 ? (
                    <div className="p-6 text-center space-y-2">
                      <p className="text-xs text-slate-500">
                        No subscription or credit invoices under {userProfile.email} yet.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onUpgradePlan();
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                      >
                        Explore Plans &amp; Credits
                      </button>
                    </div>
                  ) : (
                    visibleOrders.map((order) => (
                      <div
                        key={order.id}
                        className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5">
                          <p className="font-semibold text-slate-900 flex items-center gap-2">
                            <span className="font-mono">{order.invoiceNumber}</span>
                            <span>·</span>
                            <span>{order.itemName}</span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {order.createdAt.slice(0, 10)} ·{' '}
                            {order.paymentMethod.replace('_', ' ')} · Ref:{' '}
                            <span className="font-mono">{order.paymentReference || '—'}</span>
                          </p>
                          {order.status === 'refunded' && order.refundReason && (
                            <p className="text-[11px] text-amber-700">
                              Refunded: {order.refundReason}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <p className="font-mono font-bold text-slate-900 tabular-nums">
                              {formatInr(order.totalInr)}
                            </p>
                            <p
                              className={`text-[11px] font-semibold capitalize ${
                                order.status === 'paid'
                                  ? 'text-emerald-700'
                                  : order.status === 'refunded'
                                    ? 'text-slate-500'
                                    : order.status === 'rejected'
                                      ? 'text-red-700'
                                      : 'text-amber-700'
                              }`}
                            >
                              {order.status === 'paid' && (
                                <CheckCircle2 className="w-3 h-3 inline mr-0.5" />
                              )}
                              {order.status.replace('_', ' ')}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedInvoice(order)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            GST Invoice
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {selectedInvoice && (
        <InvoiceModal
          order={selectedInvoice}
          settings={monetizationSettings}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  );
}
