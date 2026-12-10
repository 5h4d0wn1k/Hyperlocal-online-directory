import React, { useEffect, useState } from 'react';
import { MessageCircle, MessageSquare, Phone, Send, X } from 'lucide-react';
import type { BusinessListing, InquiryThread } from '../types/directory';
import { buildWhatsAppUrl } from '../utils/domain';

const QUICK_PROMPTS = [
  'Please share pricing & quotation details.',
  'Are you available for a site visit this week?',
  'Can I book an appointment tomorrow?',
];

interface ChatDrawerModalProps {
  business: BusinessListing;
  existingThread?: InquiryThread | null;
  defaultSenderName: string;
  defaultSenderPhone: string;
  onClose: () => void;
  onSendMessage: (payload: {
    business: BusinessListing;
    senderName: string;
    senderPhone: string;
    text: string;
  }) => void;
}

export function ChatDrawerModal({
  business,
  existingThread,
  defaultSenderName,
  defaultSenderPhone,
  onClose,
  onSendMessage,
}: ChatDrawerModalProps) {
  const [senderName, setSenderName] = useState(
    existingThread?.customerName || defaultSenderName || '',
  );
  const [senderPhone, setSenderPhone] = useState(
    existingThread?.customerPhone || defaultSenderPhone || '',
  );
  const [messageText, setMessageText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const messages = existingThread?.messages || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (senderName.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (senderPhone.replace(/\D/g, '').length < 7) {
      setError('Please enter a valid phone or WhatsApp number.');
      return;
    }
    if (!messageText.trim()) {
      setError('Please write a message before sending.');
      return;
    }
    setError('');
    onSendMessage({
      business,
      senderName: senderName.trim(),
      senderPhone: senderPhone.trim(),
      text: messageText.trim(),
    });
    setMessageText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-end sm:items-center justify-end sm:justify-center p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chat-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full sm:max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-scale-in">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-950 text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-slate-300 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
              Direct Business Chat
            </p>
            <h2 id="chat-drawer-title" className="font-display text-base font-bold truncate mt-0.5">
              {business.businessName}
            </h2>
            <p className="text-xs text-slate-300 truncate">
              {business.ownerName} · {business.city} · Open {business.openTime}–{business.closeTime}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat drawer"
            className="p-2 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Direct Actions Strip */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-600 truncate">
            Saved in Inquiries & visible to {business.ownerName}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={`tel:${business.mobile}`}
              className="inline-flex items-center gap-1 px-2.5 py-1 font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-100"
            >
              <Phone className="w-3 h-3" />
              Call
            </a>
            <a
              href={buildWhatsAppUrl(
                business.whatsappNo,
                messageText.trim() || `Hello ${business.businessName}, I would like to enquire about your services.`,
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100"
            >
              <MessageCircle className="w-3 h-3" />
              WhatsApp
            </a>
          </div>
        </div>

        {/* Message Thread */}
        <div
          className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50/50 min-h-[200px]"
          data-testid="chat-messages-list"
        >
          {messages.length === 0 ? (
            <div className="text-center py-8 space-y-1.5">
              <p className="text-sm font-semibold text-slate-800">
                Start a conversation with {business.businessName}
              </p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Ask about pricing, appointment availability, site visits, or service quotes.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isCustomer = msg.sender === 'customer';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      isCustomer
                        ? 'bg-blue-700 text-white'
                        : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                  >
                    <p className="text-[11px] opacity-80 font-medium mb-0.5">{msg.senderName}</p>
                    <p>{msg.text}</p>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 tabular-nums">
                    {msg.createdAt.slice(0, 16).replace('T', ' ')}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Composer */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 bg-white space-y-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => setMessageText(prompt)}
                className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md whitespace-nowrap shrink-0 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>
          {error && <p className="text-xs text-red-700 font-medium">{error}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              aria-label="Your Name"
              required
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Your Name *"
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
            <input
              type="tel"
              aria-label="Your Phone or WhatsApp"
              required
              value={senderPhone}
              onChange={(e) => setSenderPhone(e.target.value)}
              placeholder="Phone / WhatsApp *"
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              aria-label="Chat message"
              required
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder={`Write to ${business.businessName}...`}
              className="flex-1 px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
