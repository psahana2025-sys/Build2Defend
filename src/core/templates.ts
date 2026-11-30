import type {
  AppTemplateId,
  AttendanceRecord,
  ExpenseRecord,
  FieldDefinition,
  JudgePersona,
  ProjectConfig,
  TaskRecord,
} from './types';

export const JUDGE_PERSONAS: JudgePersona[] = [
  {
    id: 'technical',
    name: 'Dr. Kavya Rao',
    title: 'Technical Judge · Systems Architect',
    focus: 'Evaluates implementation, data schema, validation, and reliability.',
    avatarPath: '/src/assets/images/judge_technical_avatar_1795962801604.jpg',
    rubricDimension: 'Technical',
  },
  {
    id: 'innovation',
    name: 'Meera Deshmukh',
    title: 'Innovation Judge · Product Strategist',
    focus: 'Evaluates problem relevance, student usability, and practical impact.',
    avatarPath: '/src/assets/images/judge_innovation_avatar_1795962801910.jpg',
    rubricDimension: 'Innovation',
  },
  {
    id: 'skeptical',
    name: 'Vikram Malhotra',
    title: 'Skeptical Judge · Risk & Edge-Case Auditor',
    focus: 'Challenges unsupported claims, missing safeguards, and real-world limits.',
    avatarPath: '/src/assets/images/judge_skeptical_avatar_1795962801830.jpg',
    rubricDimension: 'Critical Thinking',
  },
];

export const SAMPLE_ATTENDANCE_RECORDS: AttendanceRecord[] = [
  {
    id: 'stu-1',
    name: 'Aarav Sharma',
    rollNo: '22CS101',
    department: 'CSE',
    attendedClasses: 38,
    totalClasses: 44,
    statusToday: 'Present',
  },
  {
    id: 'stu-2',
    name: 'Sai Kiran Reddy',
    rollNo: '22CS104',
    department: 'CSE',
    attendedClasses: 31,
    totalClasses: 44,
    statusToday: 'Absent',
  },
  {
    id: 'stu-3',
    name: 'Priya Nair',
    rollNo: '22EC208',
    department: 'ECE',
    attendedClasses: 41,
    totalClasses: 44,
    statusToday: 'Present',
  },
  {
    id: 'stu-4',
    name: 'Karthikeya Varma',
    rollNo: '22IT312',
    department: 'IT',
    attendedClasses: 29,
    totalClasses: 42,
    statusToday: 'Present',
  },
];

export const SAMPLE_EXPENSE_RECORDS: ExpenseRecord[] = [
  {
    id: 'exp-1',
    title: 'Hostel Mess Monthly Fee',
    amount: 3200,
    category: 'Hostel',
    date: '2026-11-02',
    paymentMode: 'UPI',
  },
  {
    id: 'exp-2',
    title: 'Data Structures Reference Book',
    amount: 580,
    category: 'Books',
    date: '2026-11-08',
    paymentMode: 'Card',
  },
  {
    id: 'exp-3',
    title: 'Campus Bus Pass Renewal',
    amount: 650,
    category: 'Travel',
    date: '2026-11-12',
    paymentMode: 'UPI',
  },
  {
    id: 'exp-4',
    title: 'Canteen Lunch & Chai',
    amount: 240,
    category: 'Food',
    date: '2026-11-18',
    paymentMode: 'Cash',
  },
];

export const SAMPLE_TASK_RECORDS: TaskRecord[] = [
  {
    id: 'tsk-1',
    title: 'Submit DBMS Normalization Lab Record',
    subject: 'Database Systems',
    priority: 'High',
    dueDate: '2026-12-02',
    completed: false,
  },
  {
    id: 'tsk-2',
    title: 'Prepare Mini-Project Viva Slides',
    subject: 'Software Engineering',
    priority: 'High',
    dueDate: '2026-12-04',
    completed: true,
  },
  {
    id: 'tsk-3',
    title: 'Practice OS Process Scheduling Numericals',
    subject: 'Operating Systems',
    priority: 'Medium',
    dueDate: '2026-12-06',
    completed: false,
  },
  {
    id: 'tsk-4',
    title: 'Review Computer Networks TCP Notes',
    subject: 'Computer Networks',
    priority: 'Low',
    dueDate: '2026-12-09',
    completed: false,
  },
];

