import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  Check,
  X,
  ArrowUpDown,
  AlertTriangle,
} from 'lucide-react';
import {
  computeAttendanceMetrics,
  computeExpenseMetrics,
  computeTaskMetrics,
} from '../core/engine';
import type {
  AttendanceRecord,
  ExpenseRecord,
  ProjectConfig,
  TaskRecord,
} from '../core/types';

interface AppPreviewPanelProps {
  project: ProjectConfig;
  onUpdateProject: (updated: ProjectConfig, activityDetail?: string) => void;
}

const TEMPLATE_FRIENDLY_NAME: Record<ProjectConfig['template'], string> = {
  attendance: 'Attendance App',
  expense: 'Expense Tracker',
  tasks: 'Student Task Manager',
};

export const AppPreviewPanel: React.FC<AppPreviewPanelProps> = ({
  project,
  onUpdateProject,
}) => {
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterValue, setFilterValue] = useState('All');
  const [sortAsc, setSortAsc] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Record<string, string | number>>({});
  const [budgetDraft, setBudgetDraft] = useState<string>(String(project.targetThreshold));

  useEffect(() => {
    setFormValues({});
    setFormError(null);
    setSearchQuery('');
    setFilterValue('All');
    setSortAsc(false);
    setEditingId(null);
    setEditDraft({});
    setBudgetDraft(String(project.targetThreshold));
  }, [project.id]);

  useEffect(() => {
    setBudgetDraft(String(project.targetThreshold));
  }, [project.targetThreshold]);

  const enabledFields = useMemo(
    () => project.fields.filter((f) => f.enabled),
    [project.fields]
  );

  const attendanceRecords =
    project.template === 'attendance' ? (project.records as AttendanceRecord[]) : [];
  const expenseRecords =
    project.template === 'expense' ? (project.records as ExpenseRecord[]) : [];
  const taskRecords =
    project.template === 'tasks' ? (project.records as TaskRecord[]) : [];

  const attMetrics = useMemo(
    () => computeAttendanceMetrics(attendanceRecords, project.targetThreshold),
    [attendanceRecords, project.targetThreshold]
  );
  const expMetrics = useMemo(
    () => computeExpenseMetrics(expenseRecords, project.targetThreshold),
    [expenseRecords, project.targetThreshold]
  );
  const taskMetrics = useMemo(() => computeTaskMetrics(taskRecords), [taskRecords]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!project.features.allowAddAction || project.features.brokenAddButtonBug) {
      setFormError(
        `The "${project.primaryActionLabel}" button is currently turned off. Open VoiceFix to fix it.`
      );
      return;
    }

    if (project.features.requireValidation) {
      for (const field of enabledFields) {
        const rawValue =
          field.type === 'select'
            ? formValues[field.key] ?? field.options?.[0] ?? ''
            : formValues[field.key] ?? '';
        const raw = rawValue.trim();
        if (field.required && !raw) {
          setFormError(`Please enter ${field.label}.`);
          return;
        }
        if (field.type === 'number' && raw) {
          const num = Number(raw);
          if (Number.isNaN(num) || num <= 0) {
            setFormError(`${field.label} must be more than 0.`);
            return;
          }
        }
      }
    }

    const now = new Date().toISOString();
    let newRecord: AttendanceRecord | ExpenseRecord | TaskRecord;

    const getFieldValue = (key: string, fallback: string) => {
      const field = enabledFields.find((f) => f.key === key);
      if (formValues[key] !== undefined && formValues[key] !== '') {
        return formValues[key];
      }
      if (field?.type === 'select' && field.options?.[0]) {
        return field.options[0];
      }
      return fallback;
    };

    if (project.template === 'attendance') {
      newRecord = {
        id: `stu-${Date.now()}`,
        name: (formValues.name || 'Unnamed Student').trim(),
        rollNo: (formValues.rollNo || '22CS000').trim(),
        department: getFieldValue('department', 'CSE'),
        attendedClasses: 1,
        totalClasses: 1,
        statusToday: 'Present',
        notes: formValues.notes?.trim() || undefined,
      };
    } else if (project.template === 'expense') {
      newRecord = {
        id: `exp-${Date.now()}`,
        title: (formValues.title || 'Untitled Expense').trim(),
        amount: Math.max(0, Number(formValues.amount || 0)),
        category: getFieldValue('category', 'Food') as ExpenseRecord['category'],
        date: formValues.date || new Date().toISOString().slice(0, 10),
        paymentMode: getFieldValue('paymentMode', 'UPI'),
        notes: formValues.notes?.trim() || undefined,
      };
    } else {
      newRecord = {
        id: `tsk-${Date.now()}`,
        title: (formValues.title || 'Untitled Task').trim(),
        subject: (formValues.subject || 'General').trim(),
        priority: getFieldValue('priority', 'High') as TaskRecord['priority'],
        dueDate: formValues.dueDate || new Date().toISOString().slice(0, 10),
        completed: false,
        notes: formValues.notes?.trim() || undefined,
      };
    }

    onUpdateProject(
      {
        ...project,
        updatedAt: now,
        records: [newRecord, ...project.records],
      },
      `Added item in ${project.name}`
    );
    setFormValues({});
  };

  const handleDeleteRecord = (id: string) => {
    onUpdateProject(
      {
        ...project,
        updatedAt: new Date().toISOString(),
        records: project.records.filter((r) => r.id !== id),
      },
      `Deleted item from ${project.name}`
    );
  };

  const handleMarkAttendance = (id: string, status: 'Present' | 'Absent') => {
    if (project.template !== 'attendance') return;
    const nextRecords = attendanceRecords.map((stu) => {
      if (stu.id !== id) return stu;
      const attendedDelta = status === 'Present' ? 1 : 0;
      return {
        ...stu,
        statusToday: status,
        attendedClasses: stu.attendedClasses + attendedDelta,
        totalClasses: stu.totalClasses + 1,
      };
    });
    onUpdateProject(
      {
        ...project,
        updatedAt: new Date().toISOString(),
        records: nextRecords,
      },
      `Marked ${status} in ${project.name}`
    );
  };

  const handleToggleTask = (id: string) => {
    if (project.template !== 'tasks') return;
    const nextRecords = taskRecords.map((t) =>
      t.id === id ? { ...t, completed: !t.completed } : t
    );
    onUpdateProject(
      {
        ...project,
        updatedAt: new Date().toISOString(),
        records: nextRecords,
      },
      `Updated task in ${project.name}`
    );
  };

  const startEditing = (record: AttendanceRecord | ExpenseRecord | TaskRecord) => {
    setEditingId(record.id);
    if (project.template === 'attendance') {
      const r = record as AttendanceRecord;
      setEditDraft({ name: r.name, rollNo: r.rollNo, department: r.department });
    } else if (project.template === 'expense') {
      const r = record as ExpenseRecord;
      setEditDraft({ title: r.title, amount: r.amount, category: r.category });
    } else {
      const r = record as TaskRecord;
      setEditDraft({ title: r.title, subject: r.subject, priority: r.priority });
    }
  };

  const saveEdit = (id: string) => {
    const nextRecords = project.records.map((rec) => {
      if (rec.id !== id) return rec;
      if (project.template === 'attendance') {
        const r = rec as AttendanceRecord;
        return {
          ...r,
          name: String(editDraft.name ?? r.name).trim() || r.name,
          rollNo: String(editDraft.rollNo ?? r.rollNo).trim() || r.rollNo,
          department: String(editDraft.department ?? r.department),
        };
      }
      if (project.template === 'expense') {
        const r = rec as ExpenseRecord;
        return {
          ...r,
          title: String(editDraft.title ?? r.title).trim() || r.title,
          amount: Math.max(0, Number(editDraft.amount ?? r.amount)),
          category: (editDraft.category as ExpenseRecord['category']) || r.category,
        };
      }
      const r = rec as TaskRecord;
      return {
        ...r,
        title: String(editDraft.title ?? r.title).trim() || r.title,
        subject: String(editDraft.subject ?? r.subject).trim() || r.subject,
        priority: (editDraft.priority as TaskRecord['priority']) || r.priority,
      };
    });

    onUpdateProject(
      {
        ...project,
        updatedAt: new Date().toISOString(),
        records: nextRecords,
      },
      `Edited item in ${project.name}`
    );
    setEditingId(null);
  };

  const handleExportCsv = () => {
    if (project.records.length === 0) return;
    const keys = Object.keys(project.records[0]);
    const csvRows = [
      keys.join(','),
      ...project.records.map((row) =>
        keys
          .map((k) => {
            const val = (row as unknown as Record<string, unknown>)[k] ?? '';
            return `"${String(val).replace(/"/g, '""')}"`;
          })
          .join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = [...project.records];

    if (project.features.enableSearch && q) {
      list = list.filter((rec) => JSON.stringify(rec).toLowerCase().includes(q));
    }

    if (project.features.enableFilter && filterValue !== 'All') {
      if (project.template === 'attendance') {
        list = list.filter(
          (r) =>
            (r as AttendanceRecord).department === filterValue ||
            (r as AttendanceRecord).statusToday === filterValue
        );
      } else if (project.template === 'expense') {
        list = list.filter((r) => (r as ExpenseRecord).category === filterValue);
      } else {
        list = list.filter(
          (r) =>
            (r as TaskRecord).priority === filterValue ||
            (filterValue === 'Completed' && (r as TaskRecord).completed) ||
            (filterValue === 'Pending' && !(r as TaskRecord).completed)
        );
      }
    }

    if (project.features.enableSort) {
      list.sort((a, b) => {
        if (project.template === 'attendance') {
          const ra = a as AttendanceRecord;
          const rb = b as AttendanceRecord;
          const pa = ra.totalClasses > 0 ? ra.attendedClasses / ra.totalClasses : 0;
          const pb = rb.totalClasses > 0 ? rb.attendedClasses / rb.totalClasses : 0;
          return sortAsc ? pa - pb : pb - pa;
        }
        if (project.template === 'expense') {
          const ea = a as ExpenseRecord;
          const eb = b as ExpenseRecord;
          return sortAsc ? ea.amount - eb.amount : eb.amount - ea.amount;
        }
        const ta = a as TaskRecord;
        const tb = b as TaskRecord;
        return sortAsc
          ? ta.title.localeCompare(tb.title)
          : tb.title.localeCompare(ta.title);
      });
    }

    return list;
  }, [project, searchQuery, filterValue, sortAsc]);

  const filterOptions = useMemo(() => {
    if (project.template === 'attendance') return ['All', 'CSE', 'ECE', 'IT', 'Present', 'Absent'];
    if (project.template === 'expense') return ['All', 'Food', 'Travel', 'Books', 'Hostel', 'Other'];
    return ['All', 'High', 'Medium', 'Low', 'Pending', 'Completed'];
  }, [project.template]);

  return (
    <div
      data-testid="live-app-preview"
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
    >
      {/* Preview Header */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Working Preview</span>
            <span aria-hidden="true">·</span>
            <span>{TEMPLATE_FRIENDLY_NAME[project.template]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{project.records.length} items</span>
          </div>
          <h3 className="mt-1 font-display text-xl font-bold text-slate-900">{project.name}</h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {project.features.enableSort && (
            <button
              type="button"
              onClick={() => setSortAsc((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
            >
              <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sort {sortAsc ? 'Ascending' : 'Descending'}</span>
            </button>
          )}
          {project.features.enableCsvExport && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          )}
        </div>
      </div>

      {/* Warning if broken add button bug is active */}
      {(project.features.brokenAddButtonBug || !project.features.allowAddAction) && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>
            The “{project.primaryActionLabel}” button is currently not working. Use VoiceFix to
            repair it.
          </span>
        </div>
      )}

      {/* Simple Summary Strip */}
      {project.features.showSummaryCards && (
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {project.template === 'attendance' && (
            <>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-xs text-slate-500">Total Students</div>
                <div className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {attMetrics.totalStudents}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-xs text-slate-500">Present Today</div>
                <div className="mt-1 font-mono text-xl font-bold text-emerald-700 tabular-nums">
                  {attMetrics.presentToday}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-xs text-slate-500">Average Attendance</div>
                <div className="mt-1 font-mono text-xl font-bold text-indigo-700 tabular-nums">
                  {attMetrics.averageAttendancePct}%
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-xs text-slate-500">
                  Below {project.targetThreshold}%
                </div>
                <div className="mt-1 font-mono text-xl font-bold text-amber-700 tabular-nums">
                  {attMetrics.belowThresholdCount}
                </div>
              </div>
            </>
          )}

          {project.template === 'expense' && (
            <>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-xs text-slate-500">Total Spending</div>
                <div
                  data-testid="expense-total-spending"
                  className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums"
                >
                  ₹{expMetrics.totalSpent.toLocaleString('en-IN')}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                  {expMetrics.budgetUsedPct}% of budget used
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <label htmlFor={`budget-input-${project.id}`} className="text-xs text-slate-500">
                  Monthly Budget (₹)
                </label>
                <div className="mt-1 flex items-center gap-1.5">
                  <input
                    id={`budget-input-${project.id}`}
                    type="number"
                    min={100}
                    value={budgetDraft}
                    onChange={(e) => setBudgetDraft(e.target.value)}
                    onBlur={() => {
                      const val = Number(budgetDraft);
                      if (!Number.isNaN(val) && val > 0 && val !== project.targetThreshold) {
                        onUpdateProject(
                          { ...project, updatedAt: new Date().toISOString(), targetThreshold: val },
                          `Updated monthly budget to ₹${val.toLocaleString('en-IN')}`
                        );
                      } else {
                        setBudgetDraft(String(project.targetThreshold));
                      }
                    }}
                    className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-mono text-sm font-bold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = Number(budgetDraft);
                      if (!Number.isNaN(val) && val > 0) {
                        onUpdateProject(
                          { ...project, updatedAt: new Date().toISOString(), targetThreshold: val },
                          `Updated monthly budget to ₹${val.toLocaleString('en-IN')}`
                        );
                      }
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Set
                  </button>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-xs text-slate-500">Remaining Budget</div>
                <div
                  data-testid="expense-remaining-budget"
                  className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                    expMetrics.remainingBudget >= 0 ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  ₹{expMetrics.remainingBudget.toLocaleString('en-IN')}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  {expMetrics.remainingBudget >= 0 ? 'Within budget' : 'Over budget'}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-xs text-slate-500">Top Category</div>
                <div className="mt-1 font-display text-lg font-bold text-indigo-700">
                  {expMetrics.topCategory}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                  {expMetrics.entryCount} items
                </div>
              </div>
            </>
          )}

          {project.template === 'tasks' && (
            <>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-xs text-slate-500">Total Tasks</div>
                <div className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {taskMetrics.totalTasks}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-xs text-slate-500">Completed</div>
                <div className="mt-1 font-mono text-xl font-bold text-emerald-700 tabular-nums">
                  {taskMetrics.completedCount}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-xs text-slate-500">Done %</div>
                <div className="mt-1 font-mono text-xl font-bold text-indigo-700 tabular-nums">
                  {taskMetrics.completionPct}%
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="text-xs text-slate-500">High Priority Left</div>
                <div className="mt-1 font-mono text-xl font-bold text-amber-700 tabular-nums">
                  {taskMetrics.highPriorityPending}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Clean Add Entry Form */}
      <form
        onSubmit={handleAddSubmit}
        className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {enabledFields.map((field) => {
            const inputId = `preview-field-${project.id}-${field.key}`;
            return (
              <div key={field.key} className="flex flex-col gap-1">
                <label htmlFor={inputId} className="text-xs font-medium text-slate-700">
                  {field.label}
                  {field.required && project.features.requireValidation ? ' *' : ''}
                </label>
                {field.type === 'select' ? (
                  <select
                    id={inputId}
                    value={formValues[field.key] ?? field.options?.[0] ?? ''}
                    onChange={(e) =>
                      setFormValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    {(field.options ?? []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={inputId}
                    type={field.type}
                    value={formValues[field.key] ?? ''}
                    placeholder={field.placeholder ?? ''}
                    onChange={(e) =>
                      setFormValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-medium text-rose-700" role="alert">
            {formError}
          </div>
          <button
            type="submit"
            data-testid="preview-primary-add-btn"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{project.primaryActionLabel}</span>
          </button>
        </div>
      </form>

      {/* Search & Filter Toolbar */}
      {(project.features.enableSearch || project.features.enableFilter) && (
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          {project.features.enableSearch && (
            <div className="relative flex-1 max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <label htmlFor="preview-search-input" className="sr-only">
                Search items
              </label>
              <input
                id="preview-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${project.name.toLowerCase()}...`}
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          {project.features.enableFilter && (
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
              {filterOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setFilterValue(opt)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    filterValue === opt
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Records Data Table */}
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
        {filteredRecords.length === 0 ? (
          <div className="bg-slate-50 p-8 text-center">
            <p className="text-sm text-slate-600">
              {project.records.length === 0
                ? project.emptyStateMessage
                : 'No items match your search or filter.'}
            </p>
          </div>
        ) : (
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              {project.template === 'attendance' && (
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Student</th>
                  <th className="px-3 py-2.5 font-semibold">Roll No</th>
                  <th className="px-3 py-2.5 font-semibold">Dept</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Attended</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Attendance %</th>
                  <th className="px-3 py-2.5 font-semibold">Today</th>
                  {enabledFields.some((f) => f.key === 'notes') && (
                    <th className="px-3 py-2.5 font-semibold">Remarks</th>
                  )}
                  <th className="px-3 py-2.5 font-semibold text-right">Actions</th>
                </tr>
              )}
              {project.template === 'expense' && (
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Expense</th>
                  <th className="px-3 py-2.5 font-semibold">Category</th>
                  {enabledFields.some((f) => f.key === 'paymentMode') && (
                    <th className="px-3 py-2.5 font-semibold">Mode</th>
                  )}
                  <th className="px-3 py-2.5 font-semibold">Date</th>
                  {enabledFields.some((f) => f.key === 'notes') && (
                    <th className="px-3 py-2.5 font-semibold">Notes</th>
                  )}
                  <th className="px-3 py-2.5 font-semibold text-right">Amount</th>
                  <th className="px-3 py-2.5 font-semibold text-right">Actions</th>
                </tr>
              )}
              {project.template === 'tasks' && (
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Done</th>
                  <th className="px-3 py-2.5 font-semibold">Task</th>
                  <th className="px-3 py-2.5 font-semibold">Subject</th>
                  <th className="px-3 py-2.5 font-semibold">Priority</th>
                  <th className="px-3 py-2.5 font-semibold">Due Date</th>
                  {enabledFields.some((f) => f.key === 'notes') && (
                    <th className="px-3 py-2.5 font-semibold">Notes</th>
                  )}
                  <th className="px-3 py-2.5 font-semibold text-right">Actions</th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {project.template === 'attendance' &&
                (filteredRecords as AttendanceRecord[]).map((stu) => {
                  const pct =
                    stu.totalClasses > 0
                      ? Math.round((stu.attendedClasses / stu.totalClasses) * 100)
                      : 0;
                  const isEditing = editingId === stu.id;
                  const belowTarget = pct < project.targetThreshold;
                  return (
                    <tr key={stu.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-medium text-slate-900">
                        {isEditing ? (
                          <input
                            aria-label={`Edit name for ${stu.name}`}
                            value={String(editDraft.name ?? '')}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, name: e.target.value }))
                            }
                            className="w-36 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
                          />
                        ) : (
                          stu.name
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-slate-600 tabular-nums">
                        {isEditing ? (
                          <input
                            aria-label={`Edit roll number for ${stu.name}`}
                            value={String(editDraft.rollNo ?? '')}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, rollNo: e.target.value }))
                            }
                            className="w-24 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
                          />
                        ) : (
                          stu.rollNo
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">{stu.department}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-600 tabular-nums">
                        {stu.attendedClasses}/{stu.totalClasses}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        <span
                          className={`font-semibold ${
                            belowTarget ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {pct}% · {belowTarget ? 'Low' : 'OK'}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleMarkAttendance(stu.id, 'Present')}
                            aria-label={`Mark ${stu.name} Present`}
                            className={`rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                              stu.statusToday === 'Present'
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            Present
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMarkAttendance(stu.id, 'Absent')}
                            aria-label={`Mark ${stu.name} Absent`}
                            className={`rounded-lg border px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                              stu.statusToday === 'Absent'
                                ? 'border-rose-300 bg-rose-50 text-rose-800'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            Absent
                          </button>
                        </div>
                      </td>
                      {enabledFields.some((f) => f.key === 'notes') && (
                        <td className="px-3 py-2.5 text-slate-500">{stu.notes || '—'}</td>
                      )}
                      <td className="px-3 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          {project.features.enableInlineEdit &&
                            (isEditing ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => saveEdit(stu.id)}
                                  aria-label={`Save edits for ${stu.name}`}
                                  className="rounded p-1.5 text-emerald-700 hover:bg-emerald-50"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  aria-label="Cancel edit"
                                  className="rounded p-1.5 text-slate-500 hover:bg-slate-100"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => startEditing(stu)}
                                aria-label={`Edit ${stu.name}`}
                                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            ))}
                          {project.features.allowDeleteAction && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRecord(stu.id)}
                              aria-label={`Delete ${stu.name}`}
                              className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}

              {project.template === 'expense' &&
                (filteredRecords as ExpenseRecord[]).map((exp) => {
                  const isEditing = editingId === exp.id;
                  return (
                    <tr key={exp.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-medium text-slate-900">
                        {isEditing ? (
                          <input
                            aria-label={`Edit title for ${exp.title}`}
                            value={String(editDraft.title ?? '')}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, title: e.target.value }))
                            }
                            className="w-40 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
                          />
                        ) : (
                          exp.title
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">
                        {isEditing ? (
                          <select
                            aria-label={`Edit category for ${exp.title}`}
                            value={String(editDraft.category ?? exp.category)}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, category: e.target.value }))
                            }
                            className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
                          >
                            {['Food', 'Travel', 'Books', 'Hostel', 'Other'].map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        ) : (
                          exp.category
                        )}
                      </td>
                      {enabledFields.some((f) => f.key === 'paymentMode') && (
                        <td className="px-3 py-2.5 text-slate-500">{exp.paymentMode}</td>
                      )}
                      <td className="px-3 py-2.5 font-mono text-slate-500 tabular-nums">
                        {exp.date}
                      </td>
                      {enabledFields.some((f) => f.key === 'notes') && (
                        <td className="px-3 py-2.5 text-slate-500">{exp.notes || '—'}</td>
                      )}
                      <td className="px-3 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            aria-label={`Edit amount for ${exp.title}`}
                            value={String(editDraft.amount ?? 0)}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, amount: e.target.value }))
                            }
                            className="w-24 rounded border border-slate-300 bg-white px-2 py-1 text-right text-xs text-slate-900"
                          />
                        ) : (
                          `₹${exp.amount.toLocaleString('en-IN')}`
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          {project.features.enableInlineEdit &&
                            (isEditing ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => saveEdit(exp.id)}
                                  aria-label={`Save edits for ${exp.title}`}
                                  className="rounded p-1.5 text-emerald-700 hover:bg-emerald-50"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  aria-label="Cancel edit"
                                  className="rounded p-1.5 text-slate-500 hover:bg-slate-100"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => startEditing(exp)}
                                aria-label={`Edit ${exp.title}`}
                                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            ))}
                          {project.features.allowDeleteAction && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRecord(exp.id)}
                              aria-label={`Delete ${exp.title}`}
                              className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}

              {project.template === 'tasks' &&
                (filteredRecords as TaskRecord[]).map((tsk) => {
                  const isEditing = editingId === tsk.id;
                  return (
                    <tr key={tsk.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={tsk.completed}
                          onChange={() => handleToggleTask(tsk.id)}
                          aria-label={`Mark "${tsk.title}" as ${
                            tsk.completed ? 'pending' : 'completed'
                          }`}
                          className="h-4 w-4 rounded border-slate-300 bg-white accent-indigo-600"
                        />
                      </td>
                      <td
                        className={`px-3 py-2.5 font-medium ${
                          tsk.completed ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {isEditing ? (
                          <input
                            aria-label={`Edit title for ${tsk.title}`}
                            value={String(editDraft.title ?? '')}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, title: e.target.value }))
                            }
                            className="w-44 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
                          />
                        ) : (
                          tsk.title
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">{tsk.subject}</td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`font-semibold ${
                            tsk.priority === 'High'
                              ? 'text-rose-700'
                              : tsk.priority === 'Medium'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {tsk.priority}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-slate-500 tabular-nums">
                        {tsk.dueDate}
                      </td>
                      {enabledFields.some((f) => f.key === 'notes') && (
                        <td className="px-3 py-2.5 text-slate-500">{tsk.notes || '—'}</td>
                      )}
                      <td className="px-3 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          {project.features.enableInlineEdit &&
                            (isEditing ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => saveEdit(tsk.id)}
                                  aria-label={`Save edits for ${tsk.title}`}
                                  className="rounded p-1.5 text-emerald-700 hover:bg-emerald-50"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  aria-label="Cancel edit"
                                  className="rounded p-1.5 text-slate-500 hover:bg-slate-100"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => startEditing(tsk)}
                                aria-label={`Edit ${tsk.title}`}
                                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            ))}
                          {project.features.allowDeleteAction && (
                            <button
                              type="button"
                              onClick={() => handleDeleteRecord(tsk.id)}
                              aria-label={`Delete ${tsk.title}`}
                              className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
