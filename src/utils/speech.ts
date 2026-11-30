import type { LanguageCode } from '../core/types';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  samplePrompt: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: 'en-IN',
    label: 'English',
    nativeLabel: 'English (India)',
    samplePrompt:
      'Build a student attendance management application with a dashboard, student list, attendance marking and attendance percentage.',
  },
  {
    code: 'te-IN',
    label: 'Telugu',
    nativeLabel: 'తెలుగు (Telugu)',
    samplePrompt:
      'Build a student attendance management application with a dashboard and student list.',
  },
  {
    code: 'hi-IN',
    label: 'Hindi',
    nativeLabel: 'हिन्दी (Hindi)',
    samplePrompt:
      'Build a personal expense tracker with category filter and budget summary.',
  },
];

export interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence?: number;
}

export interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length?: number;
  [altIndex: number]: BrowserSpeechRecognitionAlternative;
  item?: (index: number) => BrowserSpeechRecognitionAlternative;
}

export interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
    item?: (index: number) => BrowserSpeechRecognitionResult;
  };
}

export interface BrowserSpeechRecognitionErrorEvent {
  error: string;
  message?: string;
}

export interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onaudiostart: (() => void) | null;
  onsoundstart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onnomatch: (() => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onspeechend: (() => void) | null;
  onsoundend: (() => void) | null;
  onaudioend: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

export type SpeechRecognitionSupportDetail =
  | 'SpeechRecognition'
  | 'webkitSpeechRecognition'
  | 'Unsupported';

export function getSpeechRecognitionSupportDetail(): SpeechRecognitionSupportDetail {
  if (typeof window === 'undefined') return 'Unsupported';
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  if (typeof w.SpeechRecognition === 'function') return 'SpeechRecognition';
  if (typeof w.webkitSpeechRecognition === 'function') return 'webkitSpeechRecognition';
  return 'Unsupported';
}

export function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function translateSpeechError(code: string, detail?: string): string {
  const extra = detail && detail.trim() ? ` (${detail.trim()})` : '';
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return `Microphone permission was denied [code: ${code}]${extra}. Allow microphone access in your browser settings or type your request above.`;
    case 'audio-capture':
      return `No microphone was found on this device [code: ${code}]${extra}. Connect a microphone or type your request above.`;
    case 'no-speech':
      return `No speech was detected [code: ${code}]${extra}. Click Start Listening and speak clearly, or type your request above.`;
    case 'network':
      return `Speech recognition could not reach the speech service [code: ${code}]${extra}. Check your connection or type your request above.`;
    case 'language-not-supported':
      return `The selected language is not supported for voice input in this browser [code: ${code}]${extra}. Try English (India) or type your request above.`;
    case 'aborted':
      return `Voice listening stopped [code: ${code}]${extra}.`;
    default:
      return `Speech recognition error [code: ${code}]${extra}. Please try again or type your request above.`;
  }
}

export interface ExtractedTranscript {
  transcript: string;
  finalTranscript: string;
  interimTranscript: string;
  hasFinal: boolean;
  resultCount: number;
}

export function extractTranscriptFromResults(
  results: BrowserSpeechRecognitionEvent['results'] | undefined | null
): ExtractedTranscript {
  if (!results || typeof results.length !== 'number' || results.length <= 0) {
    return {
      transcript: '',
      finalTranscript: '',
      interimTranscript: '',
      hasFinal: false,
      resultCount: 0,
    };
  }

  const allParts: string[] = [];
  const finalParts: string[] = [];
  const interimParts: string[] = [];
  let nonEmptyCount = 0;
  let finalCount = 0;

  for (let i = 0; i < results.length; i++) {
    const result = results[i] ?? results.item?.(i);
    if (!result) continue;
    const alt = result[0] ?? result.item?.(0);
    const text = typeof alt?.transcript === 'string' ? alt.transcript.trim() : '';
    if (!text) continue;
    nonEmptyCount += 1;
    allParts.push(text);
    if (result.isFinal) {
      finalCount += 1;
      finalParts.push(text);
    } else {
      interimParts.push(text);
    }
  }

  return {
    transcript: allParts.join(' ').replace(/\s+/g, ' ').trim(),
    finalTranscript: finalParts.join(' ').replace(/\s+/g, ' ').trim(),
    interimTranscript: interimParts.join(' ').replace(/\s+/g, ' ').trim(),
    hasFinal: nonEmptyCount > 0 && finalCount === nonEmptyCount,
    resultCount: results.length,
  };
}

