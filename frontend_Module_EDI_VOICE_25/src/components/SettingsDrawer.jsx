import React, { useState } from 'react';
import { motion } from 'framer-motion';
import ConversationContext from '../context/ConversationContext';

// ============================================================================
// SETTINGS DRAWER
// ============================================================================

export default function SettingsDrawer({ onClose }) {
  const { settings, setSettings } = React.useContext(ConversationContext);
  const [localSettings, setLocalSettings] = useState(settings);

  // Default voices (ElevenLabs free tier voice)
  const defaultVoices = [
    { voiceId: 'EXAVITQu4vr4xnSDxMaL', displayName: 'Default Voice (ElevenLabs)' },
  ];

  const handleSave = () => {
    setSettings(localSettings);
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-2xl font-semibold mb-6 text-gray-900">Settings</h2>
        
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Language</label>
            <select
              value={localSettings.language}
              onChange={(e) => setLocalSettings({...localSettings, language: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="en-US">English (US)</option>
              <option value="en-GB">English (UK)</option>
              <option value="es-ES">Spanish</option>
              <option value="fr-FR">French</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Voice</label>
            <select
              value={localSettings.voiceId || 'EXAVITQu4vr4xnSDxMaL'}
              onChange={(e) => setLocalSettings({...localSettings, voiceId: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {defaultVoices.map((voice) => (
                <option key={voice.voiceId} value={voice.voiceId}>
                  {voice.displayName || voice.voiceId}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">Using ElevenLabs free tier voice</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Speed: {localSettings.speed.toFixed(1)}x
            </label>
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={localSettings.speed}
              onChange={(e) => setLocalSettings({...localSettings, speed: parseFloat(e.target.value)})}
              className="w-full"
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Auto-play responses</span>
            <button
              onClick={() => setLocalSettings({...localSettings, autoPlay: !localSettings.autoPlay})}
              className={`w-12 h-6 rounded-full transition-colors ${localSettings.autoPlay ? 'bg-blue-500' : 'bg-gray-300'}`}
            >
              <div className={`w-5 h-5 bg-white rounded-full shadow-md transform transition-transform ${localSettings.autoPlay ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Show subtitles</span>
            <button
              onClick={() => setLocalSettings({...localSettings, showSubtitles: !localSettings.showSubtitles})}
              className={`w-12 h-6 rounded-full transition-colors ${localSettings.showSubtitles ? 'bg-blue-500' : 'bg-gray-300'}`}
            >
              <div className={`w-5 h-5 bg-white rounded-full shadow-md transform transition-transform ${localSettings.showSubtitles ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
        </div>

        <div className="flex gap-3 mt-8">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            Save
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

