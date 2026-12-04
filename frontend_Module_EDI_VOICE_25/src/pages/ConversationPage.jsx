import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUp,
  GraduationCap,
  Home,
  Megaphone,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  BriefcaseBusiness,
} from 'lucide-react';
import ConversationContext from '../context/ConversationContext';
import { useAudio } from '../context/AudioContext';
import ChatBubble from '../components/ChatBubble';
import MicButton from '../components/MicButton';
import VoiceVisualizer from '../components/VoiceVisualizer';
import { BrandMark } from '../components/Brand';
import { api } from '../api/api';
import { createAudioRecorder } from '../utils/audioRecorder';

// ============================================================================
// CONVERSATION PAGE
// ============================================================================

const SUGGESTIONS = [
  {
    icon: GraduationCap,
    label: 'Computer Engineering',
    prompt: 'Tell me about the Computer Engineering department.',
  },
  {
    icon: BriefcaseBusiness,
    label: 'Placements',
    prompt: 'What are the placement statistics and top recruiters?',
  },
  {
    icon: Home,
    label: 'Hostels',
    prompt: 'What hostel facilities are available for students?',
  },
  {
    icon: Megaphone,
    label: 'Latest notices',
    prompt: 'What are the latest notices at VIT Pune?',
  },
];

function TypingBubble() {
  return (
    <div className="flex items-end gap-2.5">
      <BrandMark className="mb-1 hidden h-8 w-8 shrink-0 sm:block" />
      <div className="rounded-2xl rounded-bl-md border border-slate-200/90 bg-white px-4 py-3 shadow-card">
        <div className="flex items-center gap-2.5">
          <span className="flex items-center gap-1" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="h-1.5 w-1.5 animate-blink rounded-full bg-vit-400"
                style={{ animationDelay: `${i * 150}ms` }}
              />
            ))}
          </span>
          <span className="text-xs font-medium text-slate-500">
            Searching the VIT knowledge base…
          </span>
        </div>
      </div>
    </div>
  );
}

