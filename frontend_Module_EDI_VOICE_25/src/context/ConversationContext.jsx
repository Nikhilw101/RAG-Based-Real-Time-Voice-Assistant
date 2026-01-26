import React, { useState, useEffect } from 'react';
import { api } from '../api/api';

// ============================================================================
// CONVERSATION CONTEXT
// ============================================================================

const ConversationContext = React.createContext();

export function ConversationProvider({ children }) {
  const [currentPage, setCurrentPage] = useState('landing');
  const [isConnected, setIsConnected] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [currentConversation, setCurrentConversation] = useState(null);
  // Initialize settings with safe defaults
  // CRITICAL: Ensure language is always a valid string, never null/undefined
  const [settings, setSettings] = useState(() => {
    // Try to load from localStorage first
    const savedSettings = localStorage.getItem('voice_ai_settings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        // Validate and ensure language is always valid
        if (parsed.language && typeof parsed.language === 'string' && parsed.language.trim().length > 0) {
          return {
            language: parsed.language,
            voiceId: parsed.voiceId || 'EXAVITQu4vr4xnSDxMaL',
            pitch: parsed.pitch || 1.0,
            speed: parsed.speed || 1.0,
            autoPlay: parsed.autoPlay !== undefined ? parsed.autoPlay : true,
            showSubtitles: parsed.showSubtitles !== undefined ? parsed.showSubtitles : true,
            lowBandwidth: parsed.lowBandwidth || false
          };
        }
      } catch (error) {
        console.warn('Failed to parse saved settings:', error);
      }
    }
    // Default settings - language is always 'en-US'
    return {
      language: 'en-US',
      voiceId: 'EXAVITQu4vr4xnSDxMaL',
      pitch: 1.0,
      speed: 1.0,
      autoPlay: true,
      showSubtitles: true,
      lowBandwidth: false
    };
  });

  // Save settings to localStorage whenever they change
  // Only save if language is valid to prevent issues
  useEffect(() => {
    // Ensure language is always valid before saving
    if (settings && settings.language && typeof settings.language === 'string' && settings.language.trim().length > 0) {
      localStorage.setItem('voice_ai_settings', JSON.stringify(settings));
    } else if (settings) {
      // If language is invalid, fix it and save (but don't trigger setSettings to avoid loop)
      const fixedSettings = { ...settings, language: 'en-US' };
      localStorage.setItem('voice_ai_settings', JSON.stringify(fixedSettings));
      // Use a ref or flag to prevent infinite loop, but update state if needed
      // Actually, we'll just save the fixed version without updating state to avoid loop
    }
  }, [settings]);

  // Load conversations from localStorage on mount
  useEffect(() => {
    const loadConversations = async () => {
      try {
        const saved = await api.getConversations();
        setConversations(saved);
      } catch (error) {
        console.error('Error loading conversations:', error);
        setConversations([]);
      }
    };
    loadConversations();
  }, []);

  // Save conversations to localStorage with limit
  const saveConversation = (conv) => {
    try {
      // Keep only last 20 conversations to prevent storage overflow
      const updated = [...conversations, conv].slice(-20);
      setConversations(updated);
      localStorage.setItem('voice_ai_conversations', JSON.stringify(updated));
    } catch (error) {
      console.warn('Storage quota exceeded, clearing old conversations...');
      // If still failing, clear all and save only new one
      const fresh = [conv];
      setConversations(fresh);
      localStorage.setItem('voice_ai_conversations', JSON.stringify(fresh));
    }
  };

  return (
    <ConversationContext.Provider value={{
      currentPage,
      setCurrentPage,
      isConnected,
      setIsConnected,
      conversations,
      saveConversation,
      currentConversation,
      setCurrentConversation,
      settings,
      setSettings
    }}>
      {children}
    </ConversationContext.Provider>
  );
}

export default ConversationContext;

