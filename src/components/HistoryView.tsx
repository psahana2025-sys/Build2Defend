import React from 'react';
import { FolderOpen, Trash2, Copy, Scale, Clock } from 'lucide-react';
import type { ActivityLogEntry, JudgingReport, ProjectConfig } from '../core/types';

interface HistoryViewProps {
  projects: ProjectConfig[];
  activeProjectId: string;
  reports: JudgingReport[];
  activityLog: ActivityLogEntry[];
  onSelectProject: (id: string) => void;
  onDuplicateProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
}

const TEMPLATE_LABELS: Record<ProjectConfig['template'], string> = {
  attendance: 'Attendance App',
  expense: 'Expense Tracker',
  tasks: 'Student Task Manager',
};

export const HistoryView: React.FC<HistoryViewProps> = ({
  projects,
  activeProjectId,
  reports,
  activityLog,
  onSelectProject,
  onDuplicateProject,
  onDeleteProject,
}) => {
  return (
    <div className="space-y-6">
      {/* Saved Projects */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Your Saved Projects ({projects.length})
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          All your projects stay saved on this browser so you can open them anytime.
        </p>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((proj) => {
            const isActive = proj.id === activeProjectId;
            return (
              <div
                key={proj.id}
                className={`flex flex-col justify-between rounded-xl border p-4 ${
                  isActive
                    ? 'border-indigo-400 bg-indigo-50/40'
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>{TEMPLATE_LABELS[proj.template]}</span>
                    <span className="font-mono tabular-nums">{proj.records.length} items</span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-slate-900">
                    {proj.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">{proj.description}</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200/80 pt-3">
                  <button
                    type="button"
                    onClick={() => onSelectProject(proj.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isActive ? 'Open Now' : 'Open'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDuplicateProject(proj.id)}
                    aria-label={`Copy ${proj.name}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy</span>
                  </button>

                  {projects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteProject(proj.id)}
                      aria-label={`Delete ${proj.name}`}
                      className="ml-auto inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-500 hover:border-rose-300 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Past Practice Scores + Recent Actions */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-slate-900">Practice Scores</h3>
          </div>
          {reports.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">
              Finish a JuryMirror practice session to see your scores here.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {reports.map((rep) => (
                <li
                  key={rep.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">{rep.projectName}</span>
                    <span className="font-mono text-sm font-bold text-indigo-600 tabular-nums">
                      {rep.overallScore}/10
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                    Technical {rep.technicalScore} · Innovation {rep.innovationScore} · Critical{' '}
                    {rep.criticalThinkingScore}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <h3 className="font-display text-base font-bold text-slate-900">Recent Changes</h3>
          </div>
          {activityLog.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">No changes recorded yet.</p>
          ) : (
            <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
              {activityLog.slice(0, 15).map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-indigo-700">{item.action}</span>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {new Date(item.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="mt-0.5 text-slate-600">{item.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