export default function ConversationPage() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [textInput, setTextInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [recordingStartTime, setRecordingStartTime] = useState(null);
  const [micEnabled, setMicEnabled] = useState(true);
  const { setIsConnected, settings, saveConversation } =
    React.useContext(ConversationContext);
  const { playAudio } = useAudio();
  const recorderRef = useRef(null);
  const scrollRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const container = scrollRef.current;
    if (container) {
      container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, isProcessing]);

  // Verify the backend. The microphone is requested lazily on the first press,
  // which avoids a permission prompt on page load and works better in WebViews.
  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      try {
        await api.checkHealth();
        if (mounted) setIsConnected(true);
      } catch (initError) {
        console.error('Initialization error:', initError);
        if (mounted) {
          setIsConnected(false);
          setError(
            initError.message ||
              'Could not reach the assistant. Check your connection and try again.'
          );
        }
      }
    };

    initialize();

    return () => {
      mounted = false;
      if (recorderRef.current) recorderRef.current.cleanup();
      setIsConnected(false);
    };
  }, [setIsConnected]);

  const pushMessage = (message) => {
    setMessages((prev) => [...prev, message]);
  };

  const handleTextSubmit = async (event, preset) => {
    event?.preventDefault();
    const value = (preset ?? textInput).trim();
    if (!value || isProcessing) return;

    setTextInput('');
    setIsProcessing(true);
    setError(null);

    try {
      const userMessage = {
        type: 'user',
        text: value,
        timestamp: Date.now(),
      };
      pushMessage(userMessage);

      const result = await api.processText(value);

      const aiMessage = {
        type: 'ai',
        text: result.response || '',
        audio: result.audio || null,
        audioFormat: result.audioFormat || 'audio/mpeg',
        ttsError: result.ttsError || null,
        timestamp: Date.now(),
      };
      pushMessage(aiMessage);

      if (settings.autoPlay && result.audio) {
        try {
          const format = result.audioFormat
            ? result.audioFormat.split('/')[1] || 'mpeg'
            : 'mpeg';
          await playAudio(result.audio, format, `${aiMessage.timestamp}-ai`);
        } catch (audioError) {
          console.warn('Auto-play failed:', audioError);
        }
      }

      saveConversation({
        preview: value,
        timestamp: Date.now(),
        messages: [userMessage, aiMessage],
      });
    } catch (submitError) {
      console.error('Error processing text:', submitError);
      setError(submitError.message || 'Failed to process text input.');
      pushMessage({
        type: 'ai',
        text: `I'm sorry, I couldn't answer that just now. ${submitError.message || 'Please try again.'}`,
        timestamp: Date.now(),
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMicPress = async () => {
    try {
      setError(null);
      setTranscript('');

      if (!recorderRef.current) {
        const audioRecorder = await createAudioRecorder();
        recorderRef.current = audioRecorder;
      }

      if (!recorderRef.current) throw new Error('Audio recorder not available');
      if (recorderRef.current.getRecordingState()) return;

      try {
        recorderRef.current.start();
      } catch (startError) {
        const audioRecorder = await createAudioRecorder();
        recorderRef.current = audioRecorder;
        recorderRef.current.start();
      }

      setIsRecording(true);
      setRecordingStartTime(Date.now());
    } catch (recordError) {
      console.error('Error starting recording:', recordError);
      setError(
        recordError.message ||
          'Could not start recording. Please allow microphone access and try again.'
      );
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

      const recordingDuration = recordingStartTime
        ? (Date.now() - recordingStartTime) / 1000
        : 0;

      if (recordingDuration < 0.5) {
        setError('That was too quick. Hold the mic and speak for at least a second.');
        setIsProcessing(false);
        setRecordingStartTime(null);
        return;
      }

      const audioFile = await recorderRef.current.stop();
      setRecordingStartTime(null);

      if (!audioFile || audioFile.size < 1024) {
        setError('No audio was captured. Please check your microphone and try again.');
        setIsProcessing(false);
        return;
      }

      if (audioFile.size > 10 * 1024 * 1024) {
        setError('That recording is too large. Please keep it under 30 seconds.');
        setIsProcessing(false);
        return;
      }

      const result = await api.processVoice(audioFile);

      if (!result.transcribedText || !result.transcribedText.trim()) {
        setError('No speech detected. Please speak a little louder and try again.');
        setIsProcessing(false);
        return;
      }

      setTranscript(result.transcribedText);

      const userMessage = {
        type: 'user',
        text: result.transcribedText,
        timestamp: Date.now(),
      };
      pushMessage(userMessage);

      const aiMessage = {
        type: 'ai',
        text: result.response || '',
        audio: result.audio || null,
        audioFormat: result.audioFormat || 'audio/mpeg',
        ttsError: result.ttsError || null,
        timestamp: Date.now(),
      };
      pushMessage(aiMessage);

      if (settings.autoPlay && result.audio) {
        try {
          const format = result.audioFormat
            ? result.audioFormat.split('/')[1] || 'mpeg'
            : 'mpeg';
          await playAudio(result.audio, format, `${aiMessage.timestamp}-ai`);
        } catch (audioError) {
          console.warn('Auto-play failed:', audioError);
        }
      }

      saveConversation({
        preview: result.transcribedText || 'Voice input',
        timestamp: Date.now(),
        messages: [userMessage, aiMessage],
      });
    } catch (voiceError) {
      console.error('Error processing voice:', voiceError);
      setError(
        voiceError.message ||
          'Could not process that recording. Please try again.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const isBusy = isProcessing || isRecording;

  return (
    <div
      className="flex flex-col bg-gradient-to-b from-vit-50/60 via-white to-white"
      style={{
        // The sticky header occupies 4rem plus the device safe-area inset.
        height: 'calc(100dvh - 4rem - env(safe-area-inset-top, 0px))',
      }}
    >
      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-3xl px-3 py-6 sm:px-6 sm:py-8">
          {messages.length > 0 && (
            <div className="mb-4 flex items-center justify-between">
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                VIT knowledge base
              </p>
              <button
                onClick={() => {
                  setMessages([]);
                  setError(null);
                  setTranscript('');
                }}
                className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                New chat
              </button>
            </div>
          )}

          {messages.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="mx-auto max-w-2xl"
            >
              <div className="flex flex-col items-center text-center">
                <div className="relative">
                  <span className="absolute inset-0 rounded-full bg-vit-400/25 blur-2xl" />
                  <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-vit-100 bg-white shadow-card">
                    <BrandMark className="h-10 w-10" />
                  </div>
                </div>
                <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                  Namaste 👋
                </h1>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500 sm:text-base">
                  Ask me anything about VIT Pune. Hold the mic to speak, or pick
                  a question below.
                </p>
              </div>

              <div className="mt-7 grid gap-2.5 sm:grid-cols-2">
                {SUGGESTIONS.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => handleTextSubmit(null, item.prompt)}
                    className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-vit-300 hover:shadow-card"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-vit-50 text-vit-600 transition-colors group-hover:bg-vit-600 group-hover:text-white">
                      <item.icon className="h-4 w-4" />
                    </span>
                    <span>
                      <span className="block text-sm font-bold text-slate-800">
                        {item.label}
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-slate-500">
                        {item.prompt}
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-slate-400">
                <Sparkles className="h-3.5 w-3.5 text-vit-400" />
                Answers are retrieved from the official VIT knowledge base
              </div>
            </motion.div>
          ) : (
            <div className="space-y-4">
              <AnimatePresence initial={false}>
                {messages.map((message, index) => (
                  <ChatBubble key={`${message.timestamp}-${index}`} message={message} />
                ))}
              </AnimatePresence>
              {isProcessing && <TypingBubble />}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </div>

      {/* Composer */}
      <div className="shrink-0 border-t border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div
          className="mx-auto w-full max-w-3xl px-3 pt-3 sm:px-6"
          style={{ paddingBottom: 'max(0.85rem, env(safe-area-inset-bottom))' }}
        >
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-2.5 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5"
              role="alert"
            >
              <p className="text-xs font-medium leading-relaxed text-red-700">
                {error}
              </p>
              <button
                onClick={() => setError(null)}
                className="shrink-0 text-[11px] font-bold text-red-500 underline hover:text-red-700"
              >
                Dismiss
              </button>
            </motion.div>
          )}

          {isRecording && (
            <div className="mb-2.5 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2">
              <p className="flex items-center gap-2 text-xs font-bold text-red-600">
                <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                Listening… release the mic to send
              </p>
              <VoiceVisualizer isActive />
            </div>
          )}

          <form
            onSubmit={handleTextSubmit}
            className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-card focus-within:border-vit-300 focus-within:ring-4 focus-within:ring-vit-100"
          >
            <button
              type="button"
              onClick={() => setMicEnabled((value) => !value)}
              className={`mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
                micEnabled
                  ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                  : 'bg-red-50 text-red-500 hover:bg-red-100'
              }`}
              title={micEnabled ? 'Microphone on' : 'Microphone off'}
              aria-label={micEnabled ? 'Turn microphone off' : 'Turn microphone on'}
            >
              {micEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            </button>

            <textarea
              value={textInput}
              onChange={(event) => setTextInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  handleTextSubmit(event);
                }
              }}
              rows={1}
              placeholder={
                isRecording ? 'Listening…' : 'Ask about VIT Pune…'
              }
              className="max-h-32 min-h-[2.75rem] flex-1 resize-none bg-transparent px-1 py-2.5 text-sm leading-relaxed text-ink placeholder:text-slate-400 focus:outline-none"
              disabled={isRecording || isProcessing}
            />

            <MicButton
              isRecording={isRecording}
              onPress={handleMicPress}
              onRelease={handleMicRelease}
              disabled={isProcessing || !micEnabled}
              className="mb-0.5"
            />

            <button
              type="submit"
              disabled={!textInput.trim() || isBusy}
              className="mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-vit-600 text-white transition-all hover:bg-vit-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              aria-label="Send message"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
          </form>

          <p className="mt-2 hidden text-center text-[11px] text-slate-400 sm:block">
            Hold the mic to talk · Enter to send · Shift + Enter for a new line
          </p>
          <p className="mt-2 text-center text-[11px] text-slate-400 sm:hidden">
            Hold the mic to talk
          </p>
        </div>
      </div>
    </div>
  );
}
