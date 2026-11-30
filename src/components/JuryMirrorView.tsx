import React, { useState } from 'react';
import { Play, ArrowRight, RotateCcw, CheckCircle2, AlertCircle, Send, Sparkles } from 'lucide-react';
import { JUDGE_PERSONAS } from '../core/templates';
import type {
  JudgeEvaluation,
  JudgeQuestion,
  JudgingReport,
  ProjectConfig,
} from '../core/types';

interface JuryMirrorViewProps {
  project: ProjectConfig;
  questions: JudgeQuestion[];
  sessionActive: boolean;
  currentStep: number;
  evaluations: JudgeEvaluation[];
  activeReport: JudgingReport | null;
  answerDraft: string;
  isEvaluating: boolean;
  onAnswerDraftChange: (val: string) => void;
  onStartSession: () => void;
  onSubmitAnswer: (answerText: string) => void;
  onNextJudge: () => void;
  onSendToImprove: (instruction: string) => void;
}

const SIMPLE_JUDGE_LABELS: Record<
  'technical' | 'innovation' | 'skeptical',
  { title: string; subtitle: string }
> = {
  technical: {
    title: 'Technical Judge',
    subtitle: 'Checks how your app works',
  },
  innovation: {
    title: 'Innovation Judge',
    subtitle: 'Checks how useful your idea is',
  },
  skeptical: {
    title: 'Critical Judge',
    subtitle: 'Asks tough questions about weak spots',
  },
};

export const JuryMirrorView: React.FC<JuryMirrorViewProps> = ({
  project,
  questions,
  sessionActive,
  currentStep,
  evaluations,
  activeReport,
  answerDraft,
  isEvaluating,
  onAnswerDraftChange,
  onStartSession,
  onSubmitAnswer,
  onNextJudge,
  onSendToImprove,
}) => {
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const currentQuestion = questions[currentStep];
  const currentEvaluation = evaluations[currentStep];

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!answerDraft.trim() || isEvaluating) return;
    onSubmitAnswer(answerDraft.trim());
  };

  return (
    <div className="space-y-6">
      {/* Three Judges + Simple Start Button */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Your 3 Practice Judges for {project.name}
            </h3>
            <p className="text-xs text-slate-500">
              Each judge asks one question. Speak your answer or type it below.
            </p>
          </div>

          <button
            type="button"
            onClick={onStartSession}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 hover:bg-indigo-700"
          >
            {sessionActive || activeReport ? (
              <>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Practise Again</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Start Judging Session</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {JUDGE_PERSONAS.map((persona, idx) => {
            const isCurrent = sessionActive && !activeReport && currentStep === idx;
            const evalDone = evaluations.find((ev) => ev.judgeId === persona.id);
            const simple = SIMPLE_JUDGE_LABELS[persona.id];
            return (
              <div
                key={persona.id}
                className={`rounded-xl border p-4 transition-colors ${
                  isCurrent
                    ? 'border-indigo-400 bg-indigo-50/50'
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  {imgErrors[persona.id] ? (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-indigo-50 font-display text-sm font-bold text-indigo-700">
                      {simple.title.slice(0, 2)}
                    </div>
                  ) : (
                    <img
                      src={persona.avatarPath}
                      alt={simple.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setImgErrors((prev) => ({ ...prev, [persona.id]: true }))
                      }
                      className="h-11 w-11 shrink-0 rounded-xl border border-slate-200 object-cover"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-bold text-slate-900">
                      {simple.title}
                    </div>
                    <div className="truncate text-xs text-slate-500">{persona.name}</div>
                  </div>
                </div>
                <p className="mt-2.5 text-xs text-slate-600">{simple.subtitle}</p>
                <div className="mt-3 flex items-center justify-between border-t border-slate-200/80 pt-2 text-xs">
                  <span className={isCurrent ? 'font-semibold text-indigo-700' : 'text-slate-500'}>
                    {isCurrent ? 'Asking now' : evalDone ? 'Done' : 'Waiting'}
                  </span>
                  {evalDone && (
                    <span className="font-mono font-bold text-emerald-700 tabular-nums">
                      {evalDone.score}/10
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* One Question at a Time */}
      {sessionActive && !activeReport && currentQuestion && (
        <section
          data-testid="jurymirror-active-question"
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
        >
          <div className="text-xs font-semibold text-indigo-600">
            Question {currentStep + 1} of {questions.length} ·{' '}
            {SIMPLE_JUDGE_LABELS[currentQuestion.judgeId].title}
          </div>

          <h3 className="mt-2 font-display text-lg font-bold leading-snug text-slate-900">
            “{currentQuestion.question}”
          </h3>

          {!currentEvaluation ? (
            <form onSubmit={handleFormSubmit} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="jury-answer-input"
                  className="block text-xs font-medium text-slate-600"
                >
                  Your Answer (use the microphone button above to speak, or type here)
                </label>
                <textarea
                  id="jury-answer-input"
                  rows={3}
                  value={answerDraft}
                  onChange={(e) => onAnswerDraftChange(e.target.value)}
                  placeholder="Explain your answer in simple words..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!answerDraft.trim() || isEvaluating}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 hover:bg-indigo-700 disabled:opacity-40"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>{isEvaluating ? 'Checking...' : 'Submit Answer'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <div className="text-xs font-medium text-slate-500">Your Answer</div>
                <p className="mt-1 text-sm text-slate-900">{currentEvaluation.answer}</p>
              </div>
              <div className="border-t border-slate-200 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-indigo-700">
                    {SIMPLE_JUDGE_LABELS[currentQuestion.judgeId].title} Feedback
                  </span>
                  <span className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                    Score: {currentEvaluation.score}/10
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-800">{currentEvaluation.feedback}</p>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={onNextJudge}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 hover:bg-indigo-700"
                >
                  <span>
                    {currentStep < questions.length - 1 ? 'Next Question' : 'See Final Score'}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* End Summary: Simple Score, Strengths, and Areas to Improve */}
      {activeReport && (
        <section
          data-testid="jurymirror-final-report"
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm"
        >
          <div className="flex flex-col gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">{activeReport.projectName}</div>
              <h3 className="mt-0.5 font-display text-lg font-bold text-slate-900">
                Your Practice Score
              </h3>
            </div>
            <div className="font-mono text-3xl font-bold text-indigo-600 tabular-nums">
              {activeReport.overallScore} / 10
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Strengths</span>
              </div>
              <ul className="mt-2.5 space-y-1.5 text-sm text-slate-800">
                {activeReport.strengths.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
              <div className="flex items-center gap-1.5 text-sm font-bold text-amber-900">
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
                <span>Areas to improve</span>
              </div>
              <ul className="mt-2.5 space-y-2 text-sm text-slate-800">
                {activeReport.weaknesses.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>

              {activeReport.recommendedImprovements.length > 0 && (
                <div className="mt-4 border-t border-amber-200/80 pt-3">
                  <div className="text-xs font-semibold text-slate-700">Quick fixes you can apply:</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activeReport.recommendedImprovements.map((imp, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => onSendToImprove(imp)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{imp}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
