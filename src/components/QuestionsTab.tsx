import { useMemo, useState } from 'react';
import { AlertTriangle, Check, CheckSquare, ClipboardCopy, Square } from 'lucide-react';
import { formatQuestionsMessage, QUESTIONS_CONFIG } from '../engine/briefBuilder';
import type { ClientQuestion } from '../engine/types';

interface QuestionsTabProps {
  questions: ClientQuestion[];
  tone: 'chat' | 'email' | 'formal';
  onChangeTone: (tone: 'chat' | 'email' | 'formal') => void;
  onToggleQuestion: (id: string) => void;
  onUpdateQuestionText: (id: string, text: string) => void;
  onCopyQuestions: () => void;
}

export function QuestionsTab({
  questions,
  tone,
  onChangeTone,
  onToggleQuestion,
  onUpdateQuestionText,
  onCopyQuestions,
}: QuestionsTabProps) {
  const [showOptional, setShowOptional] = useState(true);

  const selectedCount = questions.filter((q) => q.included).length;
  const previewMessage = useMemo(
    () => formatQuestionsMessage(questions, tone),
    [questions, tone]
  );

  if (questions.length === 0) {
    return (
      <div className="paper-card rounded-xl p-8 text-center">
        <div
          className="mx-auto mb-2.5 flex h-9 w-9 items-center justify-center rounded-full"
          style={{ backgroundColor: 'var(--confirmed-bg)', color: 'var(--confirmed-fg)' }}
        >
          <Check className="h-4 w-4" />
        </div>
        <h3 className="text-sm font-semibold">All tracked decisions are confirmed</h3>
        <p className="mt-1 text-xs" style={{ color: 'var(--ink-secondary)' }}>
          Double-check quotes in the Review tab and any Unmatched clauses before quoting.
        </p>
      </div>
    );
  }

  const coreQuestions = questions.filter((q) => q.isCore || q.isContradiction);
  const secondaryQuestions = questions.filter((q) => !q.isCore && !q.isContradiction);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
            Prioritised Client Questions
          </h3>
          <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
            Ordered: Contradictions → Scope → Timeline &amp; Content → Approval → Style.{' '}
            <span className="font-mono-meta font-medium">{selectedCount} selected</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={onCopyQuestions}
          className="focus-ring inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          <ClipboardCopy className="h-3.5 w-3.5" />
          <span>Copy message</span>
        </button>
      </div>

      <section className="paper-card overflow-hidden rounded-xl" aria-label="Question list">
        <ul className="divide-y" style={{ borderColor: 'var(--border)' }}>
          {coreQuestions.map((q) => (
            <li key={q.id} className="flex items-start gap-2.5 px-4 py-3">
              <button
                type="button"
                onClick={() => onToggleQuestion(q.id)}
                className="focus-ring mt-1 shrink-0 rounded"
                aria-label={q.included ? 'Exclude question' : 'Include question'}
              >
                {q.included ? (
                  <CheckSquare className="h-4 w-4" style={{ color: 'var(--confirmed-fg)' }} />
                ) : (
                  <Square className="h-4 w-4" style={{ color: 'var(--ink-muted)' }} />
                )}
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold" style={{ color: 'var(--ink)' }}>
                    {q.decisionLabel}
                  </span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                    style={{
                      backgroundColor:
                        q.reason === 'Contradiction'
                          ? 'var(--missing-bg)'
                          : q.reason === 'Unclear'
                          ? 'var(--unclear-bg)'
                          : 'var(--bg-subtle)',
                      color:
                        q.reason === 'Contradiction'
                          ? 'var(--missing-fg)'
                          : q.reason === 'Unclear'
                          ? 'var(--unclear-fg)'
                          : 'var(--ink-muted)',
                    }}
                  >
                    {q.reason === 'Contradiction' && (
                      <AlertTriangle className="mr-1 inline h-2.5 w-2.5" />
                    )}
                    {q.reason}
                  </span>
                  <span
                    className="font-mono-meta text-[10px]"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    {QUESTIONS_CONFIG.groupLabels[q.group]}
                  </span>
                </div>
                <textarea
                  rows={q.text.length > 85 ? 2 : 1}
                  value={q.text}
                  onChange={(e) => onUpdateQuestionText(q.id, e.target.value)}
                  aria-label={`Question for ${q.decisionLabel}`}
                  className="focus-ring mt-1.5 w-full resize-y rounded-lg border px-2.5 py-1.5 text-sm leading-relaxed"
                  style={{
                    backgroundColor: q.included ? 'var(--surface)' : 'var(--surface-elevated)',
                    borderColor: 'var(--border)',
                    color: q.included ? 'var(--ink)' : 'var(--ink-muted)',
                  }}
                />
              </div>
            </li>
          ))}

          {secondaryQuestions.length > 0 && (
            <li
              className="px-4 py-2"
              style={{ backgroundColor: 'var(--surface-elevated)' }}
            >
              <button
                type="button"
                onClick={() => setShowOptional((v) => !v)}
                className="focus-ring text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--ink-muted)' }}
              >
                {showOptional ? 'Hide' : 'Show'} optional lower-priority questions (
                {secondaryQuestions.length})
              </button>
            </li>
          )}

          {showOptional &&
            secondaryQuestions.map((q) => (
              <li key={q.id} className="flex items-start gap-2.5 px-4 py-3">
                <button
                  type="button"
                  onClick={() => onToggleQuestion(q.id)}
                  className="focus-ring mt-1 shrink-0 rounded"
                  aria-label={q.included ? 'Exclude question' : 'Include question'}
                >
                  {q.included ? (
                    <CheckSquare className="h-4 w-4" style={{ color: 'var(--confirmed-fg)' }} />
                  ) : (
                    <Square className="h-4 w-4" style={{ color: 'var(--ink-muted)' }} />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold" style={{ color: 'var(--ink)' }}>
                      {q.decisionLabel}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                      style={{
                        backgroundColor:
                          q.reason === 'Unclear' ? 'var(--unclear-bg)' : 'var(--bg-subtle)',
                        color:
                          q.reason === 'Unclear' ? 'var(--unclear-fg)' : 'var(--ink-muted)',
                      }}
                    >
                      {q.reason}
                    </span>
                  </div>
                  <textarea
                    rows={q.text.length > 85 ? 2 : 1}
                    value={q.text}
                    onChange={(e) => onUpdateQuestionText(q.id, e.target.value)}
                    aria-label={`Question for ${q.decisionLabel}`}
                    className="focus-ring mt-1.5 w-full resize-y rounded-lg border px-2.5 py-1.5 text-sm leading-relaxed"
                    style={{
                      backgroundColor: q.included ? 'var(--surface)' : 'var(--surface-elevated)',
                      borderColor: 'var(--border)',
                      color: q.included ? 'var(--ink)' : 'var(--ink-muted)',
                    }}
                  />
                </div>
              </li>
            ))}
        </ul>
      </section>

      <section className="paper-card overflow-hidden rounded-xl" aria-label="Outgoing message preview">
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderColor: 'var(--border)',
          }}
        >
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--ink-muted)' }}
          >
            Message Preview (nothing sent automatically)
          </span>

          <div
            className="inline-flex rounded-lg border p-0.5 text-[11px]"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border)',
            }}
          >
            {(['chat', 'email', 'formal'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onChangeTone(t)}
                className="focus-ring rounded-md px-2.5 py-1 font-medium"
                style={{
                  backgroundColor: tone === t ? 'var(--surface)' : 'transparent',
                  color: tone === t ? 'var(--ink)' : 'var(--ink-muted)',
                  boxShadow: tone === t ? 'var(--shadow-sm)' : 'none',
                }}
              >
                {QUESTIONS_CONFIG.templates[t].label}
              </button>
            ))}
          </div>
        </div>

        <pre
          className="whitespace-pre-wrap break-words px-4 py-4 font-sans text-sm leading-relaxed"
          style={{ color: 'var(--ink)' }}
        >
          {previewMessage}
        </pre>
      </section>
    </div>
  );
}
