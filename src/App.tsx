import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Hammer,
  Wrench,
  Scale,
  Sparkles,
  History,
  Menu,
  X,
  Plus,
  ShieldCheck,
  Info,
} from 'lucide-react';
import {
  applyVoiceFix,
  applyVoiceImprovement,
  buildJudgeQuestions,
  compileJudgingReport,
  detectTemplateFromPrompt,
  diagnoseVoiceFixIssue,
  evaluateJudgeAnswer,
  parseVoiceBuildRequest,
  simulateBrokenAddBug,
} from './core/engine';
import { createTemplateProject } from './core/templates';
import type {
  ActivityLogEntry,
  AppTemplateId,
  DiagnosticReport,
  JudgeEvaluation,
  JudgingReport,
  LanguageCode,
  NavSection,
  OperationMode,
  ProjectConfig,
  VoiceDiagnosticEvent,
  VoiceDiagnosticsState,
  VoiceStatus,
} from './core/types';
import {
  createSpeechRecognizer,
  getSpeechRecognitionConstructor,
  getSpeechRecognitionSupportDetail,
  isSpeechRecognitionSupported,
  LANGUAGE_OPTIONS,
  speakUtterance,
  stopSpeaking,
} from './utils/speech';
import {
  loadActivityLog,
  loadInitialProjects,
  loadJudgingReports,
  saveActivityLog,
  saveJudgingReports,
  saveProjects,
} from './utils/storage';
import { VoiceStudioBar } from './components/VoiceStudioBar';
import { DashboardView } from './components/DashboardView';
import { VoiceBuildView } from './components/VoiceBuildView';
import { VoiceFixView } from './components/VoiceFixView';
import { JuryMirrorView } from './components/JuryMirrorView';
import { VoiceImproveView } from './components/VoiceImproveView';
import { HistoryView } from './components/HistoryView';

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'voicebuild', label: 'VoiceBuild', icon: Hammer },
  { id: 'voicefix', label: 'VoiceFix', icon: Wrench },
  { id: 'jurymirror', label: 'JuryMirror', icon: Scale },
  { id: 'voiceimprove', label: 'VoiceImprove', icon: Sparkles },
  { id: 'history', label: 'Project History', icon: History },
];

