import React, { useEffect, useRef } from 'react';
import { Activity, Trash2 } from 'lucide-react';
import type { VoiceDiagnosticsState } from '../core/types';

interface VoiceDiagnosticsPanelProps {
  diagnostics: VoiceDiagnosticsState;
  onClearLog: () => void;
}

export const VoiceDiagnosticsPanel: React.FC<VoiceDiagnosticsPanelProps> = ({
  diagnostics,
  onClearLog,
}) => {
  const logContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = logContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [diagnostics.events.length]);

  const apiLabel =
    diagnostics.apiSupport === 'Unsupported'
      ? 'Unsupported'
      : `Supported (${diagnostics.apiSupport})`;

  return (
    <section
      aria-label="Voice Diagnostics"
      data-testid="voice-diagnostics-panel"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          <h3 className="font-display text-sm font-bold text-slate-900">
            Voice Diagnostics (Temporary)
          </h3>
        </div>
        <button
          type="button"
          onClick={onClearLog}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          <Trash2 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span>Clear Log</span>
        </button>
      </div>

      {/* Key Runtime State */}
      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
          <div className="text-[11px] font-medium text-slate-500">SpeechRecognition API</div>
          <div
            data-testid="diag-api-support"
            className={`mt-0.5 text-xs font-semibold ${
              diagnostics.apiSupport === 'Unsupported' ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {apiLabel}
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
          <div className="text-[11px] font-medium text-slate-500">Selected Language</div>
          <div data-testid="diag-language" className="mt-0.5 text-xs font-semibold text-slate-900">
            {diagnostics.selectedLanguage}
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
          <div className="text-[11px] font-medium text-slate-500">Recognition Service</div>
          <div
            data-testid="diag-service-active"
            className={`mt-0.5 text-xs font-semibold ${
              diagnostics.serviceActive ? 'text-emerald-700' : 'text-slate-700'
            }`}
          >
            {diagnostics.serviceActive ? 'Active' : 'Inactive'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
          <div className="text-[11px] font-medium text-slate-500">Last Error Code</div>
          <div
            data-testid="diag-error-code"
            className={`mt-0.5 truncate text-xs font-semibold ${
              diagnostics.lastErrorCode ? 'text-rose-700' : 'text-slate-700'
            }`}
          >
            {diagnostics.lastErrorCode ?? 'None'}
          </div>
        </div>
      </div>

      {/* Real-Time Event Log */}
      <div
        ref={logContainerRef}
        data-testid="diag-event-log"
        className="mt-3 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-slate-950 p-3 font-mono text-xs text-slate-200"
      >
        {diagnostics.events.length === 0 ? (
          <div className="text-slate-400">
            No diagnostic events recorded yet. Click Start Listening to trace events.
          </div>
        ) : (
          <ul className="space-y-1">
            {diagnostics.events.map((entry) => {
              const colorClass =
                entry.kind === 'error'
                  ? 'text-rose-300'
                  : entry.kind === 'result'
                  ? 'text-emerald-300'
                  : entry.kind === 'event'
                  ? 'text-indigo-300'
                  : 'text-slate-300';
              return (
                <li key={entry.id} className="leading-relaxed break-words">
                  <span className="text-slate-400">[{entry.time}]</span>{' '}
                  <span className={`font-semibold ${colorClass}`}>{entry.event}:</span>{' '}
                  <span>{entry.detail}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
};
