import React from 'react';
import { motion } from 'framer-motion';
import { Mic, MessageSquare, Wifi } from 'lucide-react';
import ConversationContext from '../context/ConversationContext';

// ============================================================================
// LANDING PAGE
// ============================================================================

export default function LandingPage() {
  const { setCurrentPage } = React.useContext(ConversationContext);

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-gray-50 to-blue-50 flex items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl w-full text-center"
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="w-32 h-32 mx-auto mb-8 relative"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full blur-xl opacity-50" />
          <div className="absolute inset-4 bg-white rounded-full shadow-2xl flex items-center justify-center">
            <Mic className="w-12 h-12 text-blue-500" />
          </div>
        </motion.div>

        <h1 className="text-5xl font-bold text-gray-900 mb-4">
          Voice AI Assistant
        </h1>
        <p className="text-xl text-gray-600 mb-12">
          Experience real-time voice conversations with AI. Speak naturally, get instant responses.
        </p>

        <div className="flex flex-col items-center gap-4">
          <button
            onClick={() => setCurrentPage('conversation')}
            className="px-8 py-4 bg-blue-500 text-white rounded-2xl text-lg font-semibold hover:bg-blue-600 transition-all hover:shadow-lg transform hover:scale-105"
          >
            Start Voice Assistant
          </button>

          <button
            onClick={() => setCurrentPage('admin')}
            className="px-6 py-2 bg-gray-800 text-white rounded-lg text-sm font-medium hover:bg-gray-900 transition-all hover:shadow-md flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Content Portal
          </button>
        </div>

        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { icon: Mic, title: 'Speak', desc: 'Press and speak naturally' },
            { icon: MessageSquare, title: 'Listen', desc: 'AI processes in real-time' },
            { icon: Wifi, title: 'Respond', desc: 'Get instant voice responses' }
          ].map((step, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-6 bg-white rounded-2xl shadow-lg"
            >
              <step.icon className="w-8 h-8 text-blue-500 mx-auto mb-3" />
              <h3 className="font-semibold text-gray-900 mb-2">{step.title}</h3>
              <p className="text-sm text-gray-600">{step.desc}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}


