import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyVoiceFix,
  applyVoiceImprovement,
  buildJudgeQuestions,
  compileJudgingReport,
  computeAttendanceMetrics,
  computeExpenseMetrics,
  computeTaskMetrics,
  detectTemplateFromPrompt,
  diagnoseVoiceFixIssue,
  evaluateJudgeAnswer,
  parseVoiceBuildRequest,
  simulateBrokenAddBug,
} from './engine';
import { createTemplateProject } from './templates';
import type { AttendanceRecord, ExpenseRecord, TaskRecord } from './types';

test('detectTemplateFromPrompt identifies supported templates and returns null for unrelated prompts', () => {
  assert.equal(detectTemplateFromPrompt('Student attendance management app'), 'attendance');
  assert.equal(detectTemplateFromPrompt('Personal expense tracker with monthly budget'), 'expense');
  assert.equal(detectTemplateFromPrompt('Student task manager for assignments'), 'tasks');
  assert.equal(detectTemplateFromPrompt('Build a 3D multiplayer racing game'), null);
});

test('parseVoiceBuildRequest builds Student Attendance Manager from spoken prompt', () => {
  const res = parseVoiceBuildRequest(
    'Build a student attendance management application with a dashboard, student list, attendance marking and attendance percentage.'
  );
  assert.equal(res.action, 'created');
  assert.ok(res.project);
  assert.equal(res.project.template, 'attendance');
  assert.equal(res.project.features.showSummaryCards, true);
  assert.ok(res.project.records.length >= 3);
});

test('parseVoiceBuildRequest passes Personal Expense Tracker test case and budget parsing', () => {
  const res = parseVoiceBuildRequest(
    'Create a personal expense tracker with expense name, amount, category, date, monthly budget, total spending and remaining budget.'
  );
  assert.equal(res.action, 'created');
  assert.ok(res.project);
  assert.equal(res.project.template, 'expense');
  assert.equal(res.project.features.showSummaryCards, true);
  assert.equal(res.project.features.enableSearch, true);
  assert.equal(res.project.features.enableFilter, true);
  const titleField = res.project.fields.find((f) => f.key === 'title');
  assert.equal(titleField?.label, 'Expense Name');

  const customBudget = parseVoiceBuildRequest(
    'Create a personal expense tracker with monthly budget of 12000 and CSV export'
  );
  assert.equal(customBudget.action, 'created');
  assert.equal(customBudget.project?.targetThreshold, 12000);
  assert.equal(customBudget.project?.features.enableCsvExport, true);

  const tsk = parseVoiceBuildRequest('Create a student task manager for assignments');
  assert.equal(tsk.action, 'created');
  assert.equal(tsk.project?.template, 'tasks');
});

test('parseVoiceBuildRequest modifies active project via follow-up voice commands and rejects unsupported commands', () => {
  const baseExpense = createTemplateProject('expense');

  const budgetMod = parseVoiceBuildRequest('Set monthly budget to 10000', baseExpense);
  assert.equal(budgetMod.action, 'modified');
  assert.equal(budgetMod.project?.targetThreshold, 10000);

  const notesMod = parseVoiceBuildRequest('Add notes field', budgetMod.project);
  assert.equal(notesMod.action, 'modified');
  assert.equal(notesMod.project?.fields.find((f) => f.key === 'notes')?.enabled, true);

  const renameMod = parseVoiceBuildRequest('Rename project to Hostel Budget', notesMod.project);
  assert.equal(renameMod.action, 'modified');
  assert.equal(renameMod.project?.name, 'Hostel Budget');

  const unsupportedBuild = parseVoiceBuildRequest('Build a 3D multiplayer racing game', baseExpense);
  assert.equal(unsupportedBuild.action, 'unsupported');
  assert.equal(unsupportedBuild.project, null);

  const unsupportedMod = parseVoiceBuildRequest('Add blockchain authentication', baseExpense);
  assert.equal(unsupportedMod.action, 'unsupported');
  assert.equal(unsupportedMod.project, null);

  const emptyPrompt = parseVoiceBuildRequest('   ', baseExpense);
  assert.equal(emptyPrompt.action, 'unsupported');
  assert.equal(emptyPrompt.project, null);
});

