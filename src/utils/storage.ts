import { createTemplateProject } from '../core/templates';
import type { ActivityLogEntry, JudgingReport, ProjectConfig } from '../core/types';

const PROJECTS_KEY = 'b2d_projects_v1';
const ACTIVE_ID_KEY = 'b2d_active_project_id_v1';
const REPORTS_KEY = 'b2d_judging_reports_v1';
const ACTIVITY_KEY = 'b2d_activity_log_v1';

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadInitialProjects(): {
  projects: ProjectConfig[];
  activeProjectId: string;
} {
  const stored = safeReadJson<ProjectConfig[]>(PROJECTS_KEY, []);
  if (Array.isArray(stored) && stored.length > 0) {
    const savedActive =
      (typeof window !== 'undefined' && window.localStorage.getItem(ACTIVE_ID_KEY)) ||
      stored[0].id;
    const validActive = stored.some((p) => p.id === savedActive) ? savedActive : stored[0].id;
    return { projects: stored, activeProjectId: validActive };
  }

  const starter = createTemplateProject('attendance', {
    id: 'proj-attendance-starter',
  });
  return { projects: [starter], activeProjectId: starter.id };
}

export function saveProjects(projects: ProjectConfig[], activeProjectId: string): void {
  safeWriteJson(PROJECTS_KEY, projects);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ACTIVE_ID_KEY, activeProjectId);
    } catch {
      // Ignore
    }
  }
}

export function loadJudgingReports(): JudgingReport[] {
  return safeReadJson<JudgingReport[]>(REPORTS_KEY, []);
}

export function saveJudgingReports(reports: JudgingReport[]): void {
  safeWriteJson(REPORTS_KEY, reports.slice(0, 20));
}

export function loadActivityLog(): ActivityLogEntry[] {
  return safeReadJson<ActivityLogEntry[]>(ACTIVITY_KEY, []);
}

export function saveActivityLog(entries: ActivityLogEntry[]): void {
  safeWriteJson(ACTIVITY_KEY, entries.slice(0, 50));
}
