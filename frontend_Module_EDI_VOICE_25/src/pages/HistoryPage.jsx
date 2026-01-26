import React from 'react';
import { motion } from 'framer-motion';
import { History } from 'lucide-react';
import ConversationContext from '../context/ConversationContext';

// ============================================================================
// HISTORY PAGE
// ============================================================================

export default function HistoryPage() {
  const { conversations, setCurrentPage } = React.useContext(ConversationContext);

  return (
    <div className="min-h-screen bg-gray-50 pt-20 pb-12 px-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Conversation History</h1>
        
        {conversations.length === 0 ? (
          <div className="text-center py-16">
            <History className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No conversations yet. Start your first one!</p>
            <button
              onClick={() => setCurrentPage('conversation')}
              className="mt-6 px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
            >
              Start Conversation
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {conversations.map((conv, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="p-6 bg-white rounded-2xl shadow-md hover:shadow-lg transition-shadow"
              >
                <p className="text-gray-900 mb-2">{conv.preview}</p>
                <p className="text-sm text-gray-500">{new Date(conv.timestamp).toLocaleString()}</p>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


