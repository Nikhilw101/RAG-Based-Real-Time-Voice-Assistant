import React, { useState } from 'react';
import { History, Settings, Wifi, WifiOff, MessageSquare } from 'lucide-react';
import ConversationContext from '../context/ConversationContext';
import SettingsDrawer from './SettingsDrawer';

// ============================================================================
// HEADER COMPONENT
// ============================================================================

export default function Header() {
  const { isConnected, currentPage, setCurrentPage } = React.useContext(ConversationContext);
  const [showSettings, setShowSettings] = useState(false);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MessageSquare className="w-6 h-6 text-blue-500" />
            <h1 className="text-xl font-semibold text-gray-900">Voice AI Assistant</h1>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              {isConnected ? (
                <>
                  <Wifi className="w-4 h-4 text-green-500" />
                  <span className="text-sm text-gray-600">Connected</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-400">Disconnected</span>
                </>
              )}
            </div>

            <button
              onClick={() => setCurrentPage('history')}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
              aria-label="View conversation history"
            >
              <History className="w-5 h-5 text-gray-600" />
            </button>

            <button
              onClick={() => setShowSettings(true)}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
              aria-label="Open settings"
            >
              <Settings className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>
      </header>
      
      {showSettings && <SettingsDrawer onClose={() => setShowSettings(false)} />}
    </>
  );
}