export default function App() {
  const initialData = useMemo(() => loadInitialProjects(), []);
  const [projects, setProjects] = useState<ProjectConfig[]>(initialData.projects);
  const [activeProjectId, setActiveProjectId] = useState<string>(initialData.activeProjectId);
  const [reports, setReports] = useState<JudgingReport[]>(() => loadJudgingReports());
  const [activityLog, setActivityLog] = useState<ActivityLogEntry[]>(() => loadActivityLog());

  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Mode & AI availability
  const [mode, setMode] = useState<OperationMode>('demo');
  const [aiAvailable, setAiAvailable] = useState<boolean>(false);
  const [modeNotice, setModeNotice] = useState<string | null>(null);

  // Voice Studio state
  const speechSupportDetail = getSpeechRecognitionSupportDetail();
  const speechSupported = isSpeechRecognitionSupported();
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('ready');
  const [language, setLanguage] = useState<LanguageCode>('en-IN');
  const [ttsEnabled, setTtsEnabled] = useState<boolean>(true);
  const [recognizedText, setRecognizedText] = useState<string>('');
  const [textInput, setTextInput] = useState<string>('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [lastAssistantReply, setLastAssistantReply] = useState<string | null>(null);
  const [recognitionServiceActive, setRecognitionServiceActive] = useState<boolean>(false);
  const [lastDiagnosticErrorCode, setLastDiagnosticErrorCode] = useState<string | null>(null);
  const [diagnosticEvents, setDiagnosticEvents] = useState<VoiceDiagnosticEvent[]>(() => {
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}.${String(now.getMilliseconds()).padStart(3, '0')}`;
    const support = getSpeechRecognitionSupportDetail();
    return [
      {
        id: `diag-init-${now.getTime()}`,
        time,
        event: 'API check',
        detail:
          support === 'Unsupported'
            ? 'SpeechRecognition API is unsupported in this browser'
            : `SpeechRecognition API supported (${support})`,
        kind: support === 'Unsupported' ? 'error' : 'info',
      },
    ];
  });
  const recognizerRef = useRef<ReturnType<typeof createSpeechRecognizer>>(null);
  const recognitionSessionIdRef = useRef<number>(0);
  const isListeningRef = useRef<boolean>(false);
  const manualStopRef = useRef<boolean>(false);
  const stopSafetyTimerRef = useRef<number | null>(null);
  const handledFinalRef = useRef<boolean>(false);
  const latestTranscriptRef = useRef<string>('');
  const handleVoiceCommandRef = useRef<(cmd: string) => Promise<void>>(async () => {});

  const appendDiagnostic = (
    event: string,
    detail: string,
    kind: VoiceDiagnosticEvent['kind'] = 'event'
  ) => {
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}.${String(now.getMilliseconds()).padStart(3, '0')}`;
    setDiagnosticEvents((prev) => [
      ...prev.slice(-49),
      {
        id: `diag-${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
        time,
        event,
        detail,
        kind,
      },
    ]);
  };

  // VoiceFix state
  const [diagnostic, setDiagnostic] = useState<DiagnosticReport | null>(null);
  const [lastFixResult, setLastFixResult] = useState<{ verified: boolean; message: string } | null>(
    null
  );

  // JuryMirror state
  const [jurySessionActive, setJurySessionActive] = useState(false);
  const [juryStep, setJuryStep] = useState(0);
  const [juryEvaluations, setJuryEvaluations] = useState<JudgeEvaluation[]>([]);
  const [activeJuryReport, setActiveJuryReport] = useState<JudgingReport | null>(null);
  const [juryAnswerDraft, setJuryAnswerDraft] = useState('');
  const [isEvaluatingJury, setIsEvaluatingJury] = useState(false);

  // VoiceImprove state
  const [lastImprovementMessage, setLastImprovementMessage] = useState<string | null>(null);
  const [saveConfirmation, setSaveConfirmation] = useState<string | null>(null);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0],
    [projects, activeProjectId]
  );

  const juryQuestions = useMemo(() => buildJudgeQuestions(activeProject), [activeProject]);

  const latestProjectReport = useMemo(
    () =>
      activeJuryReport?.projectId === activeProject.id
        ? activeJuryReport
        : reports.find((r) => r.projectId === activeProject.id) ?? null,
    [activeJuryReport, reports, activeProject.id]
  );

  useEffect(() => {
    saveProjects(projects, activeProjectId);
  }, [projects, activeProjectId]);

  useEffect(() => {
    saveJudgingReports(reports);
  }, [reports]);

  useEffect(() => {
    saveActivityLog(activityLog);
  }, [activityLog]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeNav]);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        setAiAvailable(Boolean(data?.aiAvailable));
      })
      .catch(() => {
        setAiAvailable(false);
      });
  }, []);

  useEffect(() => {
    return () => {
      recognitionSessionIdRef.current += 1;
      isListeningRef.current = false;
      if (stopSafetyTimerRef.current !== null) {
        window.clearTimeout(stopSafetyTimerRef.current);
      }
      try {
        recognizerRef.current?.abort();
      } catch {
        // Ignore cleanup error
      }
      recognizerRef.current = null;
      stopSpeaking();
    };
  }, []);

  const appendActivity = (module: NavSection, action: string, detail: string) => {
    const entry: ActivityLogEntry = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      module,
      action,
      detail,
    };
    setActivityLog((prev) => [entry, ...prev].slice(0, 50));
  };

  const respondAloud = (text: string) => {
    setLastAssistantReply(text);
    if (!ttsEnabled) {
      setVoiceStatus('ready');
      return;
    }
    const started = speakUtterance(text, language, {
      onStart: () => setVoiceStatus('speaking'),
      onEnd: () => setVoiceStatus('ready'),
    });
    if (!started) {
      setVoiceStatus('ready');
    }
  };

  const updateActiveProject = (updated: ProjectConfig, activityDetail?: string) => {
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    if (activityDetail) {
      appendActivity(activeNav, 'Updated Project', activityDetail);
    }
  };

  const handleSelectTemplate = (template: AppTemplateId) => {
    const created = createTemplateProject(template);
    setProjects((prev) => [created, ...prev]);
    setActiveProjectId(created.id);
    setDiagnostic(null);
    setLastFixResult(null);
    setJurySessionActive(false);
    setActiveJuryReport(null);
    setJuryEvaluations([]);
    setLastImprovementMessage(null);
    setSaveConfirmation(null);
    appendActivity('voicebuild', 'Loaded App', `Started ${created.name}`);
    respondAloud(`Opened ${created.name}.`);
  };

  const handleSaveProject = () => {
    const updated: ProjectConfig = {
      ...activeProject,
      updatedAt: new Date().toISOString(),
    };
    const nextProjects = projects.map((p) => (p.id === updated.id ? updated : p));
    setProjects(nextProjects);
    saveProjects(nextProjects, updated.id);
    appendActivity('voicebuild', 'Saved Project', `Saved ${updated.name}`);
    setSaveConfirmation('Saved to Project History');
    window.setTimeout(() => setSaveConfirmation(null), 3500);
  };

  const handleStartAgain = () => {
    const fresh = createTemplateProject(activeProject.template);
    setProjects((prev) => [fresh, ...prev]);
    setActiveProjectId(fresh.id);
    setRecognizedText('');
    setTextInput('');
    setVoiceError(null);
    setLastAssistantReply(null);
    setDiagnostic(null);
    setLastFixResult(null);
    setLastImprovementMessage(null);
    setSaveConfirmation(null);
    appendActivity('voicebuild', 'Started Fresh', `Reset to new ${fresh.name}`);
  };

  const handleModeSelect = (nextMode: OperationMode) => {
    if (nextMode === 'ai' && !aiAvailable) {
      setMode('demo');
      setModeNotice('AI Mode needs a server API key. Demo Mode is active and ready to use.');
      return;
    }
    setMode(nextMode);
    setModeNotice(null);
  };

  // --- VoiceBuild handler ---
  const executeVoiceBuild = async (prompt: string) => {
    setVoiceStatus('processing');

    if (mode === 'ai' && aiAvailable) {
      try {
        const res = await fetch('/api/ai/build', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, language }),
        });
        const data = await res.json();
        if (res.ok && data?.result) {
          const r = data.result;
          if (r.template === 'unsupported') {
            const msg =
              typeof r.summary === 'string' && r.summary.trim()
                ? r.summary.trim()
                : 'Unsupported request: Build2Defend supports Student Attendance Manager, Personal Expense Tracker, and Student Task Manager.';
            setVoiceError(msg);
            appendActivity('voicebuild', 'Unsupported Command', prompt);
            respondAloud(msg);
            return;
          }
          const tpl: AppTemplateId =
            r.template === 'expense' || r.template === 'tasks' ? r.template : 'attendance';
          const built = createTemplateProject(tpl, {
            name: typeof r.name === 'string' && r.name.trim() ? r.name.trim() : undefined,
            description:
              typeof r.description === 'string' && r.description.trim()
                ? r.description.trim()
                : undefined,
          });
          built.features.enableSearch = Boolean(r.enableSearch);
          built.features.enableFilter = Boolean(r.enableFilter);
          built.features.enableSort = Boolean(r.enableSort);
          built.features.enableCsvExport = Boolean(r.enableCsvExport);
          built.features.showSummaryCards = Boolean(r.showSummaryCards);
          if (r.enableNotesField) {
            built.fields = built.fields.map((f) =>
              f.key === 'notes' ? { ...f, enabled: true } : f
            );
          }
          setProjects((prev) => [built, ...prev]);
          setActiveProjectId(built.id);
          setActiveNav('voicebuild');
          appendActivity('voicebuild', 'AI Build', `Built ${built.name} from prompt`);
          respondAloud(r.summary || `Built ${built.name} using AI Mode.`);
          return;
        }
        setMode('demo');
        setModeNotice(data?.error || 'AI request unavailable; falling back to Demo Mode.');
      } catch {
        setMode('demo');
        setModeNotice('AI endpoint unreachable; falling back to Demo Mode.');
      }
    }

    const result = parseVoiceBuildRequest(prompt, activeProject);
    if (result.action === 'unsupported' || !result.project) {
      setVoiceError(result.summary);
      appendActivity('voicebuild', 'Unsupported Command', prompt);
      respondAloud(result.summary);
      return;
    }

    if (result.action === 'modified') {
      updateActiveProject(result.project);
      appendActivity('voicebuild', 'Modified Project', result.summary);
    } else {
      setProjects((prev) => [result.project!, ...prev]);
      setActiveProjectId(result.project.id);
      setDiagnostic(null);
      setLastFixResult(null);
      setJurySessionActive(false);
      setActiveJuryReport(null);
      setJuryEvaluations([]);
      appendActivity('voicebuild', 'Generated Project', result.summary);
    }
    if (activeNav === 'dashboard' || activeNav === 'history' || activeNav === 'voiceimprove') {
      setActiveNav('voicebuild');
    }
    respondAloud(result.summary);
  };

  // --- VoiceFix handlers ---
  const handleDiagnoseIssue = (issueText: string) => {
    setVoiceStatus('processing');
    const report = diagnoseVoiceFixIssue(issueText, activeProject);
    setDiagnostic(report);
    setLastFixResult(null);
    appendActivity('voicefix', 'Diagnosed Issue', report.reportedIssue);
    respondAloud(
      report.canApply
        ? `${report.detectedCause} Click Apply Fix to update the live app.`
        : report.detectedCause
    );
  };

  const handleApplyFix = () => {
    if (!diagnostic) return;
    const { updatedProject, verified, verificationMessage } = applyVoiceFix(
      activeProject,
      diagnostic
    );
    if (verified) {
      updateActiveProject(updatedProject);
      appendActivity('voicefix', 'Applied Verified Fix', verificationMessage);
    }
    setLastFixResult({ verified, message: verificationMessage });
    respondAloud(verificationMessage);
  };

  const handleSimulateBug = () => {
    const broken = simulateBrokenAddBug(activeProject);
    updateActiveProject(broken);
    const diag = diagnoseVoiceFixIssue(
      `The ${broken.primaryActionLabel.toLowerCase()} button is not working.`,
      broken
    );
    setDiagnostic(diag);
    setLastFixResult(null);
    appendActivity('voicefix', 'Simulated Issue', `Disabled ${broken.primaryActionLabel} handler`);
    respondAloud(
      `Simulated a broken ${broken.primaryActionLabel} button. Review the detected cause and click Apply Fix.`
    );
  };

  // --- JuryMirror handlers ---
  const handleStartJurySession = () => {
    setJurySessionActive(true);
    setJuryStep(0);
    setJuryEvaluations([]);
    setActiveJuryReport(null);
    setJuryAnswerDraft('');
    const firstQ = juryQuestions[0];
    appendActivity('jurymirror', 'Started JuryMirror', `Evaluating ${activeProject.name}`);
    if (firstQ) {
      respondAloud(`${firstQ.judgeName} asks: ${firstQ.question}`);
    }
  };

  const handleSubmitJuryAnswer = async (answerText: string) => {
    const q = juryQuestions[juryStep];
    if (!q) return;
    setIsEvaluatingJury(true);
    setVoiceStatus('processing');

    let evaluation: JudgeEvaluation | null = null;

    if (mode === 'ai' && aiAvailable) {
      try {
        const res = await fetch('/api/ai/judge-evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: q.question,
            answer: answerText,
            judgeName: q.judgeName,
            rubricDimension: q.rubricDimension,
            projectSummary: {
              name: activeProject.name,
              template: activeProject.template,
              recordCount: activeProject.records.length,
              fields: activeProject.fields.filter((f) => f.enabled).map((f) => f.label),
              features: activeProject.features,
            },
          }),
        });
        const data = await res.json();
        if (res.ok && data?.result) {
          evaluation = {
            judgeId: q.judgeId,
            judgeName: q.judgeName,
            question: q.question,
            answer: answerText,
            feedback: data.result.feedback,
            score: Math.max(1, Math.min(10, Number(data.result.score || 6))),
            rubricDimension: q.rubricDimension,
          };
        } else {
          setMode('demo');
          setModeNotice(data?.error || 'AI judge unavailable; using Demo Mode evaluation.');
        }
      } catch {
        setMode('demo');
        setModeNotice('AI endpoint unreachable; using Demo Mode evaluation.');
      }
    }

    if (!evaluation) {
      evaluation = evaluateJudgeAnswer(q, answerText, activeProject);
    }

    setJuryEvaluations((prev) => {
      const copy = [...prev];
      copy[juryStep] = evaluation as JudgeEvaluation;
      return copy;
    });
    setJuryAnswerDraft('');
    setIsEvaluatingJury(false);
    appendActivity(
      'jurymirror',
      `${q.judgeName} Scored ${evaluation.score}/10`,
      evaluation.feedback
    );
    respondAloud(`Score ${evaluation.score} out of 10. ${evaluation.feedback}`);
  };

  const handleNextJudge = () => {
    if (juryStep < juryQuestions.length - 1) {
      const nextStep = juryStep + 1;
      setJuryStep(nextStep);
      setJuryAnswerDraft('');
      const nextQ = juryQuestions[nextStep];
      if (nextQ) {
        respondAloud(`${nextQ.judgeName} asks: ${nextQ.question}`);
      }
    } else {
      const report = compileJudgingReport(juryEvaluations, activeProject);
      setActiveJuryReport(report);
      setJurySessionActive(false);
      setReports((prev) => [report, ...prev]);
      appendActivity(
        'jurymirror',
        'Completed Judging Report',
        `Overall score ${report.overallScore}/10 for ${activeProject.name}`
      );
      respondAloud(
        `Judging complete. Your overall score is ${report.overallScore} out of 10. Top recommendation: ${report.recommendedImprovements[0]}`
      );
    }
  };

  // --- VoiceImprove handlers ---
  const handleApplyImprovement = async (instruction: string) => {
    setVoiceStatus('processing');
    let effectiveInstruction = instruction;

    if (mode === 'ai' && aiAvailable) {
      try {
        const res = await fetch('/api/ai/improve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            instruction,
            projectSummary: {
              name: activeProject.name,
              template: activeProject.template,
              features: activeProject.features,
            },
          }),
        });
        const data = await res.json();
        if (res.ok && data?.result?.featureKey && data.result.featureKey !== 'unsupported') {
          effectiveInstruction = data.result.featureKey;
        }
      } catch {
        setMode('demo');
      }
    }

    const res = applyVoiceImprovement(activeProject, effectiveInstruction);
    if (res.changed) {
      updateActiveProject(res.updatedProject);
      setLastImprovementMessage(res.changeSummary);
      appendActivity('voiceimprove', 'Applied Improvement', res.changeSummary);
    } else {
      setLastImprovementMessage(res.changeSummary);
    }
    respondAloud(res.changeSummary);
  };

  // --- Unified Voice/Text Command Dispatcher ---
  const handleVoiceCommand = async (rawCommand: string) => {
    const command = rawCommand.trim();
    if (!command) return;
    setRecognizedText(command);
    setTextInput('');
    setVoiceError(null);

    if (activeNav === 'voicefix') {
      handleDiagnoseIssue(command);
      return;
    }

    if (activeNav === 'jurymirror') {
      if (!jurySessionActive && !activeJuryReport) {
        handleStartJurySession();
        return;
      }
      if (jurySessionActive && !juryEvaluations[juryStep]) {
        setJuryAnswerDraft(command);
        await handleSubmitJuryAnswer(command);
        return;
      }
    }

    if (activeNav === 'voiceimprove') {
      const wantsNewProject =
        /\b(build|create|make|generate|new)\b/i.test(command) &&
        detectTemplateFromPrompt(command) !== null;
      if (!wantsNewProject) {
        await handleApplyImprovement(command);
        return;
      }
    }

    await executeVoiceBuild(command);
  };

  handleVoiceCommandRef.current = handleVoiceCommand;

  const handleStartListening = () => {
    if (isListeningRef.current) {
      return;
    }

    setVoiceError(null);
    setLastDiagnosticErrorCode(null);
    stopSpeaking();

    const support = getSpeechRecognitionSupportDetail();
    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor || support === 'Unsupported') {
      appendDiagnostic('API check', 'SpeechRecognition API is unsupported in this browser', 'error');
      setLastDiagnosticErrorCode('unsupported');
      setRecognitionServiceActive(false);
      setVoiceError(
        'SpeechRecognition is not supported in this browser [code: unsupported]. Please use Chrome or Edge, or use the text input box above.'
      );
      setVoiceStatus('ready');
      return;
    }

    appendDiagnostic('API check', `SpeechRecognition API supported (${support}), lang=${language}`, 'info');

    if (stopSafetyTimerRef.current !== null) {
      window.clearTimeout(stopSafetyTimerRef.current);
      stopSafetyTimerRef.current = null;
    }

    const sessionId = recognitionSessionIdRef.current + 1;
    recognitionSessionIdRef.current = sessionId;
    manualStopRef.current = false;
    handledFinalRef.current = false;
    latestTranscriptRef.current = '';

    const recognizer = createSpeechRecognizer({
      lang: language,
      onDiagnostic: (event, detail, kind) => {
        if (sessionId !== recognitionSessionIdRef.current) return;
        appendDiagnostic(event, detail, kind);
      },
      onStart: () => {
        if (sessionId !== recognitionSessionIdRef.current) return;
        isListeningRef.current = true;
        setRecognitionServiceActive(true);
        setVoiceStatus('listening');
      },
      onTranscript: (transcript, isFinal) => {
        if (sessionId !== recognitionSessionIdRef.current) return;
        if (transcript) {
          latestTranscriptRef.current = transcript;
          setRecognizedText(transcript);
          if (activeNav === 'jurymirror' && jurySessionActive && !juryEvaluations[juryStep]) {
            setJuryAnswerDraft(transcript);
          } else {
            setTextInput(transcript);
          }
        }
        if (isFinal && transcript.trim() && !handledFinalRef.current) {
          handledFinalRef.current = true;
          isListeningRef.current = false;
          void handleVoiceCommandRef.current(transcript);
        }
      },
      onError: (code, friendlyMsg) => {
        if (sessionId !== recognitionSessionIdRef.current) return;
        isListeningRef.current = false;
        setRecognitionServiceActive(false);
        recognizerRef.current = null;
        latestTranscriptRef.current = '';
        if (stopSafetyTimerRef.current !== null) {
          window.clearTimeout(stopSafetyTimerRef.current);
          stopSafetyTimerRef.current = null;
        }
        setLastDiagnosticErrorCode(code);
        if (!(code === 'aborted' && manualStopRef.current)) {
          setVoiceError(friendlyMsg);
        }
        setVoiceStatus('ready');
      },
      onEnd: () => {
        if (sessionId !== recognitionSessionIdRef.current) return;
        isListeningRef.current = false;
        setRecognitionServiceActive(false);
        recognizerRef.current = null;
        if (stopSafetyTimerRef.current !== null) {
          window.clearTimeout(stopSafetyTimerRef.current);
          stopSafetyTimerRef.current = null;
        }
        const pending = latestTranscriptRef.current.trim();
        if (!handledFinalRef.current && pending) {
          handledFinalRef.current = true;
          void handleVoiceCommandRef.current(pending);
        } else {
          setVoiceStatus((curr) => (curr === 'listening' ? 'ready' : curr));
        }
      },
    });

    if (!recognizer) {
      appendDiagnostic('Error event', 'code=init-failed (Unable to create recognition instance)', 'error');
      setLastDiagnosticErrorCode('init-failed');
      setRecognitionServiceActive(false);
      setVoiceError('Unable to initialize speech recognition [code: init-failed]. Please use the text input box above.');
      setVoiceStatus('ready');
      return;
    }

    recognizerRef.current = recognizer;
    try {
      isListeningRef.current = true;
      setVoiceStatus('listening');
      recognizer.start();
    } catch (err) {
      isListeningRef.current = false;
      setRecognitionServiceActive(false);
      recognizerRef.current = null;
      const code = err instanceof DOMException && err.name ? err.name : 'start-error';
      const msg = err instanceof Error && err.message ? err.message : 'Unable to start speech recognition';
      appendDiagnostic('Error event', `code=${code} (${msg})`, 'error');
      setLastDiagnosticErrorCode(code);
      setVoiceError(
        `Microphone could not start [code: ${code}] (${msg}). Check permissions or use the text input above.`
      );
      setVoiceStatus('ready');
    }
  };

  const handleStopListening = () => {
    const activeRecognizer = recognizerRef.current;
    const sessionId = recognitionSessionIdRef.current;
    manualStopRef.current = true;

    if (!activeRecognizer) {
      isListeningRef.current = false;
      setRecognitionServiceActive(false);
      setVoiceStatus('ready');
      return;
    }

    try {
      activeRecognizer.stop();
    } catch (err) {
      isListeningRef.current = false;
      setRecognitionServiceActive(false);
      recognizerRef.current = null;
      const code = err instanceof DOMException && err.name ? err.name : 'stop-error';
      const msg = err instanceof Error && err.message ? err.message : 'Unable to stop recognition';
      appendDiagnostic('Error event', `code=${code} (${msg})`, 'error');
      setLastDiagnosticErrorCode(code);
      setVoiceError(`Could not stop speech recognition cleanly [code: ${code}] (${msg}).`);
      setVoiceStatus('ready');
      return;
    }

    // Ensure UI recovers to Ready if browser omits onend after stop()
    if (stopSafetyTimerRef.current !== null) {
      window.clearTimeout(stopSafetyTimerRef.current);
    }
    stopSafetyTimerRef.current = window.setTimeout(() => {
      if (sessionId !== recognitionSessionIdRef.current) return;
      if (isListeningRef.current) {
        isListeningRef.current = false;
        setRecognitionServiceActive(false);
        recognizerRef.current = null;
        const pending = latestTranscriptRef.current.trim();
        if (!handledFinalRef.current && pending) {
          handledFinalRef.current = true;
          void handleVoiceCommandRef.current(pending);
        } else {
          setVoiceStatus('ready');
        }
      }
    }, 600);
  };

  const studioConfig = useMemo(() => {
    const langSample =
      LANGUAGE_OPTIONS.find((l) => l.code === language)?.samplePrompt ??
      LANGUAGE_OPTIONS[0].samplePrompt;

    if (activeNav === 'voicebuild') {
      return {
        heading: 'What do you want to build?',
        hint: 'Press the microphone button and describe your student app in simple words.',
        placeholder:
          'e.g. "Build a personal expense tracker with monthly budget"',
        prompts: [] as string[],
      };
    }
    if (activeNav === 'voicefix') {
      return {
        heading: 'Tell me what is not working.',
        hint: 'Explain what went wrong and I will find the problem and fix it.',
        placeholder: 'e.g. "The add student button is not working."',
        prompts: [] as string[],
      };
    }
    if (activeNav === 'jurymirror') {
      return {
        heading: 'Practise your project presentation.',
        hint: jurySessionActive
          ? 'Tap the microphone button to speak your answer to the judge.'
          : 'Click Start Judging Session below to practise with 3 hackathon judges.',
        placeholder: jurySessionActive
          ? 'Speak or type your answer...'
          : 'Speak a request or click Start Judging Session below...',
        prompts: [] as string[],
      };
    }
    if (activeNav === 'voiceimprove') {
      return {
        heading: 'Tell me what you want to improve.',
        hint: 'Speak a change like adding a search bar, sorting, or CSV download.',
        placeholder: 'e.g. "Add a search feature to the list."',
        prompts: [] as string[],
      };
    }
    return {
      heading: 'What would you like to do today?',
      hint: 'Speak to build an app, fix an issue, or add a new feature.',
      placeholder:
        'e.g. "Build an attendance app" or "Create a personal expense tracker"',
      prompts:
        language === 'en-IN'
          ? [
              'Build a student attendance app',
              'Create a personal expense tracker',
              'Create a student task manager',
            ]
          : [
              langSample,
              'Create a personal expense tracker',
              'Create a student task manager',
            ],
    };
  }, [activeNav, language, jurySessionActive]);

  const currentNavTitle =
    NAV_ITEMS.find((n) => n.id === activeNav)?.label ?? 'Dashboard';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Compact Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-56 lg:shrink-0 lg:flex-col border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 font-display text-xs font-bold text-white">
            B2D
          </div>
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Build2Defend
          </span>
        </div>

        <nav aria-label="Primary Navigation" className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4 text-xs">
          <div className="text-slate-500">Current Project</div>
          <div className="mt-0.5 truncate font-semibold text-slate-900">{activeProject.name}</div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-64 flex-col border-r border-slate-200 bg-white shadow-lg">
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
              <span className="font-display text-base font-bold text-slate-900">Build2Defend</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label="Mobile Navigation" className="space-y-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      active
                        ? 'bg-indigo-50 text-indigo-700 font-semibold'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Simple Top Header */}
        <header className="flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate font-display text-lg font-bold text-slate-900">
              {currentNavTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              role="group"
              aria-label="Operation mode"
              className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1"
            >
              <button
                type="button"
                onClick={() => handleModeSelect('demo')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  mode === 'demo'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Demo Mode
              </button>
              <button
                type="button"
                onClick={() => handleModeSelect('ai')}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  mode === 'ai'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                AI Mode
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveNav('voicebuild');
                handleSelectTemplate('attendance');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New App</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 p-4 sm:p-6">
          {/* Quiet Mode Info / Mobile Mode Switch */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-600 shrink-0" aria-hidden="true" />
              <span>
                {mode === 'demo'
                  ? 'Demo Mode is active (works without any API key)'
                  : 'AI Mode is active'}
              </span>
            </div>
            <div className="inline-flex sm:hidden items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => handleModeSelect('demo')}
                className={`rounded px-2 py-1 text-xs font-medium ${
                  mode === 'demo' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600'
                }`}
              >
                Demo
              </button>
              <button
                type="button"
                onClick={() => handleModeSelect('ai')}
                className={`rounded px-2 py-1 text-xs font-medium ${
                  mode === 'ai' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600'
                }`}
              >
                AI
              </button>
            </div>
          </div>

          {modeNotice && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs text-indigo-900"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
              <span>{modeNotice}</span>
            </div>
          )}

          {/* Voice Assistant (shown on Dashboard and all 4 voice modules) */}
          {activeNav !== 'history' && (
            <VoiceStudioBar
              voiceStatus={voiceStatus}
              language={language}
              onLanguageChange={setLanguage}
              speechSupported={speechSupported}
              ttsEnabled={ttsEnabled}
              onToggleTts={() => {
                if (ttsEnabled) stopSpeaking();
                setTtsEnabled((prev) => !prev);
              }}
              recognizedText={recognizedText}
              textInput={textInput}
              onTextInputChange={setTextInput}
              onStartListening={handleStartListening}
              onStopListening={handleStopListening}
              onSubmitCommand={(cmd) => {
                void handleVoiceCommand(cmd);
              }}
              voiceError={voiceError}
              lastAssistantReply={lastAssistantReply}
              heading={studioConfig.heading}
              contextHint={studioConfig.hint}
              placeholder={studioConfig.placeholder}
              quickPrompts={studioConfig.prompts}
            />
          )}

          {/* Active Module View */}
          {activeNav === 'dashboard' && (
            <DashboardView
              activeProject={activeProject}
              recentProjects={projects}
              onNavigate={setActiveNav}
              onOpenProject={(id) => {
                setActiveProjectId(id);
                setActiveNav('voicebuild');
              }}
            />
          )}

          {activeNav === 'voicebuild' && (
            <VoiceBuildView
              project={activeProject}
              onSelectTemplate={handleSelectTemplate}
              onUpdateProject={updateActiveProject}
              onSaveProject={handleSaveProject}
              onStartAgain={handleStartAgain}
              saveConfirmation={saveConfirmation}
              diagnostics={{
                apiSupport: speechSupportDetail,
                selectedLanguage: language,
                serviceActive: recognitionServiceActive,
                lastErrorCode: lastDiagnosticErrorCode,
                events: diagnosticEvents,
              }}
              onClearDiagnostics={() => setDiagnosticEvents([])}
            />
          )}

          {activeNav === 'voicefix' && (
            <VoiceFixView
              project={activeProject}
              diagnostic={diagnostic}
              lastFixResult={lastFixResult}
              onDiagnoseText={handleDiagnoseIssue}
              onApplyDiagnosticFix={handleApplyFix}
              onSimulateBug={handleSimulateBug}
              onUpdateProject={updateActiveProject}
            />
          )}

          {activeNav === 'jurymirror' && (
            <JuryMirrorView
              project={activeProject}
              questions={juryQuestions}
              sessionActive={jurySessionActive}
              currentStep={juryStep}
              evaluations={juryEvaluations}
              activeReport={activeJuryReport}
              answerDraft={juryAnswerDraft}
              isEvaluating={isEvaluatingJury}
              onAnswerDraftChange={setJuryAnswerDraft}
              onStartSession={handleStartJurySession}
              onSubmitAnswer={(ans) => {
                void handleSubmitJuryAnswer(ans);
              }}
              onNextJudge={handleNextJudge}
              onSendToImprove={(instruction) => {
                setActiveNav('voiceimprove');
                void handleApplyImprovement(instruction);
              }}
            />
          )}

          {activeNav === 'voiceimprove' && (
            <VoiceImproveView
              project={activeProject}
              latestReport={latestProjectReport}
              lastImprovementMessage={lastImprovementMessage}
              onApplyImprovementText={(inst) => {
                void handleApplyImprovement(inst);
              }}
              onUpdateProject={updateActiveProject}
            />
          )}

          {activeNav === 'history' && (
            <HistoryView
              projects={projects}
              activeProjectId={activeProject.id}
              reports={reports}
              activityLog={activityLog}
              onSelectProject={(id) => {
                setActiveProjectId(id);
                setActiveNav('voicebuild');
              }}
              onDuplicateProject={(id) => {
                const source = projects.find((p) => p.id === id);
                if (!source) return;
                const cloned: ProjectConfig = {
                  ...structuredClone(source),
                  id: `proj-clone-${Date.now()}`,
                  name: `${source.name} (Copy)`,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                };
                setProjects((prev) => [cloned, ...prev]);
                setActiveProjectId(cloned.id);
                appendActivity('history', 'Copied Project', cloned.name);
              }}
              onDeleteProject={(id) => {
                if (projects.length <= 1) return;
                const remaining = projects.filter((p) => p.id !== id);
                setProjects(remaining);
                if (activeProjectId === id && remaining[0]) {
                  setActiveProjectId(remaining[0].id);
                }
                appendActivity('history', 'Deleted Project', 'Removed saved project');
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
