import React, { createContext, useContext, useState, useRef, useCallback } from 'react';

// ============================================================================
// AUDIO CONTEXT - Global Audio Manager
// ============================================================================
// Manages single audio instance to prevent overlaps and enable pause/resume

const AudioContext = createContext();

export function AudioProvider({ children }) {
    const [currentAudio, setCurrentAudio] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [currentMessageId, setCurrentMessageId] = useState(null);
    const audioRef = useRef(null);

    // Stop any currently playing audio
    const stopCurrentAudio = useCallback(() => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            audioRef.current = null;
        }
        setCurrentAudio(null);
        setIsPlaying(false);
        setIsPaused(false);
        setCurrentMessageId(null);
    }, []);

    // Play new audio (stops any currently playing audio)
    const playAudio = useCallback(async (base64Audio, format = 'mpeg', messageId = null) => {
        try {
            // Stop any currently playing audio first
            stopCurrentAudio();

            if (!base64Audio || typeof base64Audio !== 'string') {
                throw new Error('Invalid audio data');
            }

            // Normalize format
            let normalizedFormat = format.toLowerCase();
            if (normalizedFormat.includes('/')) {
                normalizedFormat = normalizedFormat.split('/')[1];
            }
            if (normalizedFormat === 'mp3') {
                normalizedFormat = 'mpeg';
            }

            // Create audio URL
            const audioUrl = `data:audio/${normalizedFormat};base64,${base64Audio}`;

            // Create new audio element
            const audio = new Audio(audioUrl);
            audioRef.current = audio;
            setCurrentAudio(audio);
            setCurrentMessageId(messageId);

            // Set up event listeners
            audio.onplay = () => {
                setIsPlaying(true);
                setIsPaused(false);
            };

            audio.onpause = () => {
                setIsPlaying(false);
                if (audio.currentTime > 0 && audio.currentTime < audio.duration) {
                    setIsPaused(true);
                }
            };

            audio.onended = () => {
                setIsPlaying(false);
                setIsPaused(false);
                setCurrentAudio(null);
                setCurrentMessageId(null);
                audioRef.current = null;
            };

            audio.onerror = () => {
                console.error('Audio playback error');
                stopCurrentAudio();
            };

            // Play audio
            await audio.play();

            return audio;
        } catch (error) {
            console.error('Error playing audio:', error);
            stopCurrentAudio();
            throw error;
        }
    }, [stopCurrentAudio]);

    // Pause current audio
    const pauseAudio = useCallback(() => {
        if (audioRef.current && isPlaying) {
            audioRef.current.pause();
            setIsPlaying(false);
            setIsPaused(true);
        }
    }, [isPlaying]);

    // Resume paused audio
    const resumeAudio = useCallback(async () => {
        if (audioRef.current && isPaused) {
            try {
                await audioRef.current.play();
                setIsPlaying(true);
                setIsPaused(false);
            } catch (error) {
                console.error('Error resuming audio:', error);
                stopCurrentAudio();
            }
        }
    }, [isPaused, stopCurrentAudio]);

    // Stop audio (reset to beginning)
    const stopAudio = useCallback(() => {
        stopCurrentAudio();
    }, [stopCurrentAudio]);

    const value = {
        currentAudio,
        isPlaying,
        isPaused,
        currentMessageId,
        playAudio,
        pauseAudio,
        resumeAudio,
        stopAudio,
    };

    return (
        <AudioContext.Provider value={value}>
            {children}
        </AudioContext.Provider>
    );
}

export function useAudio() {
    const context = useContext(AudioContext);
    if (!context) {
        throw new Error('useAudio must be used within AudioProvider');
    }
    return context;
}

export default AudioContext;
