import React, { useEffect, useState } from 'react';
import { Pencil, Save, RotateCcw, Check } from 'lucide-react';
import type { AppTemplateId, ProjectConfig, VoiceDiagnosticsState } from '../core/types';
import { AppPreviewPanel } from './AppPreviewPanel';
import { VoiceDiagnosticsPanel } from './VoiceDiagnosticsPanel';

interface VoiceBuildViewProps {
  project: ProjectConfig;
  onSelectTemplate: (template: AppTemplateId) => void;
  onUpdateProject: (updated: ProjectConfig, activityDetail?: string) => void;
  onSaveProject: () => void;
  onStartAgain: () => void;
  saveConfirmation: string | null;
  diagnostics: VoiceDiagnosticsState;
  onClearDiagnostics: () => void;
}

const SIMPLE_CHOICES: { id: AppTemplateId; label: string; desc: string }[] = [
  { id: 'attendance', label: 'Attendance App', desc: 'Track student attendance' },
  { id: 'expense', label: 'Expense Tracker', desc: 'Track spending and budget' },
  { id: 'tasks', label: 'Student Task Manager', desc: 'Track homework and tasks' },
];

export const VoiceBuildView: React.FC<VoiceBuildViewProps> = ({
  project,
  onSelectTemplate,
  onUpdateProject,
  onSaveProject,
  onStartAgain,
  saveConfirmation,
  diagnostics,
  onClearDiagnostics,
}) => {
  const [showEditPanel, setShowEditPanel] = useState(false);
  const [nameDraft, setNameDraft] = useState(project.name);
  const [thresholdDraft, setThresholdDraft] = useState(String(project.targetThreshold));

  useEffect(() => {
    setNameDraft(project.name);
    setThresholdDraft(String(project.targetThreshold));
    setShowEditPanel(false);
  }, [project.id]);

  const handleApplyQuickEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = nameDraft.trim() || project.name;
    const parsedNum = Number(thresholdDraft);
    const nextThreshold =
      !Number.isNaN(parsedNum) && parsedNum > 0 ? parsedNum : project.targetThreshold;
    onUpdateProject(
      {
        ...project,
        name: cleanedName,
        targetThreshold: nextThreshold,
        updatedAt: new Date().toISOString(),
      },
      `Updated ${cleanedName}`
    );
    setShowEditPanel(false);
  };

  return (
    <div className="space-y-6">
      {/* Three Simple Example Choices */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900">
              Or pick an app to start right away
            </h3>
            <p className="text-xs text-slate-500">
              Click any choice below to load a working app immediately.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {SIMPLE_CHOICES.map((choice) => {
              const active = project.template === choice.id;
              return (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => onSelectTemplate(choice.id)}
                  className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                    active
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-indigo-300 hover:bg-white'
                  }`}
                >
                  <div className="text-sm font-semibold">{choice.label}</div>
                  <div className="text-xs text-slate-500">{choice.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Essential Actions Bar: Edit, Save, Start Again */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm font-medium text-slate-700">
          Showing: <span className="font-bold text-slate-900">{project.name}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {saveConfirmation && (
            <span
              role="status"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              {saveConfirmation}
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              setNameDraft(project.name);
              setThresholdDraft(String(project.targetThreshold));
              setShowEditPanel((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 whitespace-nowrap shrink-0 hover:bg-slate-50"
          >
            <Pencil className="h-4 w-4 text-slate-600" aria-hidden="true" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={onSaveProject}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-indigo-700"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>Save</span>
          </button>

          <button
            type="button"
            onClick={onStartAgain}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span>Start Again</span>
          </button>
        </div>
      </div>

      {/* Simple Inline Project Settings Editor (when Edit is clicked) */}
      {showEditPanel && (
        <form
          onSubmit={handleApplyQuickEdit}
          className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm"
        >
          <h4 className="font-display text-sm font-bold text-slate-900">Edit App Details</h4>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="edit-app-name" className="block text-xs font-medium text-slate-600">
                App Name
              </label>
              <input
                id="edit-app-name"
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="edit-app-threshold"
                className="block text-xs font-medium text-slate-600"
              >
                {project.template === 'expense'
                  ? 'Monthly Budget (₹)'
                  : project.template === 'attendance'
                  ? 'Minimum Attendance %'
                  : 'Goal Completion %'}
              </label>
              <input
                id="edit-app-threshold"
                type="number"
                min={1}
                value={thresholdDraft}
                onChange={(e) => setThresholdDraft(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Update App
              </button>
              <button
                type="button"
                onClick={() => setShowEditPanel(false)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Temporary Voice Diagnostics (removable after debugging) */}
      <VoiceDiagnosticsPanel diagnostics={diagnostics} onClearLog={onClearDiagnostics} />

      {/* Simple Working Preview */}
      <AppPreviewPanel project={project} onUpdateProject={onUpdateProject} />
    </div>
  );
};
