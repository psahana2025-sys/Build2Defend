import React from 'react';
import { Mic, MicOff, Volume2, VolumeX, Send, AlertCircle, Globe } from 'lucide-react';
import type { LanguageCode, VoiceStatus } from '../core/types';
import { LANGUAGE_OPTIONS } from '../utils/speech';

interface VoiceStudioBarProps {
  voiceStatus: VoiceStatus;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  speechSupported: boolean;
  ttsEnabled: boolean;
  onToggleTts: () => void;
  recognizedText: string;
  textInput: string;
  onTextInputChange: (val: string) => void;
  onStartListening: () => void;
  onStopListening: () => void;
  onSubmitCommand: (text: string) => void;
  voiceError: string | null;
  lastAssistantReply: string | null;
  heading: string;
  contextHint: string;
  placeholder: string;
  quickPrompts?: string[];
}

const STATUS_META: Record<VoiceStatus, { label: string; colorClass: string }> = {
  ready: {
    label: 'Ready',
    colorClass: 'text-slate-600',
  },
  listening: {
    label: 'Listening',
    colorClass: 'text-rose-600 font-semibold',
  },
  processing: {
    label: 'Processing',
    colorClass: 'text-indigo-600 font-semibold',
  },
  speaking: {
    label: 'Speaking',
    colorClass: 'text-emerald-700 font-semibold',
  },
};

export const VoiceStudioBar: React.FC<VoiceStudioBarProps> = ({
  voiceStatus,
  language,
  onLanguageChange,
  speechSupported,
  ttsEnabled,
  onToggleTts,
  recognizedText,
  textInput,
  onTextInputChange,
  onStartListening,
  onStopListening,
  onSubmitCommand,
  voiceError,
  lastAssistantReply,
  heading,
  contextHint,
  placeholder,
  quickPrompts = [],
}) => {
  const statusInfo = STATUS_META[voiceStatus];
  const isListening = voiceStatus === 'listening';

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    onSubmitCommand(textInput.trim());
  };

  return (
    <section
      aria-label="Voice Assistant"
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
    >
      {/* Top Row: Quiet status + Language + Voice Reply */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div
          data-testid="voice-status-badge"
          className={`text-xs font-medium ${statusInfo.colorClass}`}
        >
          Status: {statusInfo.label}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
            <Globe className="h-3.5 w-3.5 text-slate-500 shrink-0" aria-hidden="true" />
            <label htmlFor="voice-lang-select" className="sr-only">
              Language
            </label>
            <select
              id="voice-lang-select"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onToggleTts}
            aria-pressed={ttsEnabled}
            aria-label={ttsEnabled ? 'Turn off spoken replies' : 'Turn on spoken replies'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              ttsEnabled
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {ttsEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>{ttsEnabled ? 'Voice Reply On' : 'Voice Reply Off'}</span>
          </button>
        </div>
      </div>

      {/* Center: One Clear Prompt + One Large Microphone Button */}
      <div className="mt-5 flex flex-col items-center text-center">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">{heading}</h2>
        <p className="mt-1.5 max-w-xl text-sm text-slate-600">{contextHint}</p>

        <button
          type="button"
          onClick={isListening ? onStopListening : onStartListening}
          aria-pressed={isListening}
          className={`mt-5 inline-flex items-center justify-center gap-3 rounded-full px-7 py-4 text-base font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 ${
            isListening
              ? 'bg-rose-600 text-white hover:bg-rose-700'
              : 'bg-indigo-600 text-white hover:bg-indigo-700'
          }`}
        >
          {isListening ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
          <span>{isListening ? 'Stop Listening' : 'Start Listening'}</span>
        </button>
      </div>

      {/* Text Fallback Input */}
      <form onSubmit={handleFormSubmit} className="mx-auto mt-5 flex max-w-2xl flex-col gap-2 sm:flex-row">
        <label htmlFor="voice-fallback-input" className="sr-only">
          Type your request
        </label>
        <input
          id="voice-fallback-input"
          type="text"
          value={textInput}
          onChange={(e) => onTextInputChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <button
          type="submit"
          disabled={!textInput.trim() || voiceStatus === 'processing'}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>Run Command</span>
        </button>
      </form>

      {/* Optional Simple Suggestions */}
      {quickPrompts.length > 0 && (
        <div className="mx-auto mt-3 flex max-w-2xl flex-wrap items-center justify-center gap-2">
          <span className="text-xs text-slate-500">Try saying:</span>
          {quickPrompts.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                onTextInputChange(sample);
                onSubmitCommand(sample);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800"
            >
              “{sample}”
            </button>
          ))}
        </div>
      )}

      {/* Browser Speech Notice */}
      {!speechSupported && (
        <div
          role="status"
          className="mx-auto mt-4 flex max-w-2xl items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>
            Your browser does not support voice recording right now. You can type in the box above
            or click any example button instead.
          </span>
        </div>
      )}

      {/* Error / Unsupported Feedback */}
      {voiceError && (
        <div
          role="alert"
          className="mx-auto mt-4 flex max-w-2xl items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{voiceError}</span>
        </div>
      )}

      {/* Recognized Command + Reply */}
      {(recognizedText || lastAssistantReply) && (
        <div
          className={`mx-auto mt-4 grid max-w-2xl gap-3 ${
            recognizedText && lastAssistantReply ? 'sm:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {recognizedText && (
            <div
              data-testid="recognized-input-box"
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
            >
              <div className="text-xs font-medium text-slate-500">You said</div>
              <p className="mt-1 text-sm text-slate-900">{recognizedText}</p>
            </div>
          )}
          {lastAssistantReply && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3">
              <div className="text-xs font-medium text-indigo-700">Assistant</div>
              <p className="mt-1 text-sm text-slate-900">{lastAssistantReply}</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
