import { createTemplateProject, JUDGE_PERSONAS } from './templates';
import type {
  AppTemplateId,
  AttendanceRecord,
  DiagnosticReport,
  ExpenseRecord,
  JudgeEvaluation,
  JudgeQuestion,
  JudgingReport,
  ProjectConfig,
  TaskRecord,
} from './types';

export interface VoiceBuildResult {
  action: 'created' | 'modified' | 'unsupported';
  project: ProjectConfig | null;
  summary: string;
}

export function detectTemplateFromPrompt(prompt: string): AppTemplateId | null {
  const lower = prompt.toLowerCase();
  if (
    lower.includes('expense') ||
    lower.includes('budget') ||
    lower.includes('spend') ||
    lower.includes('spending') ||
    lower.includes('money') ||
    lower.includes('rupee') ||
    lower.includes('kharch') ||
    lower.includes('ఖర్చు') ||
    lower.includes('खर्च')
  ) {
    return 'expense';
  }
  if (
    lower.includes('task') ||
    lower.includes('todo') ||
    lower.includes('to-do') ||
    lower.includes('assignment') ||
    lower.includes('homework') ||
    lower.includes('study') ||
    lower.includes('deadline') ||
    lower.includes('planner') ||
    lower.includes('checklist') ||
    lower.includes('పని') ||
    lower.includes('कार्य')
  ) {
    return 'tasks';
  }
  if (
    lower.includes('attendance') ||
    lower.includes('student') ||
    lower.includes('present') ||
    lower.includes('absent') ||
    lower.includes('roll') ||
    lower.includes('class') ||
    lower.includes('register') ||
    lower.includes('హాజరు') ||
    lower.includes('उपस्थिति')
  ) {
    return 'attendance';
  }
  return null;
}