export function createSpeechRecognizer(options: {
  lang: LanguageCode;
  onStart?: () => void;
  onTranscript: (transcript: string, isFinal: boolean) => void;
  onError: (code: string, friendlyMessage: string) => void;
  onEnd: () => void;
  onDiagnostic?: (
    event: string,
    detail: string,
    kind?: 'info' | 'event' | 'result' | 'error'
  ) => void;
}): BrowserSpeechRecognition | null {
  const Ctor = getSpeechRecognitionConstructor();
  if (!Ctor) return null;

  const recognition = new Ctor();
  recognition.lang = options.lang || 'en-IN';
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  options.onDiagnostic?.(
    'Instance created',
    `lang=${recognition.lang}, interimResults=${String(recognition.interimResults)}, continuous=${String(recognition.continuous)}`,
    'info'
  );

  recognition.onstart = () => {
    options.onDiagnostic?.('Recognition start', 'onstart event received', 'event');
    options.onStart?.();
  };

  recognition.onaudiostart = () => {
    options.onDiagnostic?.('Audio start', 'onaudiostart event received', 'event');
  };

  recognition.onsoundstart = () => {
    options.onDiagnostic?.('Sound start', 'onsoundstart event received', 'event');
  };

  recognition.onspeechstart = () => {
    options.onDiagnostic?.('Speech start', 'onspeechstart event received', 'event');
  };

  recognition.onresult = (event) => {
    const extracted = extractTranscriptFromResults(event?.results);
    options.onDiagnostic?.(
      'Result event',
      `results=${extracted.resultCount}, isFinal=${String(extracted.hasFinal)}, text="${extracted.transcript}"`,
      'result'
    );
    if (extracted.hasFinal && (extracted.finalTranscript || extracted.transcript)) {
      options.onDiagnostic?.(
        'Final transcript',
        `"${extracted.finalTranscript || extracted.transcript}"`,
        'result'
      );
    }
    options.onTranscript(extracted.transcript, extracted.hasFinal);
  };

  recognition.onnomatch = () => {
    options.onDiagnostic?.('Error event', 'code=no-match (onnomatch event received)', 'error');
    options.onError(
      'no-match',
      'Could not recognize clear speech [code: no-match]. Click Start Listening and try again, or type your request above.'
    );
  };

  recognition.onerror = (event) => {
    const code = event?.error || 'unknown';
    const msg = event?.message ? ` (${event.message})` : '';
    options.onDiagnostic?.('Error event', `code=${code}${msg}`, 'error');
    options.onError(code, translateSpeechError(code, event?.message));
  };

  recognition.onspeechend = () => {
    options.onDiagnostic?.('Speech end', 'onspeechend event received', 'event');
  };

  recognition.onsoundend = () => {
    options.onDiagnostic?.('Sound end', 'onsoundend event received', 'event');
  };

  recognition.onaudioend = () => {
    options.onDiagnostic?.('Audio end', 'onaudioend event received', 'event');
  };

  recognition.onend = () => {
    options.onDiagnostic?.('Recognition end', 'onend event received', 'event');
    options.onEnd();
  };

  return recognition;
}

export function speakUtterance(
  text: string,
  lang: LanguageCode,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
  }
): boolean {
  if (!isSpeechSynthesisSupported() || !text.trim()) {
    callbacks?.onEnd?.();
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang || 'en-IN';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    let settled = false;
    let pollTimer: number | undefined;
    let maxTimer: number | undefined;

    const finish = () => {
      if (settled) return;
      settled = true;
      if (pollTimer !== undefined) window.clearTimeout(pollTimer);
      if (maxTimer !== undefined) window.clearTimeout(maxTimer);
      callbacks?.onEnd?.();
    };

    utterance.onstart = () => {
      if (!settled) callbacks?.onStart?.();
    };
    utterance.onend = finish;
    utterance.onerror = finish;

    window.speechSynthesis.speak(utterance);

    // Guard against browsers (like headless/silent Chrome) where speechSynthesis never fires onend
    pollTimer = window.setTimeout(() => {
      if (!window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
        finish();
      }
    }, 350);

    maxTimer = window.setTimeout(
      finish,
      Math.min(10000, Math.max(2500, text.length * 80))
    );

    return true;
  } catch {
    callbacks?.onEnd?.();
    return false;
  }
}

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser cleanup error
    }
  }
}
