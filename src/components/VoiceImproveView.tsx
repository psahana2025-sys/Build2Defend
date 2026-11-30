import React from 'react';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import type { JudgingReport, ProjectConfig } from '../core/types';
import { AppPreviewPanel } from './AppPreviewPanel';

interface VoiceImproveViewProps {
  project: ProjectConfig;
  latestReport: JudgingReport | null;
  lastImprovementMessage: string | null;
  onApplyImprovementText: (instruction: string) => void;
  onUpdateProject: (updated: ProjectConfig, activityDetail?: string) => void;
}

const SIMPLE_IMPROVEMENTS = [
  'Add a search feature to the list.',
  'Add CSV export for records.',
  'Add column sorting to the table.',
  'Add a notes or remarks field.',
  'Enable required-field validation.',
];

export const VoiceImproveView: React.FC<VoiceImproveViewProps> = ({
  project,
  latestReport,
  lastImprovementMessage,
  onApplyImprovementText,
  onUpdateProject,
}) => {
  return (
    <div className="space-y-6">
      {/* Simple Improvement Suggestions */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <h3 className="font-display text-sm font-bold text-slate-900">
          Popular improvements you can add
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Speak what you want to add above, or tap any improvement below to update your app.
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {SIMPLE_IMPROVEMENTS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onApplyImprovementText(item)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800"
            >
              {item}
            </button>
          ))}
        </div>

        {latestReport && latestReport.recommendedImprovements.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <div className="text-xs font-semibold text-indigo-700">
              Suggested from your last JuryMirror practice ({latestReport.overallScore}/10)
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {latestReport.recommendedImprovements.map((rec, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onApplyImprovementText(rec)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
                >
                  <span>{rec}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}

        {lastImprovementMessage && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{lastImprovementMessage}</span>
          </div>
        )}
      </section>

      {/* Updated Working Preview */}
      <AppPreviewPanel project={project} onUpdateProject={onUpdateProject} />
    </div>
  );
};
