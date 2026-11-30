import React from 'react';
import { Hammer, Wrench, Scale, Sparkles, ArrowRight, FolderOpen } from 'lucide-react';
import type { NavSection, ProjectConfig } from '../core/types';

interface DashboardViewProps {
  activeProject: ProjectConfig;
  recentProjects: ProjectConfig[];
  onNavigate: (section: NavSection) => void;
  onOpenProject: (id: string) => void;
}

const TEMPLATE_LABELS: Record<ProjectConfig['template'], string> = {
  attendance: 'Attendance App',
  expense: 'Expense Tracker',
  tasks: 'Student Task Manager',
};

const FEATURE_CARDS: {
  id: NavSection;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'voicebuild',
    title: 'VoiceBuild',
    subtitle: 'Build a student app just by speaking.',
    icon: Hammer,
  },
  {
    id: 'voicefix',
    title: 'VoiceFix',
    subtitle: 'Tell me what is broken and fix it.',
    icon: Wrench,
  },
  {
    id: 'jurymirror',
    title: 'JuryMirror',
    subtitle: 'Practise answering hackathon judges.',
    icon: Scale,
  },
  {
    id: 'voiceimprove',
    title: 'VoiceImprove',
    subtitle: 'Add helpful features using your voice.',
    icon: Sparkles,
  },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  activeProject,
  recentProjects,
  onNavigate,
  onOpenProject,
}) => {
  const needsFix =
    activeProject.features.brokenAddButtonBug || !activeProject.features.allowAddAction;

  return (
    <div className="space-y-6">
      {/* Welcome Banner + Current Project Status */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Welcome to Build2Defend
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Create working student projects using your voice, fix problems in plain English, and
            practise your hackathon presentation step by step.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('voicebuild')}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 hover:bg-indigo-700"
            >
              <Hammer className="h-4 w-4" aria-hidden="true" />
              <span>Build an App</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('jurymirror')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 whitespace-nowrap shrink-0 hover:bg-slate-50"
            >
              <Scale className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              <span>Practise Presentation</span>
            </button>
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div>
            <div className="text-xs font-medium text-slate-500">Current Project</div>
            <h3 className="mt-1 font-display text-lg font-bold text-slate-900">
              {activeProject.name}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span>{TEMPLATE_LABELS[activeProject.template]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{activeProject.records.length} items</span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-semibold ${
                  needsFix ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {needsFix ? 'Needs a fix' : 'Ready to use'}
              </span>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('voicebuild')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 whitespace-nowrap shrink-0 hover:bg-indigo-100"
            >
              <span>Open Preview</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            {needsFix && (
              <button
                type="button"
                onClick={() => onNavigate('voicefix')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 whitespace-nowrap shrink-0 hover:bg-amber-100"
              >
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Fix Now</span>
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Four Simple Feature Cards */}
      <section aria-label="Main tools">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onNavigate(card.id)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-colors hover:border-indigo-300 hover:bg-indigo-50/30"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3.5 font-display text-base font-bold text-slate-900">
                    {card.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">{card.subtitle}</p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                  <span>Open</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Projects */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-slate-900">Recent Projects</h3>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View All
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {recentProjects.slice(0, 3).map((proj) => {
            const isCurrent = proj.id === activeProject.id;
            return (
              <button
                key={proj.id}
                type="button"
                onClick={() => onOpenProject(proj.id)}
                className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-colors ${
                  isCurrent
                    ? 'border-indigo-300 bg-indigo-50/50'
                    : 'border-slate-200 bg-slate-50/60 hover:border-indigo-200 hover:bg-white'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900">{proj.name}</div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {TEMPLATE_LABELS[proj.template]} · {proj.records.length} items
                  </div>
                </div>
                <FolderOpen className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
