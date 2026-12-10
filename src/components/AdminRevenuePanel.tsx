import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  IndianRupee,
  Landmark,
  Pause,
  Play,
  Plus,
  Receipt,
  RotateCcw,
  Tag,
  Trash2,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import type {
  BillingOrder,
  CouponCode,
  MonetizationSettings,
  OrderStatus,
} from '../types/directory';
import { computeRevenueMetrics, formatInr, isValidUpiId } from '../utils/billing';
import { InvoiceModal } from './InvoiceModal';

interface AdminRevenuePanelProps {
  settings: MonetizationSettings;
  coupons: CouponCode[];
  orders: BillingOrder[];
  onSaveSettings: (patch: Partial<MonetizationSettings>) => void;
  onVerifyOrder: (orderId: string, decision: 'paid' | 'rejected') => void;
  onRefundOrder?: (orderId: string, reason: string) => void;
  onAddCoupon: (payload: {
    code: string;
    discountType: 'percent' | 'flat';
    value: number;
    minOrderInr: number;
    maxUses: number;
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onToggleCoupon: (id: string) => void;
  onDeleteCoupon: (id: string) => void;
}

export function AdminRevenuePanel({
  settings,
  coupons,
  orders,
  onSaveSettings,
  onVerifyOrder,
  onRefundOrder,
  onAddCoupon,
  onToggleCoupon,
  onDeleteCoupon,
}: AdminRevenuePanelProps) {
  const metrics = useMemo(() => computeRevenueMetrics(orders), [orders]);
  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status === 'pending_verification'),
    [orders],
  );

  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [activeInvoice, setActiveInvoice] = useState<BillingOrder | null>(null);
  const [refundOrderId, setRefundOrderId] = useState<string | null>(null);
  const [refundReason, setRefundReason] = useState('Customer requested cancellation & refund');

  // Payout settings form draft
  const [draft, setDraft] = useState<MonetizationSettings>(settings);
  const [settingsMsg, setSettingsMsg] = useState('');
  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  // New coupon form
  const [cpnCode, setCpnCode] = useState('');
  const [cpnType, setCpnType] = useState<'percent' | 'flat'>('percent');
  const [cpnValue, setCpnValue] = useState('15');
  const [cpnMinOrder, setCpnMinOrder] = useState('999');
  const [cpnMaxUses, setCpnMaxUses] = useState('100');
  const [cpnFeedback, setCpnFeedback] = useState('');

  const filteredOrders = useMemo(
    () => (statusFilter === 'all' ? orders : orders.filter((o) => o.status === statusFilter)),
    [orders, statusFilter],
  );

