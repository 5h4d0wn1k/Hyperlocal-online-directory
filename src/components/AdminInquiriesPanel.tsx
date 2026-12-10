import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  Search,
  Send,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type {
  BookingStatus,
  InquiryThread,
  LeadStage,
  QuoteRequest,
  QuoteStatus,
  ServiceBooking,
} from '../types/directory';
import { buildWhatsAppUrl } from '../utils/domain';
import {
  computePipelineMetrics,
  inferLeadStage,
  LEAD_STAGE_LABELS,
} from '../utils/marketplace';
import { formatInr } from '../utils/billing';

interface AdminInquiriesPanelProps {
  inquiries: InquiryThread[];
  serviceBookings?: ServiceBooking[];
  quoteRequests?: QuoteRequest[];
  responderName: string;
  onReplyInquiry: (threadId: string, text: string) => void;
  onResolveInquiry: (threadId: string) => void;
  onUpdateInquiryStage?: (
    threadId: string,
    leadStage: LeadStage,
    dealValueInr?: number,
  ) => void;
  onUpdateBookingStatus?: (
    bookingId: string,
    status: BookingStatus,
    assignedTechnician?: string,
  ) => void;
  onUpdateQuoteStatus?: (quoteId: string, status: QuoteStatus) => void;
}

const TYPE_LABELS: Record<InquiryThread['type'], string> = {
  business_chat: 'Business Chat',
  job_application: 'Job Application',
  property_visit: 'Property Visit',
  support_ticket: 'Support Ticket',
};

const STAGE_STYLES: Record<LeadStage, string> = {
  new: 'text-amber-700',
  contacted: 'text-blue-700',
  quoted: 'text-indigo-700',
  won: 'text-emerald-700',
  lost: 'text-slate-500',
};

const QUICK_REPLIES = [
  'Thank you for reaching out! Can we schedule a quick call today?',
  'Your site visit / appointment slot is confirmed for tomorrow at 11:00 AM.',
  'We have shared the quotation details. Reply here if you need adjustments.',
];

