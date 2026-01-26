import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ConversationContext from '../context/ConversationContext';
import { useAudio } from '../context/AudioContext';
import ChatBubble from '../components/ChatBubble';
import MicButton from '../components/MicButton';
import VoiceVisualizer from '../components/VoiceVisualizer';
import { api } from '../api/api';
import { createAudioRecorder } from '../utils/audioRecorder';
import { Mic, MicOff } from 'lucide-react';

// ============================================================================
// CONVERSATION PAGE (Main Voice & Text Interface)
// ============================================================================

export default function ConversationPage() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [textInput, setTextInput] = useState(''); // New state for text input
  const [messages, setMessages] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [recorder, setRecorder] = useState(null);
  const [recordingStartTime, setRecordingStartTime] = useState(null);
  const [micEnabled, setMicEnabled] = useState(true); // Mic on/off toggle
  const { setIsConnected, settings, saveConversation } = React.useContext(ConversationContext);
  const { playAudio } = useAudio();
  const recorderRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Initialize audio recorder and check backend health
  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      try {
        // Check backend health
        await api.checkHealth();
        if (mounted) setIsConnected(true);

        // Initialize audio recorder
        const audioRecorder = await createAudioRecorder();
        if (mounted) {
          recorderRef.current = audioRecorder;
          setRecorder(audioRecorder);
        }
      } catch (error) {
        console.error('Initialization error:', error);
        if (mounted) {
          setIsConnected(false);
          setError(error.message || 'Failed to initialize. Please check your microphone permissions and backend connection.');
        }
      }
    };

    initialize();

    return () => {
      mounted = false;
      if (recorderRef.current) {
        recorderRef.current.cleanup();
      }
      setIsConnected(false);
    };
  }, [setIsConnected]);

  // Handle Text Submission
  const handleTextSubmit = async (e) => {
    e.preventDefault();
    if (!textInput.trim() || isProcessing) return;

    const userText = textInput.trim();
    setTextInput('');
    setIsProcessing(true);
    setError(null);

    try {
      // Add user message immediately
      const userMessage = {
        type: 'user',
        text: userText,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMessage]);

      console.log('💬 [ConversationPage] Processing text input:', userText);
      const result = await api.processText(userText);

      // Add AI response
      const aiMessage = {
        type: 'ai',
        text: result.response || '',
        audio: result.audio || null,
        audioFormat: result.audioFormat || 'audio/mpeg',
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, aiMessage]);

      // Auto-play audio if enabled (uses AudioContext to prevent overlaps)
      if (settings.autoPlay && result.audio) {
        try {
          const format = result.audioFormat ? result.audioFormat.split('/')[1] || 'mpeg' : 'mpeg';
          const messageId = `${Date.now()}-ai`;
          await playAudio(result.audio, format, messageId);
        } catch (audioError) {
          console.warn('⚠️ [ConversationPage] Auto-play failed:', audioError);
        }
      }

      // Save conversation
      saveConversation({
        preview: userText,
        timestamp: Date.now(),
        messages: [userMessage, aiMessage],
      });

    } catch (error) {
      console.error('Error processing text:', error);
      setError(error.message || 'Failed to process text input.');

      // Add error message to chat
      setMessages((prev) => [
        ...prev,
        {
          type: 'ai',
          text: `I'm sorry, I encountered an error: ${error.message}. Please try again.`,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMicPress = async () => {
    try {
      setError(null);
      setTranscript('');

      // Ensure recorder is initialized
      if (!recorderRef.current) {
        console.log('Recorder not initialized, creating new recorder...');
        try {
          const audioRecorder = await createAudioRecorder();
          recorderRef.current = audioRecorder;
          setRecorder(audioRecorder);
        } catch (initError) {
          console.error('Failed to initialize recorder:', initError);
          throw new Error('Failed to initialize microphone. Please check permissions and try again.');
        }
      }

      // Verify recorder is ready
      if (!recorderRef.current) {
        throw new Error('Audio recorder not available');
      }

      // Check if already recording
      if (recorderRef.current.getRecordingState()) {
        console.warn('Already recording, ignoring duplicate start');
        return;
      }

      // Start recording
      try {
        recorderRef.current.start();
        setIsRecording(true);
        setRecordingStartTime(Date.now());
        console.log('✅ Recording started');
      } catch (startError) {
        console.error('Error starting recorder:', startError);
        // Try to reinitialize if start fails
        try {
          const audioRecorder = await createAudioRecorder();
          recorderRef.current = audioRecorder;
          setRecorder(audioRecorder);
          recorderRef.current.start();
          setIsRecording(true);
          setRecordingStartTime(Date.now());
          console.log('✅ Recording started after reinitialization');
        } catch (retryError) {
          throw new Error('Failed to start recording. Please check your microphone permissions.');
        }
      }
    } catch (error) {
      console.error('Error starting recording:', error);
      setError(error.message || 'Failed to start recording');
      setIsRecording(false);
      setRecordingStartTime(null);
    }
  };

  const handleMicRelease = async () => {
    if (!recorderRef.current || !isRecording) {
      setIsRecording(false);
      return;
    }

    try {
      setIsRecording(false);
      setIsProcessing(true);
      setError(null);

      // Check minimum recording duration (at least 0.5 seconds)
      const recordingDuration = recordingStartTime ? (Date.now() - recordingStartTime) / 1000 : 0;
      if (recordingDuration < 0.5) {
        setError('Recording too short. Please hold the button and speak for at least half a second.');
        setIsProcessing(false);
        setRecordingStartTime(null);
        return;
      }

      // Stop recording and get audio file
      const audioFile = await recorderRef.current.stop();
      setRecordingStartTime(null);

      // Log audio file info for debugging
      console.log('Audio file created:', {
        name: audioFile.name,
        size: audioFile.size,
        type: audioFile.type,
        sizeKB: (audioFile.size / 1024).toFixed(2) + ' KB',
        duration: recordingDuration.toFixed(2) + ' seconds'
      });

      // Frontend validation before sending (required)
      // This prevents unnecessary API calls and provides immediate feedback

      // 1. Check minimum size (44 bytes = minimum for any valid audio file)
      if (audioFile.size < 44) {
        setError('Audio recording is too short or invalid. Please record again and speak clearly for at least half a second.');
        setIsProcessing(false);
        return;
      }

      // 2. Check if file is empty
      if (audioFile.size === 0) {
        setError('Audio recording is empty. Please check your microphone permissions and try again.');
        setIsProcessing(false);
        return;
      }

      // 3. Validate file type is supported
      // Note: Some browsers include codec parameters (e.g., "audio/webm;codecs=opus")
      // So we check if the base type (without codec params) matches any supported type
      const supportedBaseTypes = [
        'audio/wav',
        'audio/mpeg',
        'audio/mp3',
        'audio/webm',
        'audio/ogg',
        'audio/m4a',
        'audio/x-m4a'
      ];

      // Note: Some browsers may not set the type, so we allow empty type
      // The backend will handle format detection
      if (audioFile.type) {
        const baseType = audioFile.type.split(';')[0].trim(); // Remove codec parameters
        const isSupported = supportedBaseTypes.includes(baseType);

        if (!isSupported) {
          setError(`Unsupported audio format: ${audioFile.type}. Please try recording again.`);
          setIsProcessing(false);
          return;
        }
      }

      // 4. Check if recording captured actual data (not just silence)
      // Minimum reasonable size for a short recording: ~1KB for very short clips
      if (audioFile.size < 1024 && recordingDuration < 1.0) {
        setError('Recording is too short. Please hold the button and speak for at least 1 second.');
        setIsProcessing(false);
        return;
      }

      // 5. Check maximum size (10MB limit)
      if (audioFile.size > 10 * 1024 * 1024) {
        setError('Audio file too large. Maximum size is 10MB. Please record a shorter message.');
        setIsProcessing(false);
        return;
      }

      // Log validation success
      console.log('✅ Audio validation passed:', {
        size: audioFile.size,
        type: audioFile.type || 'unknown (will be auto-detected by backend)',
        sizeKB: (audioFile.size / 1024).toFixed(2) + ' KB',
        duration: recordingDuration.toFixed(2) + 's'
      });

      // Process voice through pipeline
      // New API format: { transcribedText, response, audio, audioFormat, language, pipeline }
      console.log('🎤 [ConversationPage] Processing voice through pipeline...');
      const result = await api.processVoice(audioFile);

      // Log pipeline completion
      console.log('✅ [ConversationPage] Pipeline completed:', {
        language: result.language || 'en',
        transcriptLength: result.transcribedText?.length || 0,
        responseLength: result.response?.length || 0,
        hasAudio: !!result.audio,
        audioSource: result.pipeline?.audioSource || 'ElevenLabs API (Free Tier)',
        pipeline: result.pipeline || {}
      });

      // Validate required fields according to documentation
      if (!result.transcribedText || result.transcribedText.trim().length === 0) {
        setError('No speech detected. Please speak clearly.');
        setIsProcessing(false);
        return; // Exit early, don't add to messages
      }

      // Update transcript
      setTranscript(result.transcribedText);

      console.log('📝 [ConversationPage] Transcript:', result.transcribedText);

      // Add user message
      const userMessage = {
        type: 'user',
        text: result.transcribedText,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMessage]);

      // Add AI response with audio (new format from docs)
      // Note: audio might be empty if TTS failed, but we still show the text
      const aiMessage = {
        type: 'ai',
        text: result.response || '',
        audio: result.audio || null,
        audioFormat: result.audioFormat || 'audio/mpeg',
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, aiMessage]);

      // If audio response is missing but we have text, show a warning
      if (!result.audio && result.response) {
        console.warn('Audio response not available, but text response received');
      }

      // Auto-play audio if enabled (uses AudioContext to prevent overlaps)
      if (settings.autoPlay && result.audio) {
        try {
          console.log('🔊 [ConversationPage] Playing audio response from:', result.pipeline?.audioSource || 'ElevenLabs API');
          // Extract format from audioFormat (e.g., "audio/mpeg" -> "mpeg")
          const format = result.audioFormat ? result.audioFormat.split('/')[1] || 'mpeg' : 'mpeg';
          const messageId = `${Date.now()}-ai`;
          await playAudio(result.audio, format, messageId);
          console.log('✅ [ConversationPage] Audio playback completed');
        } catch (audioError) {
          console.warn('⚠️ [ConversationPage] Auto-play failed:', audioError);
        }
      } else if (result.audio) {
        console.log('ℹ️ [ConversationPage] Audio available but auto-play is disabled');
      } else {
        console.warn('⚠️ [ConversationPage] No audio response received');
      }

      // Save conversation
      saveConversation({
        preview: result.transcribedText || 'Voice input',
        timestamp: Date.now(),
        messages: [userMessage, aiMessage],
      });
    } catch (error) {
      console.error('Error processing voice:', error);

      const errorMessage = error.message || 'Failed to process voice input. Please try again.';

      // Handle specific backend error messages with user-friendly guidance
      if (errorMessage.toLowerCase().includes('audio format may be corrupted') ||
        errorMessage.toLowerCase().includes('corrupt or unsupported data') ||
        errorMessage.toLowerCase().includes('audio format issue')) {
        setError('Audio format issue detected. Please try recording again. Make sure your microphone is working properly.');
      }
      else if (errorMessage.toLowerCase().includes('audio buffer is too small') ||
        errorMessage.toLowerCase().includes('too small or invalid') ||
        errorMessage.toLowerCase().includes('too short or invalid') ||
        errorMessage.toLowerCase().includes('recording is too short')) {
        setError('Recording is too short. Please hold the button longer and speak clearly for at least 1-2 seconds.');
      }
      else if (errorMessage.toLowerCase().includes('failed to decode base64') ||
        errorMessage.toLowerCase().includes('audio encoding error')) {
        setError('Audio encoding error. Please try recording again. If the problem persists, refresh the page.');
      }
      else if (errorMessage.toLowerCase().includes('no speech detected') ||
        errorMessage.toLowerCase().includes('speak clearly')) {
        // Check if this is a backend "no speech detected" error
        if (errorMessage.toLowerCase().includes('no speech detected in audio') ||
          errorMessage.toLowerCase().includes('backend could not detect speech')) {
          setError('Backend could not detect speech in audio. The audio file appears valid, but speech recognition failed. Please try speaking more clearly, closer to the microphone, or check backend configuration.');
        } else {
          setError('No speech detected. Please speak clearly and ensure your microphone is working.');
        }
      }
      else if (errorMessage.toLowerCase().includes('whisper') ||
        errorMessage.toLowerCase().includes('transcription failed') ||
        errorMessage.toLowerCase().includes('speech recognition failed')) {
        setError('Speech recognition failed. Please check your microphone and try again. Ensure you are speaking clearly.');
      }
      else if (errorMessage.toLowerCase().includes('no transcript returned') ||
        errorMessage.toLowerCase().includes('no transcript')) {
        setError('No speech detected in audio. Please speak clearly into your microphone and try again. Make sure your microphone is working and not muted.');
      }
      else if (errorMessage.toLowerCase().includes('silent') ||
        errorMessage.toLowerCase().includes('appears to be silent')) {
        setError('Audio recording appears to be silent. Please speak clearly into your microphone and ensure it is working properly.');
      }
      else if (errorMessage.toLowerCase().includes('empty') ||
        errorMessage.toLowerCase().includes('no audio data') ||
        errorMessage.toLowerCase().includes('recording is empty')) {
        setError('No audio was recorded. Please check your microphone permissions and try again.');
      }
      else if (errorMessage.toLowerCase().includes('corrupted') ||
        errorMessage.toLowerCase().includes('unsupported data') ||
        errorMessage.toLowerCase().includes('invalid')) {
        setError('Audio format issue. Please try recording again with a clear voice.');
      }
      // Handle TTS (ElevenLabs) errors - show text response if available, warn about audio
      else if (errorMessage.toLowerCase().includes('elevenlabs') ||
        errorMessage.toLowerCase().includes('tts') ||
        errorMessage.toLowerCase().includes('audio generation')) {
        setError('Audio generation failed. The text response was generated, but audio playback is unavailable.');

        // If we have a transcript, we can still show the user's message
        if (transcript) {
          const userMessage = {
            type: 'user',
            text: transcript,
            timestamp: Date.now(),
          };
          setMessages((prev) => [...prev, userMessage]);

          // Show helpful error message in chat
          setMessages((prev) => [
            ...prev,
            {
              type: 'ai',
              text: 'I received your message, but there was an issue generating the audio response. This is likely a backend configuration issue with ElevenLabs TTS. Please check: 1) ElevenLabs API key is valid, 2) API quota is available.',
              timestamp: Date.now(),
            },
          ]);
        }
      }
      // Handle network/connection errors
      else if (errorMessage.toLowerCase().includes('failed to connect') ||
        errorMessage.toLowerCase().includes('network error')) {
        setError('Connection error. Please ensure the backend server is running and try again.');
      }
      // Handle other errors
      else {
        setError(errorMessage);

        // Add error message to chat for other errors (only if we have transcript and it's not a recording issue)
        if (transcript && !errorMessage.toLowerCase().includes('recording') && !errorMessage.toLowerCase().includes('microphone')) {
          setMessages((prev) => [
            ...prev,
            {
              type: 'ai',
              text: `I'm sorry, I encountered an error: ${errorMessage}. Please try again.`,
              timestamp: Date.now(),
            },
          ]);
        }
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-gray-50 to-blue-50 pt-20 pb-40">
      <div className="max-w-4xl mx-auto px-6">
        {/* Error Message */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-4 bg-red-50 border border-red-200 rounded-2xl"
          >
            <p className="text-sm text-red-600 font-medium">{error}</p>
            <button
              onClick={() => setError(null)}
              className="mt-2 text-xs text-red-500 hover:text-red-700 underline"
            >
              Dismiss
            </button>
          </motion.div>
        )}

        {/* Messages */}
        <div className="space-y-4 mb-8">
          <AnimatePresence>
            {messages.map((msg, i) => (
              <ChatBubble key={i} message={msg} />
            ))}
          </AnimatePresence>
          <div ref={messagesEndRef} />
        </div>

        {/* Processing Indicator */}
        {isProcessing && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-2xl"
          >
            <p className="text-sm text-blue-600 font-medium mb-1">Processing...</p>
            <p className="text-xs text-blue-500">Thinking...</p>
          </motion.div>
        )}

        {/* Live Transcript */}
        {isRecording && transcript && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-2xl"
          >
            <p className="text-sm text-blue-600 font-medium mb-1">Live Transcript</p>
            <p className="text-gray-900">{transcript}</p>
          </motion.div>
        )}

        {/* Recording Indicator */}
        {isRecording && !transcript && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl"
          >
            <p className="text-sm text-red-600 font-medium">Recording...</p>
            <p className="text-xs text-red-500">Speak now</p>
          </motion.div>
        )}

        {/* Visualizer */}
        <VoiceVisualizer isActive={isRecording || isProcessing} />
      </div>

      {/* Input Area (Mic + Text) */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-gray-200 p-4">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          {/* Mic Toggle Button */}
          <button
            onClick={() => setMicEnabled(!micEnabled)}
            className={`p-3 rounded-full transition-all ${micEnabled
              ? 'bg-green-100 hover:bg-green-200 text-green-600'
              : 'bg-red-100 hover:bg-red-200 text-red-600'
              }`}
            title={micEnabled ? 'Microphone On' : 'Microphone Off'}
          >
            {micEnabled ? (
              <Mic className="w-5 h-5" />
            ) : (
              <MicOff className="w-5 h-5" />
            )}
          </button>

          {/* Mic Button */}
          <div className="flex-shrink-0">
            <MicButton
              isRecording={isRecording}
              onPress={handleMicPress}
              onRelease={handleMicRelease}
              disabled={isProcessing || !recorder || !micEnabled}
            />
          </div>

          {/* Text Input */}
          <form onSubmit={handleTextSubmit} className="flex-1 flex gap-2">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 px-4 py-3 rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white shadow-sm"
              disabled={isRecording || isProcessing}
            />
            <button
              type="submit"
              disabled={!textInput.trim() || isRecording || isProcessing}
              className="px-6 py-3 bg-blue-600 text-white rounded-full font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
