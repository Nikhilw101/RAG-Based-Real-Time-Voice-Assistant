import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { History, Info, Sparkles, Trash2, Volume2, X } from 'lucide-react';
import ConversationContext from '../context/ConversationContext';
import { BrandMark } from './Brand';

// ============================================================================
// SETTINGS DRAWER
// ============================================================================

function Toggle({ checked, onChange, label, description }) {
  return (
    <div className="flex items-start justify-between gap-4 py-4">
      <div>
        <p className="text-sm font-semibold text-slate-800">{label}</p>
        {description && (
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
            {description}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-1 h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-vit-600' : 'bg-slate-300'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-[22px]' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsDrawer({ onClose }) {
  const { settings, setSettings, clearConversations, conversations } =
    React.useContext(ConversationContext);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    clearConversations();
    setConfirmClear(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm"
        onClick={onClose}
      />

      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 34 }}
        className="relative flex h-full w-full sm:max-w-sm flex-col bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-ink">Settings</h2>
            <p className="text-xs text-slate-500">Personalise your assistant</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close settings"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-2">
          <section>
            <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Playback
            </p>
            <Toggle
              label="Auto-play answers"
              description="Speak each answer as soon as it arrives."
              checked={settings.autoPlay}
              onChange={(value) => setSettings({ ...settings, autoPlay: value })}
            />
            <Toggle
              label="Show timestamps"
              description="Display the time under each message."
              checked={settings.showSubtitles}
              onChange={(value) =>
                setSettings({ ...settings, showSubtitles: value })
              }
            />
          </section>

          <section className="mt-4 border-t border-slate-100 pt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Voice & language
            </p>
            <div className="mt-3 space-y-2.5">
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-3.5 py-3">
                <Volume2 className="h-4 w-4 shrink-0 text-vit-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-800">Sarah</p>
                  <p className="text-xs text-slate-500">
                    ElevenLabs natural voice
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-3.5 py-3">
                <Sparkles className="h-4 w-4 shrink-0 text-vit-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    English · हिंदी · मराठी
                  </p>
                  <p className="text-xs text-slate-500">
                    Detected automatically from your question
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="mt-4 border-t border-slate-100 pt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              History
            </p>
            <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-3">
              <History className="h-4 w-4 shrink-0 text-slate-500" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-800">
                  {conversations.length} saved{' '}
                  {conversations.length === 1 ? 'conversation' : 'conversations'}
                </p>
                <p className="text-xs text-slate-500">Stored on this device</p>
              </div>
            </div>
            <button
              onClick={handleClear}
              disabled={conversations.length === 0}
              className={`mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                conversations.length === 0
                  ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                  : confirmClear
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-red-50 text-red-600 hover:bg-red-100'
              }`}
            >
              <Trash2 className="h-4 w-4" />
              {confirmClear ? 'Tap again to confirm' : 'Clear conversation history'}
            </button>
            {confirmClear && (
              <button
                onClick={() => setConfirmClear(false)}
                className="mt-2 w-full text-center text-xs font-medium text-slate-500 underline"
              >
                Cancel
              </button>
            )}
          </section>

          <section className="mt-6 flex items-start gap-3 rounded-xl bg-vit-50 p-3.5">
            <BrandMark className="h-8 w-8 shrink-0" />
            <div>
              <p className="text-xs font-bold text-vit-900">
                VIT Pune Voice Assistant
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-vit-700/70">
                <Info className="h-3 w-3" />
                Answers come from the college knowledge base.
              </p>
            </div>
          </section>
        </div>

        <div className="border-t border-slate-200 p-4">
          <button
            onClick={onClose}
            className="w-full rounded-xl bg-vit-600 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-vit-700"
          >
            Done
          </button>
        </div>
      </motion.aside>
    </div>
  );
}
