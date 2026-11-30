import React from 'react';
import { Wrench, CheckCircle2, AlertTriangle, Bug } from 'lucide-react';
import type { DiagnosticReport, ProjectConfig } from '../core/types';
import { AppPreviewPanel } from './AppPreviewPanel';

interface VoiceFixViewProps {
  project: ProjectConfig;
  diagnostic: DiagnosticReport | null;
  lastFixResult: { verified: boolean; message: string } | null;
  onDiagnoseText: (issueText: string) => void;
  onApplyDiagnosticFix: () => void;
  onSimulateBug: () => void;
  onUpdateProject: (updated: ProjectConfig, activityDetail?: string) => void;
}

const EXAMPLE_ISSUES = [
  'The add student button is not working.',
  'Make sure empty fields are checked before saving.',
  'Add a notes box to the form.',
];

export const VoiceFixView: React.FC<VoiceFixViewProps> = ({
  project,
  diagnostic,
  lastFixResult,
  onDiagnoseText,
  onApplyDiagnosticFix,
  onSimulateBug,
  onUpdateProject,
}) => {
  return (
    <div className="space-y-6">
      {/* Quick Issue Examples */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900">
              Common problems you can test
            </h3>
            <p className="text-xs text-slate-500">
              Tap an example below or speak your problem above.
            </p>
          </div>
          <button
            type="button"
            onClick={onSimulateBug}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 whitespace-nowrap shrink-0 hover:bg-amber-100"
          >
            <Bug className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Simulate Broken Add Button</span>
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLE_ISSUES.map((issue) => (
            <button
              key={issue}
              type="button"
              onClick={() => onDiagnoseText(issue)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800"
            >
              {issue}
            </button>
          ))}
        </div>

        {/* Three Simple Sections: Problem found, Suggested fix, Apply Fix */}
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-xs font-semibold text-slate-500">1. Problem found</div>
            <p className="mt-1.5 text-sm text-slate-900">
              {diagnostic
                ? diagnostic.detectedCause
                : 'No problem checked yet. Speak or pick an example above.'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="text-xs font-semibold text-slate-500">2. Suggested fix</div>
            <p className="mt-1.5 text-sm text-slate-900">
              {diagnostic
                ? diagnostic.proposedFix
                : 'Once we understand the problem, the suggested fix will appear here.'}
            </p>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <div className="text-xs font-semibold text-slate-500">3. Apply Fix</div>
              <p className="mt-1.5 text-xs text-slate-600">
                {diagnostic?.canApply
                  ? 'Click below to update your working app right away.'
                  : 'Check a problem first to turn on this button.'}
              </p>
            </div>
            <button
              type="button"
              disabled={!diagnostic?.canApply}
              onClick={onApplyDiagnosticFix}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Wrench className="h-4 w-4" aria-hidden="true" />
              <span>Apply Fix</span>
            </button>
          </div>
        </div>

        {/* Result after applying fix */}
        {lastFixResult && (
          <div
            role="status"
            className={`mt-4 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
              lastFixResult.verified
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-amber-200 bg-amber-50 text-amber-900'
            }`}
          >
            {lastFixResult.verified ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
            )}
            <div>
              <span className="font-semibold">
                {lastFixResult.verified ? 'Fix worked: ' : 'Could not fix: '}
              </span>
              <span>{lastFixResult.message}</span>
            </div>
          </div>
        )}
      </section>

      {/* Live Preview to verify the fix immediately */}
      <AppPreviewPanel project={project} onUpdateProject={onUpdateProject} />
    </div>
  );
};
