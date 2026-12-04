import React, { useState } from 'react';
import {
  History,
  Settings,
  MessageSquare,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import ConversationContext from '../context/ConversationContext';
import SettingsDrawer from './SettingsDrawer';
import { BrandLockup } from './Brand';

// ============================================================================
// HEADER
// ============================================================================

function NavButton({ active, onClick, icon: Icon, label, hideOnMobile = false }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
        active
          ? 'bg-vit-50 text-vit-700'
          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
      } ${hideOnMobile ? 'hidden sm:flex' : ''}`}
      aria-current={active ? 'page' : undefined}
    >
      <Icon className="h-4 w-4" />
      <span className={hideOnMobile ? 'hidden md:inline' : ''}>{label}</span>
    </button>
  );
}

export default function Header() {
  const { isConnected, currentPage, setCurrentPage } = React.useContext(
    ConversationContext
  );
  const [showSettings, setShowSettings] = useState(false);

  return (
    <>
      <header
        className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl"
        // Capacitor pads the window on older WebViews (env() then resolves to 0)
        // and passes the insets through as CSS variables on newer ones.
        style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-3 sm:px-6">
          <button
            onClick={() => setCurrentPage('landing')}
            className="flex items-center rounded-xl p-1 transition-opacity hover:opacity-80"
            aria-label="VIT Pune Voice Assistant home"
          >
            <span className="hidden sm:block">
              <BrandLockup />
            </span>
            <span className="sm:hidden">
              <BrandLockup compact />
            </span>
          </button>

          <nav className="flex items-center gap-1">
            <NavButton
              active={currentPage === 'conversation'}
              onClick={() => setCurrentPage('conversation')}
              icon={MessageSquare}
              label="Assistant"
            />
            <NavButton
              active={currentPage === 'history'}
              onClick={() => setCurrentPage('history')}
              icon={History}
              label="History"
              hideOnMobile
            />
            <NavButton
              active={false}
              onClick={() => setCurrentPage('admin')}
              icon={ShieldCheck}
              label="Admin"
              hideOnMobile
            />
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <span
              className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold sm:flex ${
                isConnected
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-slate-50 text-slate-500'
              }`}
              title={isConnected ? 'Connected to the assistant' : 'Connecting…'}
            >
              {isConnected ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" />
              )}
              {isConnected ? 'Live' : 'Offline'}
            </span>

            <span
              className={`h-2.5 w-2.5 rounded-full sm:hidden ${
                isConnected ? 'bg-emerald-500' : 'bg-slate-300'
              }`}
              aria-label={isConnected ? 'Connected' : 'Offline'}
            />

            <button
              onClick={() => setCurrentPage('history')}
              className="rounded-full p-2.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 sm:hidden"
              aria-label="Conversation history"
            >
              <History className="h-5 w-5" />
            </button>

            <button
              onClick={() => setShowSettings(true)}
              className="rounded-full p-2.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
              aria-label="Open settings"
            >
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {showSettings && <SettingsDrawer onClose={() => setShowSettings(false)} />}
    </>
  );
}
