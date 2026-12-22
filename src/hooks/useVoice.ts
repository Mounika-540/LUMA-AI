import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function useVoice(options: {
  speechRate: number;
  speechPitch: number;
  preferredVoiceUri: string;
  onTranscriptFinal: (text: string) => void;
  onTranscriptInterim?: (text: string) => void;
}) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalCallbackRef = useRef(options.onTranscriptFinal);
  const interimCallbackRef = useRef(options.onTranscriptInterim);

  finalCallbackRef.current = options.onTranscriptFinal;
  interimCallbackRef.current = options.onTranscriptInterim;

  const sttSupported = typeof window !== 'undefined' && getSpeechRecognitionCtor() !== null;
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!ttsSupported) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setAvailableVoices(list);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [ttsSupported]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // already stopped
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError('Speech recognition is not supported in this browser. Try Chrome or Edge.');
      return;
    }
    setVoiceError(null);
    stopListening();

    const recognition = new Ctor();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = true;

    let finalText = '';
    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          finalText += `${chunk} `;
        } else {
          interim += chunk;
        }
      }
      if (interim && interimCallbackRef.current) {
        interimCallbackRef.current(interim.trim());
      }
    };

    recognition.onerror = (ev) => {
      if (ev.error === 'not-allowed') {
        setVoiceError('Microphone access was blocked. Please allow microphone permission to speak.');
      } else if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
        setVoiceError('Voice input encountered an error. Please try again.');
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
      const cleaned = finalText.trim();
      if (cleaned) {
        finalCallbackRef.current(cleaned);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setVoiceError('Could not start microphone listening.');
      setIsListening(false);
    }
  }, [stopListening]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  const stopSpeaking = useCallback(() => {
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpeakingMessageId(null);
  }, [ttsSupported]);

  const speak = useCallback(
    (text: string, messageId?: string) => {
      if (!ttsSupported) {
        setVoiceError('Text-to-speech is not supported in this browser.');
        return;
      }
      setVoiceError(null);
      window.speechSynthesis.cancel();

      // Strip markdown code blocks and symbols so speech sounds natural
      const plainText = text
        .replace(/```[\s\S]*?```/g, ' Code snippet omitted. ')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/[*_#>~]/g, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/\s+/g, ' ')
        .trim();

      if (!plainText) return;

      const utterance = new SpeechSynthesisUtterance(plainText);
      utterance.rate = Math.max(0.6, Math.min(1.6, options.speechRate));
      utterance.pitch = Math.max(0.7, Math.min(1.4, options.speechPitch));

      if (options.preferredVoiceUri) {
        const match = availableVoices.find((v) => v.voiceURI === options.preferredVoiceUri);
        if (match) utterance.voice = match;
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
        setSpeakingMessageId(messageId || null);
      };
      utterance.onend = () => {
        setIsSpeaking(false);
        setSpeakingMessageId(null);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        setSpeakingMessageId(null);
      };

      window.speechSynthesis.speak(utterance);
    },
    [ttsSupported, options.speechRate, options.speechPitch, options.preferredVoiceUri, availableVoices]
  );

  useEffect(() => {
    return () => {
      stopListening();
      if (ttsSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [stopListening, ttsSupported]);

  return {
    isListening,
    isSpeaking,
    speakingMessageId,
    voiceError,
    setVoiceError,
    availableVoices,
    sttSupported,
    ttsSupported,
    toggleListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
