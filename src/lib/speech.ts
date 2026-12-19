import { useCallback, useEffect, useState } from 'react';

export interface SpeechController {
  supported: boolean;
  speaking: boolean;
  paused: boolean;
  speak: (text: string, rate?: number) => void;
  togglePause: () => void;
  stop: () => void;
}

export function useSpeechSynthesis(): SpeechController {
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    return () => {
      if (supported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore cleanup issues
        }
      }
    };
  }, [supported]);

  const stop = useCallback(() => {
    if (!supported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
    setSpeaking(false);
    setPaused(false);
  }, [supported]);

  const speak = useCallback(
    (text: string, rate = 0.95) => {
      if (!supported || !text.trim()) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = Math.min(1.5, Math.max(0.6, rate));
        utterance.pitch = 1.0;
        utterance.onstart = () => {
          setSpeaking(true);
          setPaused(false);
        };
        utterance.onend = () => {
          setSpeaking(false);
          setPaused(false);
        };
        utterance.onerror = () => {
          setSpeaking(false);
          setPaused(false);
        };
        window.speechSynthesis.speak(utterance);
      } catch {
        setSpeaking(false);
        setPaused(false);
      }
    },
    [supported]
  );

  const togglePause = useCallback(() => {
    if (!supported) return;
    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        setPaused(false);
      } else if (window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
        setPaused(true);
      }
    } catch {
      // ignore
    }
  }, [supported]);

  return { supported, speaking, paused, speak, togglePause, stop };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  processLocally?: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}
