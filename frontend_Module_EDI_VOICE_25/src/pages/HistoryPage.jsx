import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, History, MessageSquare, Trash2 } from 'lucide-react';
import ConversationContext from '../context/ConversationContext';

// ============================================================================
// HISTORY PAGE
// ============================================================================

function formatDate(timestamp) {
  const date = new Date(timestamp);
  const today = new Date();
  const isToday = date.toDateString() === today.toDateString();

  if (isToday) {
    return `Today · ${date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
  }

  return date.toLocaleString([], {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function HistoryPage() {
  const { conversations, clearConversations, setCurrentPage } =
    React.useContext(ConversationContext);
  const [confirmClear, setConfirmClear] = useState(false);

  const ordered = [...conversations].reverse();

  return (
    <div
      className="min-h-[calc(100dvh-4rem)] bg-gradient-to-b from-vit-50/60 via-white to-white"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-vit-600">
              Your activity
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              Conversation history
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Saved on this device. Nothing is uploaded.
            </p>
          </div>

          {conversations.length > 0 && (
            <button
              onClick={() => {
                if (!confirmClear) {
                  setConfirmClear(true);
                  return;
                }
                clearConversations();
                setConfirmClear(false);
              }}
              className={`mt-1 flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-colors ${
                confirmClear
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-red-50 text-red-600 hover:bg-red-100'
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {confirmClear ? 'Confirm clear' : 'Clear all'}
            </button>
          )}
        </div>

        {confirmClear && (
          <button
            onClick={() => setConfirmClear(false)}
            className="mt-3 text-xs font-semibold text-slate-500 underline"
          >
            Cancel
          </button>
        )}

        {conversations.length === 0 ? (
          <div className="mt-10 flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-vit-50 text-vit-500">
              <History className="h-7 w-7" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-ink">No conversations yet</h2>
            <p className="mt-1.5 max-w-sm text-sm text-slate-500">
              Your chats with the VIT assistant will appear here.
            </p>
            <button
              onClick={() => setCurrentPage('conversation')}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-vit-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-vit-700"
            >
              Ask your first question
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-3">
            {ordered.map((conversation, index) => (
              <motion.div
                key={`${conversation.timestamp}-${index}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index * 0.04, 0.3) }}
                className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-vit-200 hover:shadow-card sm:p-5"
              >
                <div className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-vit-50 text-vit-600">
                    <MessageSquare className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold leading-relaxed text-slate-800">
                      {conversation.preview}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                      <span>{formatDate(conversation.timestamp)}</span>
                      {conversation.messages?.length > 0 && (
                        <span>
                          {conversation.messages.length}{' '}
                          {conversation.messages.length === 1 ? 'message' : 'messages'}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => setCurrentPage('conversation')}
                    className="hidden shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold text-vit-600 transition-colors hover:bg-vit-50 sm:flex"
                  >
                    Continue
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