export function parseVoiceBuildRequest(
  prompt: string,
  currentProject?: ProjectConfig | null
): VoiceBuildResult {
  const trimmed = prompt.trim();
  const lower = trimmed.toLowerCase();

  if (!trimmed) {
    return {
      action: 'unsupported',
      project: null,
      summary: 'Please speak or enter a command describing the app or modification you want.',
    };
  }

  const detectedTemplate = detectTemplateFromPrompt(trimmed);
  const explicitCreateVerb =
    /\b(build|create|make|generate|new|switch to|open|start)\b/.test(lower) &&
    detectedTemplate !== null &&
    !lower.includes('current project');

  const looksLikeModification =
    Boolean(currentProject) &&
    !explicitCreateVerb &&
    (lower.startsWith('add ') ||
      lower.startsWith('enable ') ||
      lower.startsWith('disable ') ||
      lower.startsWith('change ') ||
      lower.startsWith('modify ') ||
      lower.startsWith('update ') ||
      lower.startsWith('set ') ||
      lower.startsWith('rename ') ||
      lower.startsWith('remove ') ||
      lower.startsWith('hide ') ||
      lower.startsWith('show ') ||
      lower.startsWith('include ') ||
      lower.includes('current project'));

  if (looksLikeModification && currentProject) {
    const imp = applyVoiceImprovement(currentProject, trimmed);
    if (imp.changed) {
      return {
        action: 'modified',
        project: imp.updatedProject,
        summary: imp.changeSummary,
      };
    }
    return {
      action: 'unsupported',
      project: null,
      summary:
        'Unsupported modification: try saying "Add a search bar", "Add CSV export", "Add sorting", "Add notes field", "Hide payment mode", "Set monthly budget to 8000", or "Rename project to Hostel Tracker".',
    };
  }

  if (!detectedTemplate) {
    return {
      action: 'unsupported',
      project: null,
      summary:
        'Unsupported request: Build2Defend currently builds Student Attendance Manager, Personal Expense Tracker, and Student Task Manager, or applies supported modifications to your active project.',
    };
  }

  const project = createTemplateProject(detectedTemplate);

  // Customize name if user mentioned a custom phrase like "called ..." or "named ..."
  const namedMatch = trimmed.match(/(?:called|named)\s+["']?([a-zA-Z0-9\s\-]{3,40})["']?/i);
  if (namedMatch?.[1]) {
    project.name = namedMatch[1].trim();
  }

  // Parse optional budget / threshold numbers from the prompt (e.g. "monthly budget of 10000" or "target 80%")
  const budgetMatch = trimmed.match(/(?:budget|limit|target)\s*(?:of|to|is|=|₹|rs\.?)?\s*(\d{2,6})/i);
  if (budgetMatch?.[1]) {
    const parsedNum = Number(budgetMatch[1]);
    if (parsedNum > 0) {
      project.targetThreshold = parsedNum;
    }
  }

  // Apply feature flags inferred directly from spoken prompt
  if (lower.includes('search')) {
    project.features.enableSearch = true;
  }
  if (lower.includes('filter') || lower.includes('department') || lower.includes('category')) {
    project.features.enableFilter = true;
  }
  if (lower.includes('sort')) {
    project.features.enableSort = true;
  }
  if (lower.includes('export') || lower.includes('csv')) {
    project.features.enableCsvExport = true;
  }
  if (
    lower.includes('dashboard') ||
    lower.includes('percentage') ||
    lower.includes('summary') ||
    lower.includes('budget') ||
    lower.includes('total spending') ||
    lower.includes('remaining')
  ) {
    project.features.showSummaryCards = true;
  }
  if (lower.includes('notes') || lower.includes('remark')) {
    project.fields = project.fields.map((f) =>
      f.key === 'notes' ? { ...f, enabled: true } : f
    );
  }
  if (detectedTemplate === 'expense' && lower.includes('expense name')) {
    project.fields = project.fields.map((f) =>
      f.key === 'title' ? { ...f, label: 'Expense Name' } : f
    );
  }

  const enabledList = [
    project.features.showSummaryCards ? 'summary metrics' : null,
    project.features.enableSearch ? 'search' : null,
    project.features.enableFilter ? 'filtering' : null,
    project.features.enableCsvExport ? 'CSV export' : null,
  ]
    .filter(Boolean)
    .join(', ');

  return {
    action: 'created',
    project,
    summary: `Built ${project.name} with ${project.records.length} sample entries${
      enabledList ? ` and ${enabledList}` : ''
    }.`,
  };
}

export function simulateBrokenAddBug(project: ProjectConfig): ProjectConfig {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    features: {
      ...project.features,
      allowAddAction: false,
      brokenAddButtonBug: true,
      requireValidation: false,
    },
  };
}

export function diagnoseVoiceFixIssue(
  issueText: string,
  project: ProjectConfig
): DiagnosticReport {
  const cleaned = issueText.trim();
  const lower = cleaned.toLowerCase();

  // 1. Button / Add action issues
  if (
    lower.includes('button') ||
    lower.includes('not working') ||
    lower.includes('cannot add') ||
    lower.includes("can't add") ||
    lower.includes('add student') ||
    lower.includes('add expense') ||
    lower.includes('add task') ||
    lower.includes('submit')
  ) {
    if (project.features.brokenAddButtonBug || !project.features.allowAddAction) {
      return {
        reportedIssue: cleaned,
        detectedCause: `The "${project.primaryActionLabel}" button is currently turned off, and empty-field checks are disabled.`,
        proposedFix: `Turn the "${project.primaryActionLabel}" button back on and check required fields before saving.`,
        fixKey: 'repair_add_action',
        canApply: true,
        patchSummary: `Turned "${project.primaryActionLabel}" back on and enabled required-field checks.`,
      };
    }

    if (!project.features.requireValidation) {
      return {
        reportedIssue: cleaned,
        detectedCause:
          'Empty-field checks are turned off, which allows incomplete entries to be saved.',
        proposedFix:
          'Turn on required-field checks and show a clear message if anything is missing.',
        fixKey: 'enable_validation',
        canApply: true,
        patchSummary: 'Turned on required-field checks before adding entries.',
      };
    }

    return {
      reportedIssue: cleaned,
      detectedCause: `The "${project.primaryActionLabel}" button is working, and we can tighten required-field checks to prevent blank entries.`,
      proposedFix:
        'Make sure the main fields are required and reset the form cleanly after saving.',
      fixKey: 'repair_add_action',
      canApply: true,
      patchSummary: `Checked and reinforced "${project.primaryActionLabel}" and required fields.`,
    };
  }

  // 2. Validation issues
  if (
    lower.includes('validation') ||
    lower.includes('empty') ||
    lower.includes('blank') ||
    lower.includes('required')
  ) {
    return {
      reportedIssue: cleaned,
      detectedCause: project.features.requireValidation
        ? 'Main fields are checked, though extra fields may not block blank entries.'
        : 'Empty-field checks are turned off, so blank entries can be submitted.',
      proposedFix:
        'Check all required boxes and show a clear error message if any field is empty.',
      fixKey: 'enable_validation',
      canApply: true,
      patchSummary: 'Turned on required-field checks for the form.',
    };
  }

  // 3. Add or remove form fields
  if (
    lower.includes('field') ||
    lower.includes('roll') ||
    lower.includes('remark') ||
    lower.includes('notes') ||
    lower.includes('department') ||
    lower.includes('payment')
  ) {
    const wantsRemove = lower.includes('remove') || lower.includes('hide');
    let targetKey = 'notes';
    if (lower.includes('roll')) targetKey = 'rollNo';
    else if (lower.includes('department')) targetKey = 'department';
    else if (lower.includes('payment')) targetKey = 'paymentMode';
    else if (lower.includes('remark') || lower.includes('note')) targetKey = 'notes';

    const existingField = project.fields.find((f) => f.key === targetKey);
    if (existingField) {
      return {
        reportedIssue: cleaned,
        detectedCause: wantsRemove
          ? `Field "${existingField.label}" is currently visible in the form configuration.`
          : `Field "${existingField.label}" is ${
              existingField.enabled ? 'already active, checking required constraint' : 'currently disabled in the form schema'
            }.`,
        proposedFix: wantsRemove
          ? `Disable the "${existingField.label}" field from the active form.`
          : `Enable the "${existingField.label}" field in the form and preview table.`,
        fixKey: 'toggle_field',
        targetFieldKey: targetKey,
        targetFieldAction: wantsRemove ? 'disable' : 'enable',
        canApply: true,
        patchSummary: `${wantsRemove ? 'Disabled' : 'Enabled'} field "${existingField.label}".`,
      };
    }

    return {
      reportedIssue: cleaned,
      detectedCause: `Requested field "${targetKey}" is missing from the ${project.name} schema.`,
      proposedFix: `Add a new text field "${targetKey}" to the project schema and form.`,
      fixKey: 'toggle_field',
      targetFieldKey: targetKey,
      targetFieldAction: 'add',
      targetFieldDef: {
        key: targetKey,
        label: targetKey === 'notes' ? 'Notes' : targetKey,
        type: 'text',
        required: false,
        enabled: true,
        placeholder: `Enter ${targetKey}`,
      },
      canApply: true,
      patchSummary: `Added "${targetKey}" field to the project form.`,
    };
  }

  // 4. Label / title issues
  if (lower.includes('label') || lower.includes('rename') || lower.includes('wrong text')) {
    const quoted = cleaned.match(/["']([^"']{2,32})["']/)?.[1];
    const nextLabel =
      quoted ||
      (project.template === 'attendance'
        ? 'Register Student'
        : project.template === 'expense'
        ? 'Log Expense'
        : 'Create Task');

    return {
      reportedIssue: cleaned,
      detectedCause: `Primary button label is currently "${project.primaryActionLabel}", which does not match your requested wording.`,
      proposedFix: `Update primary action label to "${nextLabel}".`,
      fixKey: 'fix_labels',
      targetLabel: nextLabel,
      canApply: true,
      patchSummary: `Updated primary action button label from "${project.primaryActionLabel}" to "${nextLabel}".`,
    };
  }

  // 5. Search / filter missing reported as a fix
  if (lower.includes('search') || lower.includes('find')) {
    return {
      reportedIssue: cleaned,
      detectedCause: project.features.enableSearch
        ? 'The search bar is already turned on.'
        : 'The search bar is currently turned off in your app.',
      proposedFix: 'Turn on the live search box in your app preview.',
      fixKey: 'enable_search',
      canApply: true,
      patchSummary: 'Turned on the search bar in your app preview.',
    };
  }

  // 6. Threshold / configuration number
  const numMatch = cleaned.match(/\b(\d{2,5})\b/);
  if (
    numMatch &&
    (lower.includes('threshold') ||
      lower.includes('budget') ||
      lower.includes('percent') ||
      lower.includes('limit') ||
      lower.includes('target'))
  ) {
    const val = Number(numMatch[1]);
    return {
      reportedIssue: cleaned,
      detectedCause: `Configured target threshold is currently ${project.targetThreshold}, differing from requested ${val}.`,
      proposedFix: `Update project target threshold to ${val}.`,
      fixKey: 'update_threshold',
      targetThresholdValue: val,
      canApply: true,
      patchSummary: `Updated target threshold from ${project.targetThreshold} to ${val}.`,
    };
  }

  return {
    reportedIssue: cleaned,
    detectedCause:
      'Issue description did not match a supported configuration repair (supported repairs: button handlers, required validation, field visibility, button labels, search, or threshold).',
    proposedFix:
      'Try describing a specific control or field issue, such as "The add student button is not working" or "Enable remarks field".',
    fixKey: 'unsupported',
    canApply: false,
    patchSummary: 'No configuration change applied.',
  };
}

export function applyVoiceFix(
  project: ProjectConfig,
  diagnostic: DiagnosticReport
): { updatedProject: ProjectConfig; verified: boolean; verificationMessage: string } {
  if (!diagnostic.canApply || diagnostic.fixKey === 'unsupported') {
    return {
      updatedProject: project,
      verified: false,
      verificationMessage: 'No supported fix was applied because the issue could not be mapped to a configuration change.',
    };
  }

  const now = new Date().toISOString();
  let next: ProjectConfig = {
    ...project,
    updatedAt: now,
    features: { ...project.features },
    fields: project.fields.map((f) => ({ ...f })),
    fixHistory: [...project.fixHistory],
  };

  let verified = false;
  let verificationMessage = '';

  switch (diagnostic.fixKey) {
    case 'repair_add_action': {
      next.features.allowAddAction = true;
      next.features.brokenAddButtonBug = false;
      next.features.requireValidation = true;
      next.fields = next.fields.map((f, idx) => (idx === 0 ? { ...f, required: true } : f));
      verified =
        next.features.allowAddAction === true &&
        next.features.brokenAddButtonBug === false &&
        next.features.requireValidation === true;
      verificationMessage = verified
        ? `Verified: "${next.primaryActionLabel}" button is working again and empty fields are checked.`
        : 'Verification failed: button state did not update.';
      break;
    }

    case 'enable_validation': {
      next.features.requireValidation = true;
      next.fields = next.fields.map((f, idx) => (idx < 2 ? { ...f, required: true } : f));
      verified = next.features.requireValidation === true && next.fields[0]?.required === true;
      verificationMessage = verified
        ? 'Verified: required-field validation is active and primary fields reject empty submissions.'
        : 'Verification failed: validation flags remain inactive.';
      break;
    }

    case 'fix_labels': {
      const target = diagnostic.targetLabel?.trim() || next.primaryActionLabel;
      next.primaryActionLabel = target;
      verified = next.primaryActionLabel === target;
      verificationMessage = verified
        ? `Verified: primary action button now reads "${next.primaryActionLabel}".`
        : 'Verification failed: button label did not update.';
      break;
    }

    case 'toggle_field': {
      const key = diagnostic.targetFieldKey;
      if (diagnostic.targetFieldAction === 'add' && diagnostic.targetFieldDef) {
        next.fields.push(diagnostic.targetFieldDef);
        verified = next.fields.some((f) => f.key === diagnostic.targetFieldDef?.key && f.enabled);
      } else if (key) {
        const shouldEnable = diagnostic.targetFieldAction !== 'disable';
        next.fields = next.fields.map((f) =>
          f.key === key ? { ...f, enabled: shouldEnable } : f
        );
        const updatedField = next.fields.find((f) => f.key === key);
        verified = Boolean(updatedField && updatedField.enabled === shouldEnable);
      }
      verificationMessage = verified
        ? `Verified: form schema updated (${diagnostic.patchSummary}).`
        : 'Verification failed: requested field was not updated.';
      break;
    }

    case 'enable_search': {
      next.features.enableSearch = true;
      verified = next.features.enableSearch === true;
      verificationMessage = verified
        ? 'Verified: live search input is now active in the application preview.'
        : 'Verification failed: search feature did not activate.';
      break;
    }

    case 'update_threshold': {
      if (typeof diagnostic.targetThresholdValue === 'number' && diagnostic.targetThresholdValue > 0) {
        next.targetThreshold = diagnostic.targetThresholdValue;
        verified = next.targetThreshold === diagnostic.targetThresholdValue;
      }
      verificationMessage = verified
        ? `Verified: target threshold updated to ${next.targetThreshold}.`
        : 'Verification failed: invalid threshold value.';
      break;
    }
  }

  if (verified) {
    next.fixHistory = [
      {
        id: `fix-${Date.now()}`,
        timestamp: now,
        reportedIssue: diagnostic.reportedIssue,
        detectedCause: diagnostic.detectedCause,
        proposedFix: diagnostic.proposedFix,
        resultMessage: verificationMessage,
        verified: true,
      },
      ...next.fixHistory,
    ];
  }

  return { updatedProject: next, verified, verificationMessage };
}

export function applyVoiceImprovement(
  project: ProjectConfig,
  instruction: string
): {
  updatedProject: ProjectConfig;
  changed: boolean;
  changeSummary: string;
  beforeState: string;
  afterState: string;
} {
  const cleaned = instruction.trim();
  const lower = cleaned.toLowerCase();
  const now = new Date().toISOString();

  const next: ProjectConfig = {
    ...project,
    updatedAt: now,
    features: { ...project.features },
    fields: project.fields.map((f) => ({ ...f })),
    improvementHistory: [...project.improvementHistory],
  };

  let changed = false;
  let changeSummary = '';
  let beforeState = '';
  let afterState = '';

  const budgetNumMatch = cleaned.match(
    /(?:budget|threshold|target|limit)\s*(?:to|of|is|=|₹|rs\.?)?\s*(\d{2,6})/i
  );
  const renameMatch = cleaned.match(
    /(?:rename|change\s+(?:title|name)|set\s+title)\s+(?:project\s+)?(?:to\s+)?["']?([a-zA-Z0-9\s\-]{3,45})["']?/i
  );

  if (budgetNumMatch?.[1]) {
    const val = Number(budgetNumMatch[1]);
    if (val > 0) {
      beforeState = `targetThreshold: ${project.targetThreshold}`;
      next.targetThreshold = val;
      afterState = `targetThreshold: ${val}`;
      changed = true;
      changeSummary =
        project.template === 'expense'
          ? `Updated monthly budget to ₹${val.toLocaleString('en-IN')}.`
          : `Updated target threshold to ${val}%.`;
    }
  } else if (renameMatch?.[1]) {
    const newTitle = renameMatch[1].trim();
    beforeState = `name: "${project.name}"`;
    next.name = newTitle;
    afterState = `name: "${newTitle}"`;
    changed = true;
    changeSummary = `Renamed active project to "${newTitle}".`;
  } else if (lower.includes('hide payment') || lower.includes('remove payment')) {
    beforeState = 'paymentMode enabled: true';
    next.fields = next.fields.map((f) =>
      f.key === 'paymentMode' ? { ...f, enabled: false } : f
    );
    afterState = 'paymentMode enabled: false';
    changed = true;
    changeSummary = 'Hidden Payment Mode field from the expense form.';
  } else if (lower.includes('show payment') || lower.includes('add payment')) {
    beforeState = 'paymentMode enabled: false';
    next.fields = next.fields.map((f) =>
      f.key === 'paymentMode' ? { ...f, enabled: true } : f
    );
    afterState = 'paymentMode enabled: true';
    changed = true;
    changeSummary = 'Enabled Payment Mode field in the expense form.';
  } else if (lower.includes('hide remark') || lower.includes('remove remark') || lower.includes('hide note') || lower.includes('remove note')) {
    beforeState = 'notes field enabled: true';
    next.fields = next.fields.map((f) =>
      f.key === 'notes' ? { ...f, enabled: false } : f
    );
    afterState = 'notes field enabled: false';
    changed = true;
    changeSummary = 'Removed Notes/Remarks field from the form.';
  } else if (lower.includes('search')) {
    beforeState = `enableSearch: ${project.features.enableSearch}`;
    next.features.enableSearch = true;
    afterState = `enableSearch: ${next.features.enableSearch}`;
    changed = true;
    changeSummary = 'Added a live search bar to filter records in real time.';
  } else if (lower.includes('export') || lower.includes('csv') || lower.includes('download')) {
    beforeState = `enableCsvExport: ${project.features.enableCsvExport}`;
    next.features.enableCsvExport = true;
    afterState = `enableCsvExport: ${next.features.enableCsvExport}`;
    changed = true;
    changeSummary = 'Added CSV export button so records can be downloaded for college reports.';
  } else if (lower.includes('sort') || lower.includes('order') || lower.includes('rank')) {
    beforeState = `enableSort: ${project.features.enableSort}`;
    next.features.enableSort = true;
    afterState = `enableSort: ${next.features.enableSort}`;
    changed = true;
    changeSummary = 'Enabled column sorting by key metric or title.';
  } else if (lower.includes('filter')) {
    beforeState = `enableFilter: ${project.features.enableFilter}`;
    next.features.enableFilter = true;
    afterState = `enableFilter: ${next.features.enableFilter}`;
    changed = true;
    changeSummary = 'Enabled category/status filter controls.';
  } else if (lower.includes('edit')) {
    beforeState = `enableInlineEdit: ${project.features.enableInlineEdit}`;
    next.features.enableInlineEdit = true;
    afterState = `enableInlineEdit: ${next.features.enableInlineEdit}`;
    changed = true;
    changeSummary = 'Enabled inline record editing inside the table.';
  } else if (lower.includes('remark') || lower.includes('note')) {
    const notesField = next.fields.find((f) => f.key === 'notes');
    beforeState = `notes field enabled: ${Boolean(notesField?.enabled)}`;
    if (notesField) {
      notesField.enabled = true;
    } else {
      next.fields.push({
        key: 'notes',
        label: 'Notes',
        type: 'text',
        required: false,
        enabled: true,
        placeholder: 'Optional notes',
      });
    }
    afterState = 'notes field enabled: true';
    changed = true;
    changeSummary = 'Added optional Notes/Remarks field to the entry form and table.';
  } else if (lower.includes('validation') || lower.includes('strict')) {
    beforeState = `requireValidation: ${project.features.requireValidation}`;
    next.features.requireValidation = true;
    afterState = 'requireValidation: true';
    changed = true;
    changeSummary = 'Enforced strict required-field validation before adding entries.';
  } else if (lower.includes('hide summary') || lower.includes('remove summary')) {
    beforeState = `showSummaryCards: ${project.features.showSummaryCards}`;
    next.features.showSummaryCards = false;
    afterState = 'showSummaryCards: false';
    changed = true;
    changeSummary = 'Hidden summary KPI cards from the live preview.';
  } else if (lower.includes('summary') || lower.includes('dashboard') || lower.includes('card')) {
    beforeState = `showSummaryCards: ${project.features.showSummaryCards}`;
    next.features.showSummaryCards = true;
    afterState = 'showSummaryCards: true';
    changed = true;
    changeSummary = 'Enabled top summary KPI cards in the live preview.';
  }

  if (changed) {
    next.improvementHistory = [
      {
        id: `imp-${Date.now()}`,
        timestamp: now,
        instruction: cleaned,
        changeSummary,
        beforeState,
        afterState,
      },
      ...next.improvementHistory,
    ];
  }

  return {
    updatedProject: next,
    changed,
    changeSummary: changed
      ? changeSummary
      : 'Instruction did not match a supported live improvement (try: add search, add CSV export, add sort, add filter, add remarks field, or enable validation).',
    beforeState,
    afterState,
  };
}

export function buildJudgeQuestions(project: ProjectConfig): JudgeQuestion[] {
  const activeFields = project.fields
    .filter((f) => f.enabled)
    .map((f) => f.label)
    .join(', ');

  const missingImprovements: string[] = [];
  if (!project.features.enableSearch) missingImprovements.push('search filtering');
  if (!project.features.enableCsvExport) missingImprovements.push('data export');
  if (!project.features.enableSort) missingImprovements.push('metric sorting');
  if (!project.features.requireValidation) missingImprovements.push('strict input validation');

  const gapSummary =
    missingImprovements.length > 0
      ? missingImprovements.slice(0, 2).join(' and ')
      : 'multi-user persistence beyond browser storage';

  const techPersona = JUDGE_PERSONAS[0];
  const innovPersona = JUDGE_PERSONAS[1];
  const skepPersona = JUDGE_PERSONAS[2];

  const templateContext =
    project.template === 'attendance'
      ? `tracks ${project.records.length} students against a ${project.targetThreshold}% attendance target`
      : project.template === 'expense'
      ? `tracks ${project.records.length} expense items against a ₹${project.targetThreshold} budget`
      : `tracks ${project.records.length} academic tasks with a ${project.targetThreshold}% completion target`;

  return [
    {
      id: `q-tech-${project.id}`,
      judgeId: techPersona.id,
      judgeName: techPersona.name,
      roleTitle: techPersona.title,
      rubricDimension: techPersona.rubricDimension,
      focusArea: 'Schema, Validation & State Architecture',
      question: `Your ${project.name} currently uses fields (${activeFields}) and ${templateContext}. How does your data model handle validation and ensure totals stay accurate when records are added or updated?`,
    },
    {
      id: `q-innov-${project.id}`,
      judgeId: innovPersona.id,
      judgeName: innovPersona.name,
      roleTitle: innovPersona.title,
      rubricDimension: innovPersona.rubricDimension,
      focusArea: 'Campus Utility & Differentiation',
      question: `For Indian college students in Tier 2 and Tier 3 campuses, what everyday friction does ${project.name} solve better than a plain spreadsheet or WhatsApp message?`,
    },
    {
      id: `q-skep-${project.id}`,
      judgeId: skepPersona.id,
      judgeName: skepPersona.name,
      roleTitle: skepPersona.title,
      rubricDimension: skepPersona.rubricDimension,
      focusArea: 'Limitations, Edge Cases & Evidence',
      question: `Looking at your current configuration, ${gapSummary} is not yet enabled, and data is stored locally. What happens if a user enters duplicate entries or switches devices before a demo?`,
    },
  ];
}

export function evaluateJudgeAnswer(
  question: JudgeQuestion,
  answer: string,
  project: ProjectConfig
): JudgeEvaluation {
  const cleaned = answer.trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  const lower = cleaned.toLowerCase();

  let score = 4;
  if (words.length >= 8) score += 1;
  if (words.length >= 18) score += 1;
  if (words.length >= 30) score += 1;

  const domainTerms: Record<JudgeQuestion['judgeId'], string[]> = {
    technical: [
      'validation',
      'required',
      'state',
      'localstorage',
      'percentage',
      'total',
      'schema',
      'field',
      'database',
      'api',
      'calculate',
      'check',
    ],
    innovation: [
      'student',
      'college',
      'mobile',
      'voice',
      'fast',
      'attendance',
      'budget',
      'deadline',
      'hostel',
      'simple',
      'campus',
      'alert',
    ],
    skeptical: [
      'export',
      'csv',
      'backup',
      'duplicate',
      'search',
      'sync',
      'offline',
      'error',
      'verify',
      'backend',
      'limit',
      'fix',
    ],
  };

  const hits = domainTerms[question.judgeId].filter((term) => lower.includes(term));
  score += Math.min(3, hits.length);
  score = Math.max(2, Math.min(10, score));

  let feedback = '';
  if (question.judgeId === 'technical') {
    if (score >= 8) {
      feedback = `Strong technical grounding. You addressed how ${project.name} protects data integrity and updates derived metrics cleanly.`;
    } else if (score >= 6) {
      feedback = `Reasonable explanation, though you should explicitly explain how required-field validation and edge-case math (like zero totals) are enforced.`;
    } else {
      feedback = `Too brief for a technical defense. Specify which fields are validated, how derived totals recalculate, and where state is persisted.`;
    }
  } else if (question.judgeId === 'innovation') {
    if (score >= 8) {
      feedback = `Clear user empathy. You connected ${project.name} to concrete campus workflows and real student time savings.`;
    } else if (score >= 6) {
      feedback = `Good start on student value, but anchor your pitch with one concrete daily habit (e.g., checking the ${project.targetThreshold} threshold before exams).`;
    } else {
      feedback = `Explain why a student would open your app daily instead of using Notes or Excel. Focus on speed, voice accessibility, and instant clarity.`;
    }
  } else {
    if (score >= 8) {
      feedback = `Honest and realistic risk awareness. Acknowledging current local persistence and proposing export or deduplication builds credibility with skeptical judges.`;
    } else if (score >= 6) {
      feedback = `You touched on practical limits, but directly address duplicate prevention and how you would back up data via CSV or a server database.`;
    } else {
      feedback = `Avoid brushing past risks. Skeptical judges look for honest acknowledgment of local-only storage limits, duplicate checks, and recovery paths.`;
    }
  }

  return {
    judgeId: question.judgeId,
    judgeName: question.judgeName,
    question: question.question,
    answer: cleaned,
    feedback,
    score,
    rubricDimension: question.rubricDimension,
  };
}

export function compileJudgingReport(
  evaluations: JudgeEvaluation[],
  project: ProjectConfig
): JudgingReport {
  const tech = evaluations.find((e) => e.judgeId === 'technical')?.score ?? 0;
  const innov = evaluations.find((e) => e.judgeId === 'innovation')?.score ?? 0;
  const crit = evaluations.find((e) => e.judgeId === 'skeptical')?.score ?? 0;
  const overall = Number(((tech + innov + crit) / Math.max(1, evaluations.length)).toFixed(1));

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const recommendedImprovements: string[] = [];

  if (project.features.requireValidation) {
    strengths.push('Required-field validation prevents blank submissions.');
  } else {
    weaknesses.push('Required-field validation is currently disabled.');
    recommendedImprovements.push('Enable strict required-field validation in VoiceFix or VoiceImprove.');
  }

  if (project.features.showSummaryCards) {
    strengths.push('Live summary metrics update immediately as entries change.');
  }

  if (tech >= 7) strengths.push('Clear explanation of project data flow and calculations.');
  else weaknesses.push('Technical defense lacked concrete details on validation and state updates.');

  if (innov >= 7) strengths.push('Strong alignment with everyday Indian college student workflows.');
  else weaknesses.push('Problem differentiation against spreadsheets needs sharper framing.');

  if (crit >= 7) strengths.push('Credible handling of edge cases and product limitations.');
  else weaknesses.push('Risk mitigation for duplicates and data backup was under-explained.');

  if (!project.features.enableSearch) {
    weaknesses.push('No search control is enabled for scanning larger lists quickly.');
    recommendedImprovements.push('Add a search feature to the list for fast lookup.');
  }
  if (!project.features.enableCsvExport) {
    recommendedImprovements.push('Add CSV export so records can be shared or backed up.');
  }
  if (!project.features.enableSort) {
    recommendedImprovements.push('Add sorting to highlight priority or at-risk entries first.');
  }

  if (recommendedImprovements.length === 0) {
    recommendedImprovements.push('Add a notes/remarks field to capture extra context per entry.');
  }

  return {
    id: `report-${Date.now()}`,
    projectId: project.id,
    projectName: project.name,
    completedAt: new Date().toISOString(),
    technicalScore: tech,
    innovationScore: innov,
    criticalThinkingScore: crit,
    overallScore: overall,
    evaluations,
    strengths,
    weaknesses,
    recommendedImprovements,
  };
}

export interface AttendanceMetrics {
  totalStudents: number;
  presentToday: number;
  averageAttendancePct: number;
  belowThresholdCount: number;
}

export interface ExpenseMetrics {
  totalSpent: number;
  entryCount: number;
  remainingBudget: number;
  budgetUsedPct: number;
  topCategory: string;
}

export interface TaskMetrics {
  totalTasks: number;
  completedCount: number;
  pendingCount: number;
  completionPct: number;
  highPriorityPending: number;
}

export function computeAttendanceMetrics(
  records: AttendanceRecord[],
  threshold = 75
): AttendanceMetrics {
  if (records.length === 0) {
    return { totalStudents: 0, presentToday: 0, averageAttendancePct: 0, belowThresholdCount: 0 };
  }
  const presentToday = records.filter((r) => r.statusToday === 'Present').length;
  const pcts = records.map((r) =>
    r.totalClasses > 0 ? (r.attendedClasses / r.totalClasses) * 100 : 0
  );
  const averageAttendancePct = Math.round(pcts.reduce((a, b) => a + b, 0) / records.length);
  const belowThresholdCount = pcts.filter((p) => p < threshold).length;
  return {
    totalStudents: records.length,
    presentToday,
    averageAttendancePct,
    belowThresholdCount,
  };
}

export function computeExpenseMetrics(
  records: ExpenseRecord[],
  budget = 6000
): ExpenseMetrics {
  const totalSpent = records.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const byCategory: Record<string, number> = {};
  for (const r of records) {
    byCategory[r.category] = (byCategory[r.category] ?? 0) + Number(r.amount || 0);
  }
  const topCategory =
    Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'None';
  const budgetUsedPct = budget > 0 ? Math.round((totalSpent / budget) * 100) : 0;
  return {
    totalSpent,
    entryCount: records.length,
    remainingBudget: budget - totalSpent,
    budgetUsedPct,
    topCategory,
  };
}

export function computeTaskMetrics(records: TaskRecord[]): TaskMetrics {
  const totalTasks = records.length;
  const completedCount = records.filter((r) => r.completed).length;
  const pendingCount = totalTasks - completedCount;
  const completionPct = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;
  const highPriorityPending = records.filter((r) => !r.completed && r.priority === 'High').length;
  return {
    totalTasks,
    completedCount,
    pendingCount,
    completionPct,
    highPriorityPending,
  };
}