export function AdminInquiriesPanel({
  inquiries,
  serviceBookings = [],
  quoteRequests = [],
  responderName,
  onReplyInquiry,
  onResolveInquiry,
  onUpdateInquiryStage,
  onUpdateBookingStatus,
  onUpdateQuoteStatus,
}: AdminInquiriesPanelProps) {
  const [subView, setSubView] = useState<'leads' | 'bookings' | 'quotes'>('leads');
  const [techDrafts, setTechDrafts] = useState<Record<string, string>>({});
  const [typeFilter, setTypeFilter] = useState<'all' | InquiryThread['type']>('all');
  const [stageFilter, setStageFilter] = useState<'all' | LeadStage>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>(inquiries[0]?.id || '');
  const [replyText, setReplyText] = useState('');
  const [dealValueDraft, setDealValueDraft] = useState('');

  const pipeline = useMemo(() => computePipelineMetrics(inquiries), [inquiries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (stageFilter !== 'all' && inferLeadStage(t) !== stageFilter) return false;
      if (!q) return true;
      return `${t.customerName} ${t.customerPhone} ${t.targetName} ${t.messages.map((m) => m.text).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [inquiries, typeFilter, stageFilter, search]);

  const activeThread =
    filtered.find((t) => t.id === selectedId) || filtered[0] || null;

  useEffect(() => {
    if (activeThread) {
      setDealValueDraft(activeThread.dealValueInr ? String(activeThread.dealValueInr) : '');
    }
  }, [activeThread?.id, activeThread?.dealValueInr]);

  const handleReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;
    onReplyInquiry(activeThread.id, replyText.trim());
    setReplyText('');
  };

  return (
    <div className="space-y-5">
      {/* Sub-view Switcher: CRM Leads | Home Service Bookings | Sulekha Quotes */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 pt-2 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => setSubView('leads')}
          data-testid="crm-subtab-leads"
          className={`inline-flex items-center gap-1.5 px-1 pb-2.5 pt-1 text-xs font-semibold border-b-2 ${
            subView === 'leads'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          Lead Pipeline &amp; Chat ({inquiries.length})
        </button>
        <button
          type="button"
          onClick={() => setSubView('bookings')}
          data-testid="crm-subtab-bookings"
          className={`inline-flex items-center gap-1.5 px-1 pb-2.5 pt-1 text-xs font-semibold border-b-2 ${
            subView === 'bookings'
              ? 'border-slate-900 text-slate-900'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          Home Service Bookings ({serviceBookings.length})
        </button>
        <button
          type="button"
          onClick={() => setSubView('quotes')}
          data-testid="crm-subtab-quotes"
          className={`inline-flex items-center gap-1.5 px-1 pb-2.5 pt-1 text-xs font-semibold border-b-2 ${
            subView === 'quotes'
              ? 'border-blue-700 text-blue-700'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Sulekha Quote Requests ({quoteRequests.length})
        </button>
      </div>

      {subView === 'bookings' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden" data-testid="admin-bookings-panel">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-bold text-slate-900">
              Home Service Instant Bookings Queue
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Assign field technicians, update live job status, and contact customers via Call or WhatsApp.
            </p>
          </div>
          {serviceBookings.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No home service bookings yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {serviceBookings.map((bk) => {
                const techVal =
                  techDrafts[bk.id] !== undefined
                    ? techDrafts[bk.id]
                    : bk.assignedTechnician || '';
                return (
                  <div
                    key={bk.id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">{bk.bookingCode}</span>
                        <span className="font-semibold text-blue-700">{bk.category}</span>
                        <span className="font-mono font-bold text-emerald-700 tabular-nums">
                          {bk.totalAmountInr === 0 ? 'FREE Visit' : formatInr(bk.totalAmountInr)}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900">{bk.packageTitle}</p>
                      <p className="text-slate-600">
                        Customer: <strong>{bk.customerName}</strong> ({bk.customerPhone}) ·{' '}
                        {bk.address}, {bk.city}
                      </p>
                      <p className="text-slate-500 flex flex-wrap items-center gap-3 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {bk.scheduledDate}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {bk.timeSlot}
                        </span>
                        <span>Partner: {bk.businessName}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <input
                        type="text"
                        aria-label={`Assign technician for ${bk.bookingCode}`}
                        placeholder="Technician name"
                        value={techVal}
                        onChange={(e) =>
                          setTechDrafts((prev) => ({ ...prev, [bk.id]: e.target.value }))
                        }
                        className="w-40 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                      />
                      <select
                        aria-label={`Booking status for ${bk.bookingCode}`}
                        value={bk.status}
                        onChange={(e) =>
                          onUpdateBookingStatus?.(
                            bk.id,
                            e.target.value as BookingStatus,
                            techVal,
                          )
                        }
                        className="px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="assigned">Assigned</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateBookingStatus?.(bk.id, bk.status, techVal)
                        }
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subView === 'quotes' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden" data-testid="admin-quotes-panel">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-bold text-slate-900">
              Sulekha-Style Multi-Step Quote Requests
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track high-intent buyer leads matched to verified local service experts.
            </p>
          </div>
          {quoteRequests.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No quote requests submitted yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {quoteRequests.map((qt) => (
                <div
                  key={qt.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-blue-700">{qt.quoteCode}</span>
                      <span className="font-semibold text-slate-700">{qt.category}</span>
                      <span className="text-slate-500">· {qt.budgetBand}</span>
                    </div>
                    <p className="text-sm font-bold text-slate-900">
                      {qt.subService} — {qt.propertyOrScope} ({qt.city})
                    </p>
                    <p className="text-slate-600">
                      Buyer: <strong>{qt.customerName}</strong> ({qt.customerPhone}) · Urgency:{' '}
                      {qt.urgency.replace(/_/g, ' ')}
                    </p>
                    <p className="text-slate-500">{qt.requirements}</p>
                    {qt.matchedBusinessNames.length > 0 && (
                      <p className="text-emerald-800 font-medium">
                        Matched Pros: {qt.matchedBusinessNames.join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`Quote status for ${qt.quoteCode}`}
                      value={qt.status}
                      onChange={(e) =>
                        onUpdateQuoteStatus?.(qt.id, e.target.value as QuoteStatus)
                      }
                      className="px-3 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg"
                    >
                      <option value="open">Open</option>
                      <option value="matched">Matched</option>
                      <option value="quoted">Quoted</option>
                      <option value="booked">Booked</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subView === 'leads' && (
      <>
      {/* Mini-CRM Pipeline Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Active Leads</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {pipeline.newCount + pipeline.contactedCount + pipeline.quotedCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {pipeline.newCount} new · {pipeline.quotedCount} quoted
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Open Pipeline Value</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {formatInr(pipeline.openPipelineValueInr)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Across active enquiries</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Won Deals</p>
          <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {pipeline.wonCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
            Out of {pipeline.totalLeads} total threads
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Closed-Won Revenue</p>
          <p
            data-testid="crm-won-revenue"
            className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-1"
          >
            {formatInr(pipeline.wonRevenueInr)}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Tracked merchant conversions</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Mini-CRM Lead Pipeline & Chat Inbox
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {inquiries.length} total threads · Move leads from New → Contacted → Quoted → Won
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', `All (${inquiries.length})`],
                ['business_chat', 'Chats'],
                ['job_application', 'Job Apps'],
                ['property_visit', 'Site Visits'],
                ['support_ticket', 'Support'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTypeFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  typeFilter === key
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search inquiries"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer name, phone, listing, or message..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-700"
            />
          </div>
          <select
            aria-label="Filter leads by CRM stage"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as 'all' | LeadStage)}
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="all">All Pipeline Stages</option>
            <option value="new">New Lead</option>
            <option value="contacted">Contacted</option>
            <option value="quoted">Quoted</option>
            <option value="won">Won Deal</option>
            <option value="lost">Lost</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-900">No matching leads found.</p>
          <p className="text-xs text-slate-500">
            Clear your search or switch pipeline filters to view all conversations.
          </p>
          {(search || typeFilter !== 'all' || stageFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setTypeFilter('all');
                setStageFilter('all');
              }}
              className="mt-2 px-3.5 py-1.5 text-xs font-medium text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Thread List */}
          <div
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden"
            data-testid="inquiries-thread-list"
          >
            {filtered.map((thread) => {
              const isSelected = activeThread?.id === thread.id;
              const lastMsg = thread.messages[thread.messages.length - 1];
              const stage = inferLeadStage(thread);
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => setSelectedId(thread.id)}
                  className={`w-full text-left p-4 transition-colors ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-blue-700">
                      {TYPE_LABELS[thread.type]}
                    </span>
                    <span className={`font-semibold ${STAGE_STYLES[stage]}`}>
                      {LEAD_STAGE_LABELS[stage]}
                      {thread.dealValueInr ? ` · ${formatInr(thread.dealValueInr)}` : ''}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-slate-900 truncate">
                    {thread.customerName}
                  </p>
                  <p className="text-xs text-slate-600 truncate">{thread.targetName}</p>
                  {lastMsg && (
                    <p className="mt-1.5 text-xs text-slate-500 line-clamp-1">{lastMsg.text}</p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Conversation + CRM Stage Controls */}
          {activeThread && (
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
              <div className="px-5 py-4 border-b border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-blue-700 font-medium">
                      {TYPE_LABELS[activeThread.type]} · {activeThread.targetName}
                    </p>
                    <h3 className="text-base font-bold text-slate-900 truncate">
                      {activeThread.customerName}
                    </h3>
                    <p className="text-xs font-mono text-slate-500">{activeThread.customerPhone}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={`tel:${activeThread.customerPhone}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      Call
                    </a>
                    <a
                      href={buildWhatsAppUrl(
                        activeThread.customerPhone,
                        `Hello ${activeThread.customerName}, regarding your enquiry for ${activeThread.targetName}.`,
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                    {activeThread.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => onResolveInquiry(activeThread.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </div>

                {onUpdateInquiryStage && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
                    <label htmlFor="crm-lead-stage" className="font-medium text-slate-600">
                      Lead Stage:
                    </label>
                    <select
                      id="crm-lead-stage"
                      aria-label="Update lead CRM stage"
                      value={inferLeadStage(activeThread)}
                      onChange={(e) => {
                        const nextStage = e.target.value as LeadStage;
                        const numVal = dealValueDraft.trim() ? Number(dealValueDraft) : activeThread.dealValueInr;
                        onUpdateInquiryStage(activeThread.id, nextStage, numVal);
                      }}
                      className="px-2.5 py-1.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
                    >
                      <option value="new">New Lead</option>
                      <option value="contacted">Contacted</option>
                      <option value="quoted">Quoted</option>
                      <option value="won">Won Deal</option>
                      <option value="lost">Lost</option>
                    </select>

                    <label htmlFor="crm-deal-value" className="font-medium text-slate-600 ml-1">
                      Est. Value (₹):
                    </label>
                    <input
                      id="crm-deal-value"
                      type="number"
                      min={0}
                      step={500}
                      value={dealValueDraft}
                      onChange={(e) => setDealValueDraft(e.target.value)}
                      placeholder="e.g. 50000"
                      className="w-28 px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateInquiryStage(
                          activeThread.id,
                          inferLeadStage(activeThread),
                          Number(dealValueDraft || 0),
                        )
                      }
                      className="px-3 py-1.5 text-xs font-semibold text-slate-900 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 whitespace-nowrap"
                    >
                      Save Value
                    </button>
                  </div>
                )}
              </div>

              <div className="p-5 space-y-3 bg-slate-50/60 max-h-[340px] overflow-y-auto">
                {activeThread.messages.map((m) => {
                  const isBusiness = m.sender === 'business';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isBusiness ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                          isBusiness
                            ? 'bg-slate-900 text-white'
                            : 'bg-white border border-slate-200 text-slate-800'
                        }`}
                      >
                        <p className="text-[11px] opacity-75 font-medium mb-0.5">{m.senderName}</p>
                        <p>{m.text}</p>
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1 tabular-nums">
                        {m.createdAt.slice(0, 16).replace('T', ' ')}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="px-4 pt-3 bg-white border-t border-slate-200 flex items-center gap-1.5 overflow-x-auto">
                {QUICK_REPLIES.map((tpl) => (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => setReplyText(tpl)}
                    className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap shrink-0 transition-colors"
                  >
                    {tpl.slice(0, 38)}…
                  </button>
                ))}
              </div>

              <form
                onSubmit={handleReplySubmit}
                className="p-4 bg-white flex flex-col sm:flex-row gap-2.5"
              >
                <input
                  type="text"
                  aria-label={`Reply to ${activeThread.customerName}`}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={`Reply as ${responderName}...`}
                  className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send Reply
                </button>
              </form>
            </div>
          )}
        </div>
      )}
      </>
      )}
    </div>
  );
}
