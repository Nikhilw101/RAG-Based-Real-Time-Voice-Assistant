import React from 'react';
import { AnimatePresence } from 'framer-motion';
import { ConversationProvider } from './context/ConversationContext';
import ConversationContext from './context/ConversationContext';
import { AudioProvider } from './context/AudioContext';
import { AdminProvider } from './admin/context/AdminContext';
import AdminRouter from './admin/AdminRouter';
import Header from './components/Header';
import LandingPage from './pages/LandingPage';
import ConversationPage from './pages/ConversationPage';
import HistoryPage from './pages/HistoryPage';
import './App.css';

// Ensure context is available
if (!ConversationContext) {
  console.error('ConversationContext is not properly imported');
}

// ============================================================================
// PAGE ROUTER
// ============================================================================

function PageRouter() {
  const context = React.useContext(ConversationContext);

  // Safety check - ensure context is available
  if (!context) {
    console.error('ConversationContext is not available. Make sure PageRouter is wrapped in ConversationProvider.');
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Context Error</h1>
          <p className="text-gray-600">ConversationContext is not available. Please refresh the page.</p>
        </div>
      </div>
    );
  }

  const { currentPage } = context;

  // Admin panel routing
  if (currentPage === 'admin') {
    return (
      <AdminProvider>
        <AdminRouter />
      </AdminProvider>
    );
  }

  return (
    <div className="min-h-screen">
      {currentPage !== 'landing' && <Header />}

      <AnimatePresence mode="wait">
        {currentPage === 'landing' && <LandingPage key="landing" />}
        {currentPage === 'conversation' && <ConversationPage key="conversation" />}
        {currentPage === 'history' && <HistoryPage key="history" />}
      </AnimatePresence>
    </div>
  );
}

// ============================================================================
// MAIN APP
// ============================================================================

function App() {
  return (
    <AudioProvider>
      <ConversationProvider>
        <PageRouter />
      </ConversationProvider>
    </AudioProvider>
  );
}

export default App;