export function getTemplateFields(template: AppTemplateId): FieldDefinition[] {
  if (template === 'attendance') {
    return [
      {
        key: 'name',
        label: 'Student Name',
        type: 'text',
        required: true,
        enabled: true,
        placeholder: 'e.g. Ananya Verma',
      },
      {
        key: 'rollNo',
        label: 'Roll Number',
        type: 'text',
        required: true,
        enabled: true,
        placeholder: 'e.g. 22CS115',
      },
      {
        key: 'department',
        label: 'Department',
        type: 'select',
        required: true,
        enabled: true,
        options: ['CSE', 'ECE', 'IT', 'EEE', 'MECH'],
      },
      {
        key: 'notes',
        label: 'Remarks',
        type: 'text',
        required: false,
        enabled: false,
        placeholder: 'Optional remark',
      },
    ];
  }

  if (template === 'expense') {
    return [
      {
        key: 'title',
        label: 'Expense Name',
        type: 'text',
        required: true,
        enabled: true,
        placeholder: 'e.g. Lab Printouts',
      },
      {
        key: 'amount',
        label: 'Amount (INR)',
        type: 'number',
        required: true,
        enabled: true,
        placeholder: 'e.g. 150',
      },
      {
        key: 'category',
        label: 'Category',
        type: 'select',
        required: true,
        enabled: true,
        options: ['Food', 'Travel', 'Books', 'Hostel', 'Other'],
      },
      {
        key: 'date',
        label: 'Date',
        type: 'date',
        required: true,
        enabled: true,
      },
      {
        key: 'paymentMode',
        label: 'Payment Mode',
        type: 'select',
        required: false,
        enabled: true,
        options: ['UPI', 'Cash', 'Card'],
      },
      {
        key: 'notes',
        label: 'Notes',
        type: 'text',
        required: false,
        enabled: false,
        placeholder: 'Optional expense note',
      },
    ];
  }

  return [
    {
      key: 'title',
      label: 'Task Title',
      type: 'text',
      required: true,
      enabled: true,
      placeholder: 'e.g. Revise Compiler Design',
    },
    {
      key: 'subject',
      label: 'Subject',
      type: 'text',
      required: true,
      enabled: true,
      placeholder: 'e.g. Compiler Design',
    },
    {
      key: 'priority',
      label: 'Priority',
      type: 'select',
      required: true,
      enabled: true,
      options: ['High', 'Medium', 'Low'],
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      type: 'date',
      required: true,
      enabled: true,
    },
    {
      key: 'notes',
      label: 'Notes',
      type: 'text',
      required: false,
      enabled: false,
      placeholder: 'Optional study notes',
    },
  ];
}

export function createTemplateProject(
  template: AppTemplateId,
  overrides?: Partial<ProjectConfig>
): ProjectConfig {
  const now = new Date().toISOString();
  const baseId = `proj-${template}-${Math.random().toString(36).slice(2, 8)}`;

  if (template === 'attendance') {
    return {
      id: baseId,
      name: 'Student Attendance Manager',
      description:
        'Track classroom attendance, mark daily Present/Absent status, and monitor the 75% eligibility threshold.',
      template: 'attendance',
      createdAt: now,
      updatedAt: now,
      primaryActionLabel: 'Add Student',
      emptyStateMessage: 'No students added yet. Use the form above to add the first student.',
      targetThreshold: 75,
      fields: getTemplateFields('attendance'),
      features: {
        showSummaryCards: true,
        enableSearch: false,
        enableFilter: true,
        enableSort: false,
        enableCsvExport: false,
        enableInlineEdit: true,
        requireValidation: true,
        allowAddAction: true,
        allowDeleteAction: true,
        brokenAddButtonBug: false,
      },
      records: structuredClone(SAMPLE_ATTENDANCE_RECORDS),
      fixHistory: [],
      improvementHistory: [],
      ...overrides,
    };
  }

  if (template === 'expense') {
    return {
      id: baseId,
      name: 'Personal Expense Tracker',
      description:
        'Log daily campus, hostel, food, and book expenses in INR with category totals, total spending, and remaining monthly budget.',
      template: 'expense',
      createdAt: now,
      updatedAt: now,
      primaryActionLabel: 'Add Expense',
      emptyStateMessage: 'No expenses logged yet. Add your first expense to track your budget.',
      targetThreshold: 6000,
      fields: getTemplateFields('expense'),
      features: {
        showSummaryCards: true,
        enableSearch: true,
        enableFilter: true,
        enableSort: false,
        enableCsvExport: false,
        enableInlineEdit: true,
        requireValidation: true,
        allowAddAction: true,
        allowDeleteAction: true,
        brokenAddButtonBug: false,
      },
      records: structuredClone(SAMPLE_EXPENSE_RECORDS),
      fixHistory: [],
      improvementHistory: [],
      ...overrides,
    };
  }

  return {
    id: baseId,
    name: 'Student Task Manager',
    description:
      'Organize lab records, viva prep, and semester assignments by subject, priority, and due date.',
    template: 'tasks',
    createdAt: now,
    updatedAt: now,
    primaryActionLabel: 'Add Task',
    emptyStateMessage: 'No tasks scheduled yet. Add your first assignment or study task.',
    targetThreshold: 80,
    fields: getTemplateFields('tasks'),
    features: {
      showSummaryCards: true,
      enableSearch: true,
      enableFilter: true,
      enableSort: false,
      enableCsvExport: false,
      enableInlineEdit: true,
      requireValidation: true,
      allowAddAction: true,
      allowDeleteAction: true,
      brokenAddButtonBug: false,
    },
    records: structuredClone(SAMPLE_TASK_RECORDS),
    fixHistory: [],
    improvementHistory: [],
    ...overrides,
  };
}
