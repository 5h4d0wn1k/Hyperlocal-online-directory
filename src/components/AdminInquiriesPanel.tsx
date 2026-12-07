import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
} from 'lucide-react';
import type { InquiryThread } from '../types/directory';
import { buildWhatsAppUrl } from '../utils/domain';

interface AdminInquiriesPanelProps {
  inquiries: InquiryThread[];
  responderName: string;
  onReplyInquiry: (threadId: string, text: string) => void;
  onResolveInquiry: (threadId: string) => void;
}

const TYPE_LABELS: Record<InquiryThread['type'], string> = {
  business_chat: 'Business Chat',
  job_application: 'Job Application',
  property_visit: 'Property Visit',
  support_ticket: 'Support Ticket',
};

export function AdminInquiriesPanel({
  inquiries,
  responderName,
  onReplyInquiry,
  onResolveInquiry,
}: AdminInquiriesPanelProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | InquiryThread['type']>('all');
  const [selectedId, setSelectedId] = useState<string>(inquiries[0]?.id || '');
  const [replyText, setReplyText] = useState('');

  const filtered = useMemo(() => {
    if (typeFilter === 'all') return inquiries;
    return inquiries.filter((t) => t.type === typeFilter);
  }, [inquiries, typeFilter]);

  const activeThread =
    filtered.find((t) => t.id === selectedId) || filtered[0] || null;

  const handleReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;
    onReplyInquiry(activeThread.id, replyText.trim());
    setReplyText('');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Inquiries, Business Chat & Applications Inbox
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Reply to directory customer chats, job applicants, property visit requests, and help tickets.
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

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          No inquiries in this category yet.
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
                    <span
                      className={`font-semibold capitalize ${
                        thread.status === 'resolved'
                          ? 'text-emerald-700'
                          : thread.status === 'replied'
                            ? 'text-slate-600'
                            : 'text-amber-700'
                      }`}
                    >
                      {thread.status}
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

          {/* Active Conversation */}
          {activeThread && (
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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

              <div className="p-5 space-y-3 bg-slate-50/60 max-h-[360px] overflow-y-auto">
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

              <form
                onSubmit={handleReplySubmit}
                className="p-4 border-t border-slate-200 bg-white flex flex-col sm:flex-row gap-2.5"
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
    </div>
  );
}