test('VoiceFix diagnoses and actually repairs broken add student button', () => {
  const healthy = createTemplateProject('attendance');
  const broken = simulateBrokenAddBug(healthy);
  assert.equal(broken.features.allowAddAction, false);
  assert.equal(broken.features.brokenAddButtonBug, true);

  const diag = diagnoseVoiceFixIssue('The add student button is not working.', broken);
  assert.equal(diag.canApply, true);
  assert.equal(diag.fixKey, 'repair_add_action');

  const applied = applyVoiceFix(broken, diag);
  assert.equal(applied.verified, true);
  assert.equal(applied.updatedProject.features.allowAddAction, true);
  assert.equal(applied.updatedProject.features.brokenAddButtonBug, false);
  assert.equal(applied.updatedProject.features.requireValidation, true);
  assert.equal(applied.updatedProject.fixHistory.length, 1);
});

test('VoiceImprove enables search feature and records history', () => {
  const project = createTemplateProject('attendance');
  assert.equal(project.features.enableSearch, false);

  const res = applyVoiceImprovement(project, 'Add a search feature to the student list.');
  assert.equal(res.changed, true);
  assert.equal(res.updatedProject.features.enableSearch, true);
  assert.equal(res.updatedProject.improvementHistory.length, 1);
});

test('JuryMirror generates project-specific questions, evaluates answers, and compiles report', () => {
  const project = createTemplateProject('attendance');
  const questions = buildJudgeQuestions(project);
  assert.equal(questions.length, 3);
  assert.ok(questions[0].question.includes('Student Attendance Manager'));

  const evals = questions.map((q) =>
    evaluateJudgeAnswer(
      q,
      'We enforce required field validation in state, recalculate attendance percentage live, persist locally in localStorage, and can export CSV backups.',
      project
    )
  );
  const report = compileJudgingReport(evals, project);
  assert.equal(report.evaluations.length, 3);
  assert.ok(report.overallScore >= 6 && report.overallScore <= 10);
  assert.ok(report.recommendedImprovements.length >= 1);
});

test('Template metric calculators compute exact totals, budget percentage, and completion metrics', () => {
  const att: AttendanceRecord[] = [
    {
      id: '1',
      name: 'A',
      rollNo: '1',
      department: 'CSE',
      attendedClasses: 8,
      totalClasses: 10,
      statusToday: 'Present',
    },
    {
      id: '2',
      name: 'B',
      rollNo: '2',
      department: 'ECE',
      attendedClasses: 6,
      totalClasses: 10,
      statusToday: 'Absent',
    },
  ];
  const attMetrics = computeAttendanceMetrics(att, 75);
  assert.equal(attMetrics.totalStudents, 2);
  assert.equal(attMetrics.presentToday, 1);
  assert.equal(attMetrics.averageAttendancePct, 70);
  assert.equal(attMetrics.belowThresholdCount, 1);

  const exp: ExpenseRecord[] = [
    { id: '1', title: 'Book', amount: 500, category: 'Books', date: '2026-11-01', paymentMode: 'UPI' },
    { id: '2', title: 'Bus', amount: 250, category: 'Travel', date: '2026-11-02', paymentMode: 'Cash' },
  ];
  const expMetrics = computeExpenseMetrics(exp, 2000);
  assert.equal(expMetrics.totalSpent, 750);
  assert.equal(expMetrics.remainingBudget, 1250);
  assert.equal(expMetrics.budgetUsedPct, 38);
  assert.equal(expMetrics.topCategory, 'Books');

  const tsk: TaskRecord[] = [
    { id: '1', title: 'T1', subject: 'DBMS', priority: 'High', dueDate: '2026-12-01', completed: true },
    { id: '2', title: 'T2', subject: 'OS', priority: 'High', dueDate: '2026-12-02', completed: false },
  ];
  const tskMetrics = computeTaskMetrics(tsk);
  assert.equal(tskMetrics.totalTasks, 2);
  assert.equal(tskMetrics.completedCount, 1);
  assert.equal(tskMetrics.completionPct, 50);
  assert.equal(tskMetrics.highPriorityPending, 1);
});

