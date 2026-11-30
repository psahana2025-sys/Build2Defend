export type AppTemplateId = 'attendance' | 'expense' | 'tasks';

export type NavSection =
  | 'dashboard'
  | 'voicebuild'
  | 'voicefix'
  | 'jurymirror'
  | 'voiceimprove'
  | 'history';

export type VoiceStatus = 'ready' | 'listening' | 'processing' | 'speaking';

export type LanguageCode = 'en-IN' | 'te-IN' | 'hi-IN';

export type OperationMode = 'demo' | 'ai';

export interface FieldDefinition {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'date';
  required: boolean;
  enabled: boolean;
  options?: string[];
  placeholder?: string;
}

export interface ProjectFeatures {
  showSummaryCards: boolean;
  enableSearch: boolean;
  enableFilter: boolean;
  enableSort: boolean;
  enableCsvExport: boolean;
  enableInlineEdit: boolean;
  requireValidation: boolean;
  allowAddAction: boolean;
  allowDeleteAction: boolean;
  brokenAddButtonBug: boolean;
}

export interface AttendanceRecord {
  id: string;
  name: string;
  rollNo: string;
  department: string;
  attendedClasses: number;
  totalClasses: number;
  statusToday: 'Present' | 'Absent';
  notes?: string;
}

export interface ExpenseRecord {
  id: string;
  title: string;
  amount: number;
  category: 'Food' | 'Travel' | 'Books' | 'Hostel' | 'Other';
  date: string;
  paymentMode: string;
  notes?: string;
}

export interface TaskRecord {
  id: string;
  title: string;
  subject: string;
  priority: 'High' | 'Medium' | 'Low';
  dueDate: string;
  completed: boolean;
  notes?: string;
}

export type AnyProjectRecord = AttendanceRecord | ExpenseRecord | TaskRecord;

export interface FixLogEntry {
  id: string;
  timestamp: string;
  reportedIssue: string;
  detectedCause: string;
  proposedFix: string;
  resultMessage: string;
  verified: boolean;
}

export interface ImprovementLogEntry {
  id: string;
  timestamp: string;
  instruction: string;
  changeSummary: string;
  beforeState: string;
  afterState: string;
}

export interface ProjectConfig {
  id: string;
  name: string;
  description: string;
  template: AppTemplateId;
  createdAt: string;
  updatedAt: string;
  primaryActionLabel: string;
  emptyStateMessage: string;
  targetThreshold: number;
  fields: FieldDefinition[];
  features: ProjectFeatures;
  records: AnyProjectRecord[];
  fixHistory: FixLogEntry[];
  improvementHistory: ImprovementLogEntry[];
}

export interface DiagnosticReport {
  reportedIssue: string;
  detectedCause: string;
  proposedFix: string;
  fixKey:
    | 'repair_add_action'
    | 'enable_validation'
    | 'fix_labels'
    | 'toggle_field'
    | 'update_threshold'
    | 'enable_search'
    | 'unsupported';
  targetFieldKey?: string;
  targetFieldAction?: 'enable' | 'disable' | 'add';
  targetFieldDef?: FieldDefinition;
  targetLabel?: string;
  targetThresholdValue?: number;
  canApply: boolean;
  patchSummary: string;
}

export type JudgePersonaId = 'technical' | 'innovation' | 'skeptical';

export interface JudgePersona {
  id: JudgePersonaId;
  name: string;
  title: string;
  focus: string;
  avatarPath: string;
  rubricDimension: 'Technical' | 'Innovation' | 'Critical Thinking';
}

export interface JudgeQuestion {
  id: string;
  judgeId: JudgePersonaId;
  judgeName: string;
  roleTitle: string;
  question: string;
  focusArea: string;
  rubricDimension: 'Technical' | 'Innovation' | 'Critical Thinking';
}

export interface JudgeEvaluation {
  judgeId: JudgePersonaId;
  judgeName: string;
  question: string;
  answer: string;
  feedback: string;
  score: number;
  rubricDimension: 'Technical' | 'Innovation' | 'Critical Thinking';
}

export interface JudgingReport {
  id: string;
  projectId: string;
  projectName: string;
  completedAt: string;
  technicalScore: number;
  innovationScore: number;
  criticalThinkingScore: number;
  overallScore: number;
  evaluations: JudgeEvaluation[];
  strengths: string[];
  weaknesses: string[];
  recommendedImprovements: string[];
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  module: NavSection;
  action: string;
  detail: string;
}

export interface VoiceDiagnosticEvent {
  id: string;
  time: string;
  event: string;
  detail: string;
  kind: 'info' | 'event' | 'result' | 'error';
}

export interface VoiceDiagnosticsState {
  apiSupport: 'SpeechRecognition' | 'webkitSpeechRecognition' | 'Unsupported';
  selectedLanguage: LanguageCode;
  serviceActive: boolean;
  lastErrorCode: string | null;
  events: VoiceDiagnosticEvent[];
}