  const handleSavePayoutSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidUpiId(draft.upiId)) {
      setSettingsMsg('Enter a valid UPI ID (e.g. yourname@okaxis or business@upi).');
      return;
    }
    onSaveSettings(draft);
    setSettingsMsg('Payout UPI ID, bank details, and GST invoice settings saved.');
    setTimeout(() => setSettingsMsg(''), 3000);
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCpnFeedback('');
    const res = await onAddCoupon({
      code: cpnCode,
      discountType: cpnType,
      value: Number(cpnValue) || 10,
      minOrderInr: Number(cpnMinOrder) || 0,
      maxUses: Number(cpnMaxUses) || 100,
    });
    if (res.ok) {
      setCpnCode('');
      setCpnFeedback('Promo coupon created and active at checkout.');
    } else {
      setCpnFeedback(res.error || 'Could not create coupon.');
    }
  };

  return (
    <div className="space-y-6" data-testid="owner-revenue-panel">
      {/* Top Revenue KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <IndianRupee className="w-3.5 h-3.5 text-emerald-700" />
            Total Collected Revenue
          </p>
          <p
            className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums"
            data-testid="kpi-total-revenue"
          >
            {formatInr(metrics.totalCollectedInr)}
          </p>
          <p className="text-[11px] text-emerald-700 mt-1 tabular-nums">
            {metrics.paidOrdersCount} paid GST invoices
            {metrics.refundedCount > 0 ? ` · ${metrics.refundedCount} refunded` : ''}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-700" />
            Pending UPI Verification
          </p>
          <p
            className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums"
            data-testid="kpi-pending-revenue"
          >
            {formatInr(metrics.pendingVerificationInr)}
          </p>
          <p className="text-[11px] text-amber-700 mt-1 tabular-nums">
            {metrics.pendingCount} order{metrics.pendingCount === 1 ? '' : 's'} awaiting approval
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-blue-700" />
            Recurring ARR (Pre-Tax)
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {formatInr(metrics.estimatedArrInr)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            ~{formatInr(metrics.estimatedMrrInr)} / month MRR run-rate
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Landmark className="w-3.5 h-3.5 text-slate-700" />
            Active Collection UPI
          </p>
          <p className="mt-2 font-mono text-sm font-bold text-slate-900 truncate">
            {settings.upiId}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            0% gateway fee · GST {settings.gstPercent}% enabled
          </p>
        </div>
      </div>

      {/* Pending UPI / Bank Verification Queue */}
      {pendingOrders.length > 0 && (
        <div
          className="bg-amber-50/70 border border-amber-200 rounded-xl p-5 space-y-4"
          data-testid="pending-upi-queue"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-amber-950 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-700" />
                Action Required: Verify Incoming UPI / Bank Payments ({pendingOrders.length})
              </h2>
              <p className="text-xs text-amber-900">
                Match the UTR reference in your bank/UPI app, then click Approve to unlock the
                customer&apos;s plan, credits, or ad automatically.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {pendingOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-amber-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 text-xs min-w-0">
                  <p className="font-semibold text-slate-900">
                    {order.buyerName} ·{' '}
                    <span className="font-mono text-slate-600">{order.buyerPhone}</span>
                  </p>
                  <p className="text-slate-700">
                    {order.itemName} · Invoice{' '}
                    <span className="font-mono font-medium">{order.invoiceNumber}</span>
                  </p>
                  <p className="font-mono text-amber-900">
                    UTR / Ref: <strong>{order.paymentReference || 'N/A'}</strong> · Amount:{' '}
                    <strong>{formatInr(order.totalInr)}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onVerifyOrder(order.id, 'paid')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve & Unlock
                  </button>
                  <button
                    type="button"
                    onClick={() => onVerifyOrder(order.id, 'rejected')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Revenue Stream Breakdown + Owner Payout Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Stream Breakdown + Promo Coupons */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Revenue by SaaS Income Stream
              </h3>
              <p className="text-xs text-slate-500">
                4 monetization engines active: Plans, WhatsApp Credits, Sponsored Ads, & Franchises.
              </p>
            </div>
            <div className="space-y-3">
              {(() => {
                const maxVal = Math.max(...metrics.byStream.map((s) => s.totalInr), 1);
                return metrics.byStream.map((stream) => (
                  <div key={stream.stream} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">{stream.label}</span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {formatInr(stream.totalInr)} · {stream.orders} order
                        {stream.orders === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-700 rounded-full transition-all"
                        style={{
                          width:
                            stream.totalInr === 0
                              ? '4%'
                              : `${Math.max(10, Math.round((stream.totalInr / maxVal) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>

          {/* Coupon Code Manager */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                <Tag className="w-4 h-4 text-blue-700" />
                Discount Coupons & Launch Offers
              </h3>
              <p className="text-xs text-slate-500">
                Boost plan conversions with time-limited discount codes validated server-side.
              </p>
            </div>

            <form onSubmit={handleCreateCoupon} className="grid grid-cols-2 sm:grid-cols-6 gap-2">
              <input
                type="text"
                required
                placeholder="CODE (e.g. DIWALI25)"
                value={cpnCode}
                onChange={(e) => setCpnCode(e.target.value.toUpperCase())}
                className="col-span-2 px-3 py-2 text-xs font-mono uppercase border border-slate-300 rounded-lg"
              />
              <select
                aria-label="Discount type"
                value={cpnType}
                onChange={(e) => setCpnType(e.target.value as 'percent' | 'flat')}
                className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="percent">% Off</option>
                <option value="flat">Flat ₹</option>
              </select>
              <input
                type="number"
                required
                min={1}
                placeholder="Value"
                value={cpnValue}
                onChange={(e) => setCpnValue(e.target.value)}
                className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <input
                type="number"
                min={0}
                placeholder="Min ₹"
                value={cpnMinOrder}
                onChange={(e) => setCpnMinOrder(e.target.value)}
                className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>
            {cpnFeedback && <p className="text-xs font-medium text-blue-700">{cpnFeedback}</p>}

            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-mono font-bold text-slate-900">{c.code}</span>
                    <span className="text-slate-500 ml-2">
                      {c.discountType === 'percent' ? `${c.value}% off` : `${formatInr(c.value)} off`}
                      {' · '}Min {formatInr(c.minOrderInr)} · Used {c.usedCount}/{c.maxUses}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleCoupon(c.id)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-medium ${
                        c.active
                          ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                          : 'text-slate-600 bg-slate-50 border-slate-200'
                      }`}
                    >
                      {c.active ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      {c.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCoupon(c.id)}
                      aria-label={`Delete coupon ${c.code}`}
                      className="p-1.5 text-slate-400 hover:text-red-700 rounded hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Owner Payout, UPI QR & GST Configuration */}
        <form
          onSubmit={handleSavePayoutSettings}
          className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 h-fit"
        >
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <Landmark className="w-4 h-4 text-emerald-700" />
              Owner Payout, Live UPI QR & GST Invoice Setup
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your own UPI ID and bank details below. Every checkout QR code and GST invoice
              immediately routes customer payments straight to your account.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs items-end">
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-700 mb-1">
                Business / Legal Entity Name (printed on Invoices)
              </label>
              <input
                type="text"
                required
                value={draft.businessLegalName}
                onChange={(e) => setDraft({ ...draft, businessLegalName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Your UPI ID (Live QR) *
              </label>
              <input
                type="text"
                required
                placeholder="yourname@okaxis"
                value={draft.upiId}
                onChange={(e) => setDraft({ ...draft, upiId: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">UPI Payee Display Name</label>
              <input
                type="text"
                required
                value={draft.upiPayeeName}
                onChange={(e) => setDraft({ ...draft, upiPayeeName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Bank Account Number</label>
              <input
                type="text"
                value={draft.bankAccountNumber}
                onChange={(e) => setDraft({ ...draft, bankAccountNumber: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Bank IFSC Code</label>
              <input
                type="text"
                value={draft.bankIfsc}
                onChange={(e) => setDraft({ ...draft, bankIfsc: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">GSTIN (Optional)</label>
              <input
                type="text"
                placeholder="27AABCB4821K1Z5"
                value={draft.gstin}
                onChange={(e) => setDraft({ ...draft, gstin: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">GST Tax Rate</label>
              <select
                aria-label="GST rate"
                value={draft.gstPercent}
                onChange={(e) => setDraft({ ...draft, gstPercent: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value={18}>18% GST (Standard SaaS — 9% CGST + 9% SGST)</option>
                <option value={0}>0% (Non-GST / Small Business Threshold)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-700 mb-1">
                Billing Support Email
              </label>
              <input
                type="email"
                value={draft.billingSupportEmail}
                onChange={(e) => setDraft({ ...draft, billingSupportEmail: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <span className="text-xs text-slate-500">
              Live Razorpay/Stripe keys can also be connected later without changing checkout UI.
            </span>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 whitespace-nowrap"
            >
              Save Payout & Tax Settings
            </button>
          </div>
          {settingsMsg && <p className="text-xs font-medium text-emerald-700">{settingsMsg}</p>}
        </form>
      </div>

      {/* Full Invoice & Order Ledger */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              All Revenue Orders & GST Invoices ({filteredOrders.length})
            </h3>
            <p className="text-xs text-slate-500">
              Complete billing ledger ready for monthly GST & accounting exports.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter orders by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="pending_verification">Pending Verification</option>
              <option value="refunded">Refunded</option>
              <option value="rejected">Rejected</option>
            </select>
            <a
              href="/api/billing/export-csv"
              download="bazaargrid-revenue.csv"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export Accounting CSV
            </a>
          </div>
        </div>

        {refundOrderId && onRefundOrder && (
          <div className="px-5 sm:px-6 py-3 bg-amber-50 border-b border-amber-200 flex flex-col sm:flex-row sm:items-center gap-2.5 text-xs">
            <span className="font-semibold text-amber-950 shrink-0">Confirm Refund Reason:</span>
            <input
              type="text"
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              className="flex-1 px-3 py-1.5 text-xs bg-white border border-amber-300 rounded-lg"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onRefundOrder(refundOrderId, refundReason);
                  setRefundOrderId(null);
                }}
                className="px-3 py-1.5 font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800"
              >
                Issue Refund
              </button>
              <button
                type="button"
                onClick={() => setRefundOrderId(null)}
                className="px-3 py-1.5 font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Invoice</th>
                <th className="py-3 px-4 font-semibold">Customer</th>
                <th className="py-3 px-4 font-semibold">Item / Stream</th>
                <th className="py-3 px-4 font-semibold">Ref / Method</th>
                <th className="py-3 px-4 font-semibold text-right">Total</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                    {order.invoiceNumber}
                    <p className="text-[11px] font-sans font-normal text-slate-500">
                      {order.createdAt.slice(0, 10)}
                    </p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-slate-900">{order.buyerName}</p>
                    <p className="text-slate-500 font-mono text-[11px]">{order.buyerPhone}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-slate-800">{order.itemName}</p>
                    {order.couponCode && (
                      <p className="text-[11px] text-emerald-700">
                        Coupon {order.couponCode} (-{formatInr(order.discountInr)})
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                    <p className="capitalize font-sans text-slate-800">
                      {order.paymentMethod.replace('_', ' ')}
                    </p>
                    <p>{order.paymentReference || '—'}</p>
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatInr(order.totalInr)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {order.status === 'paid' && (
                      <span className="font-semibold text-emerald-700">Paid</span>
                    )}
                    {order.status === 'pending_verification' && (
                      <span className="font-semibold text-amber-700">Pending UPI</span>
                    )}
                    {order.status === 'refunded' && (
                      <span className="font-semibold text-slate-500">Refunded</span>
                    )}
                    {order.status === 'rejected' && (
                      <span className="font-semibold text-red-700">Rejected</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setActiveInvoice(order)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 border border-blue-200 bg-blue-50/50 rounded-md hover:bg-blue-50"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        Invoice
                      </button>
                      {order.status === 'paid' && onRefundOrder && (
                        <button
                          type="button"
                          onClick={() => setRefundOrderId(order.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-800 border border-amber-200 bg-amber-50/60 rounded-md hover:bg-amber-100"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Refund
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {activeInvoice && (
        <InvoiceModal
          order={activeInvoice}
          settings={settings}
          onClose={() => setActiveInvoice(null)}
        />
      )}
    </div>
  );
}
