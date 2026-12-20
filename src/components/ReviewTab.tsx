import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  MinusCircle,
  Quote,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { QUESTIONS_CONFIG } from '../engine/briefBuilder';
import type { DecisionLabel, DecisionResult } from '../engine/types';

interface ReviewTabProps {
  decisions: DecisionResult[];
  selectedDecisionId: string | null;
  onHighlightSpan: (start: number, end: number) => void;
  onOverrideDecision: (
    decisionId: string,
    newStatus: DecisionLabel,
    note: string,
    quote?: string
  ) => void;
  onResetOverride: (decisionId: string) => void;
}

type FilterMode = 'all' | 'Confirmed' | 'Unclear' | 'Missing' | 'vague';
type SortMode = 'attention' | 'section';

function StatusBadge({ status }: { status: DecisionLabel }) {
  const styles =
    status === 'Confirmed'
      ? {
          bg: 'var(--confirmed-bg)',
          border: 'var(--confirmed-border)',
          fg: 'var(--confirmed-fg)',
          Icon: CheckCircle2,
        }
      : status === 'Unclear'
      ? {
          bg: 'var(--unclear-bg)',
          border: 'var(--unclear-border)',
          fg: 'var(--unclear-fg)',
          Icon: HelpCircle,
        }
      : {
          bg: 'var(--missing-bg)',
          border: 'var(--missing-border)',
          fg: 'var(--missing-fg)',
          Icon: MinusCircle,
        };
  const Icon = styles.Icon;
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold"
      style={{
        backgroundColor: styles.bg,
        borderColor: styles.border,
        color: styles.fg,
      }}
    >
      <Icon className="h-3.5 w-3.5" />
      <span>{status}</span>
    </span>
  );
}

export function ReviewTab({
  decisions,
  selectedDecisionId,
  onHighlightSpan,
  onOverrideDecision,
  onResetOverride,
}: ReviewTabProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [sortMode, setSortMode] = useState<SortMode>('attention');
  const [expandedTraces, setExpandedTraces] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<DecisionLabel>('Unclear');
  const [draftNote, setDraftNote] = useState('');
  const [draftQuote, setDraftQuote] = useState('');
  const [overrideError, setOverrideError] = useState<string | null>(null);

  const toggleTrace = (id: string) => {
    setExpandedTraces((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openEditor = (d: DecisionResult) => {
    setEditingId(d.id);
    setDraftStatus(d.status);
    setDraftNote(d.overrideNote ?? '');
    setDraftQuote(d.quotes[0]?.text ?? '');
    setOverrideError(null);
  };

  const submitOverride = (d: DecisionResult) => {
    const trimmedNote = draftNote.trim();
    const trimmedQuote = draftQuote.trim();
    if (draftStatus === 'Confirmed' && trimmedQuote.length === 0 && d.quotes.length === 0) {
      setOverrideError('To mark Confirmed manually, cite a client quote or client confirmation.');
      return;
    }
    onOverrideDecision(d.id, draftStatus, trimmedNote, trimmedQuote || undefined);
    setEditingId(null);
    setOverrideError(null);
  };

  const filtered = decisions.filter((d) => {
    if (filter === 'all') return true;
    if (filter === 'vague') return d.vagueTerms.length > 0;
    return d.status === filter;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortMode === 'attention') {
      const rank = (d: DecisionResult) => {
        if (d.contradiction) return 0;
        if (d.status === 'Unclear') return 1;
        if (d.status === 'Missing') return 2;
        return 3;
      };
      const r = rank(a) - rank(b);
      return r !== 0 ? r : a.priority - b.priority;
    }
    const gA = QUESTIONS_CONFIG.groupOrder.indexOf(a.group);
    const gB = QUESTIONS_CONFIG.groupOrder.indexOf(b.group);
    return gA !== gB ? gA - gB : a.priority - b.priority;
  });

  const filterChips: Array<{ id: FilterMode; label: string; count: number }> = [
    { id: 'all', label: 'All', count: decisions.length },
    {
      id: 'Confirmed',
      label: 'Confirmed',
      count: decisions.filter((d) => d.status === 'Confirmed').length,
    },
    {
      id: 'Unclear',
      label: 'Unclear',
      count: decisions.filter((d) => d.status === 'Unclear').length,
    },
    {
      id: 'Missing',
      label: 'Missing',
      count: decisions.filter((d) => d.status === 'Missing').length,
    },
    {
      id: 'vague',
      label: 'Has vague term',
      count: decisions.filter((d) => d.vagueTerms.length > 0).length,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter decisions">
          {filterChips.map((chip) => {
            const active = filter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className="focus-ring inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'var(--surface)',
                  borderColor: active ? 'var(--accent)' : 'var(--border)',
                  color: active ? 'var(--accent-fg)' : 'var(--ink-secondary)',
                }}
              >
                <span>{chip.label}</span>
                <span className="font-mono-meta text-[11px] opacity-80">{chip.count}</span>
              </button>
            );
          })}
        </div>

        <div
          className="inline-flex rounded-lg border p-0.5 text-xs"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border)',
          }}
        >
          <button
            type="button"
            onClick={() => setSortMode('attention')}
            className="focus-ring rounded-md px-2.5 py-1 font-medium transition-colors"
            style={{
              backgroundColor: sortMode === 'attention' ? 'var(--surface)' : 'transparent',
              color: sortMode === 'attention' ? 'var(--ink)' : 'var(--ink-muted)',
              boxShadow: sortMode === 'attention' ? 'var(--shadow-sm)' : 'none',
            }}
          >
            Attention first
          </button>
          <button
            type="button"
            onClick={() => setSortMode('section')}
            className="focus-ring rounded-md px-2.5 py-1 font-medium transition-colors"
            style={{
              backgroundColor: sortMode === 'section' ? 'var(--surface)' : 'transparent',
              color: sortMode === 'section' ? 'var(--ink)' : 'var(--ink-muted)',
              boxShadow: sortMode === 'section' ? 'var(--shadow-sm)' : 'none',
            }}
          >
            By section
          </button>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div
          className="paper-card rounded-xl p-8 text-center text-sm"
          style={{ color: 'var(--ink-muted)' }}
        >
          No decisions match the selected filter.
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map((d) => {
            const isExpanded = expandedTraces.has(d.id);
            const isSelected = selectedDecisionId === d.id;
            const isEditing = editingId === d.id;

            return (
              <article
                key={d.id}
                id={`decision-${d.id}`}
                className={`paper-card rounded-xl p-4 transition-all ${
                  isSelected ? 'highlight-flash' : ''
                }`}
                style={{
                  borderColor: d.contradiction
                    ? 'var(--missing-fg)'
                    : isSelected
                    ? 'var(--ink)'
                    : 'var(--border)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
                        {d.label}
                      </h3>
                      <StatusBadge status={d.status} />
                      <span
                        className="font-mono-meta rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--ink-muted)',
                        }}
                      >
                        {QUESTIONS_CONFIG.groupLabels[d.group]}
                      </span>
                      {d.source === 'user_override' && (
                        <span
                          className="rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-strong)',
                            color: 'var(--ink)',
                          }}
                        >
                          User override
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                      {d.explanation}
                    </p>
                    {d.overrideNote && (
                      <p className="mt-1 text-xs italic" style={{ color: 'var(--ink-muted)' }}>
                        Reviewer note: {d.overrideNote}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {d.source === 'user_override' && (
                      <button
                        type="button"
                        onClick={() => onResetOverride(d.id)}
                        className="focus-ring inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium"
                        style={{
                          borderColor: 'var(--border)',
                          color: 'var(--ink-muted)',
                        }}
                        title="Revert to rule label"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Revert</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditingId(null) : openEditor(d))}
                      className="focus-ring inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors"
                      style={{
                        backgroundColor: isEditing ? 'var(--bg-subtle)' : 'var(--surface)',
                        borderColor: 'var(--border)',
                        color: 'var(--ink-secondary)',
                      }}
                    >
                      <SlidersHorizontal className="h-3 w-3" />
                      <span>Adjust</span>
                    </button>
                  </div>
                </div>

                {d.contradiction && (
                  <div
                    className="mt-3 rounded-lg border p-3 text-xs"
                    style={{
                      backgroundColor: 'var(--missing-bg)',
                      borderColor: 'var(--missing-border)',
                      color: 'var(--missing-fg)',
                    }}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>Contradiction detected — do not guess</span>
                    </div>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() =>
                          onHighlightSpan(
                            d.contradiction!.affirmativeQuote.start,
                            d.contradiction!.affirmativeQuote.end
                          )
                        }
                        className="focus-ring rounded-md border p-2 text-left"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--missing-border)',
                          color: 'var(--ink)',
                        }}
                      >
                        <span className="font-mono-meta block text-[10px] uppercase" style={{ color: 'var(--confirmed-fg)' }}>
                          Earlier statement
                        </span>
                        <span className="mt-0.5 block">
                          “{d.contradiction.affirmativeQuote.clauseText}”
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onHighlightSpan(
                            d.contradiction!.conflictingQuote.start,
                            d.contradiction!.conflictingQuote.end
                          )
                        }
                        className="focus-ring rounded-md border p-2 text-left"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--missing-border)',
                          color: 'var(--ink)',
                        }}
                      >
                        <span className="font-mono-meta block text-[10px] uppercase" style={{ color: 'var(--missing-fg)' }}>
                          Conflicting statement
                        </span>
                        <span className="mt-0.5 block">
                          “{d.contradiction.conflictingQuote.clauseText}”
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {d.quotes.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {d.quotes.map((q, idx) => {
                      const canJump = q.start >= 0 && q.end > q.start;
                      return (
                        <button
                          key={`${q.ruleId}-${q.start}-${idx}`}
                          type="button"
                          onClick={() => (canJump ? onHighlightSpan(q.start, q.end) : undefined)}
                          disabled={!canJump}
                          className="focus-ring inline-flex max-w-full items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors"
                          style={{
                            backgroundColor:
                              q.polarity === 'affirmative'
                                ? 'var(--confirmed-bg)'
                                : 'var(--unclear-bg)',
                            borderColor:
                              q.polarity === 'affirmative'
                                ? 'var(--confirmed-border)'
                                : 'var(--unclear-border)',
                            color: 'var(--ink)',
                          }}
                          title={canJump ? 'Click to highlight in original request' : undefined}
                        >
                          <Quote
                            className="mt-0.5 h-3 w-3 shrink-0"
                            style={{
                              color:
                                q.polarity === 'affirmative'
                                  ? 'var(--confirmed-fg)'
                                  : 'var(--unclear-fg)',
                            }}
                          />
                          <span className="break-words">
                            “{q.text}”{' '}
                            <span
                              className="font-mono-meta ml-1 text-[10px]"
                              style={{ color: 'var(--ink-muted)' }}
                            >
                              {q.ruleId}
                              {q.polarity !== 'affirmative' ? ` · ${q.polarity}` : ''}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {d.vagueTerms.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                      Vague terms:
                    </span>
                    {d.vagueTerms.map((v, i) => (
                      <button
                        key={`${v.term}-${v.start}-${i}`}
                        type="button"
                        onClick={() => onHighlightSpan(v.start, v.end)}
                        title={v.probe}
                        className="focus-ring rounded border px-1.5 py-0.5 font-mono-meta text-[11px]"
                        style={{
                          backgroundColor: 'var(--surface-elevated)',
                          borderColor: 'var(--vague-underline)',
                          borderStyle: 'dashed',
                          color: 'var(--unclear-fg)',
                        }}
                      >
                        “{v.phrase}”
                      </button>
                    ))}
                  </div>
                )}

                {d.suggestedQuestion && d.status !== 'Confirmed' && (
                  <p
                    className="mt-3 rounded-lg border px-3 py-2 text-xs"
                    style={{
                      backgroundColor: 'var(--surface-elevated)',
                      borderColor: 'var(--border)',
                      color: 'var(--ink-secondary)',
                    }}
                  >
                    <span className="font-semibold" style={{ color: 'var(--ink)' }}>
                      Ask client:{' '}
                    </span>
                    {d.suggestedQuestion}
                  </p>
                )}

                {isEditing && (
                  <div
                    className="mt-3 rounded-xl border p-3.5"
                    style={{
                      backgroundColor: 'var(--surface-elevated)',
                      borderColor: 'var(--border-strong)',
                    }}
                  >
                    <p className="text-xs font-semibold" style={{ color: 'var(--ink)' }}>
                      Human oversight — override label (recorded explicitly as User override)
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {(['Confirmed', 'Unclear', 'Missing'] as DecisionLabel[]).map((lbl) => (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() => {
                            setDraftStatus(lbl);
                            setOverrideError(null);
                          }}
                          className="focus-ring rounded-lg border px-3 py-1 text-xs font-semibold"
                          style={{
                            backgroundColor:
                              draftStatus === lbl ? 'var(--accent)' : 'var(--surface)',
                            borderColor:
                              draftStatus === lbl ? 'var(--accent)' : 'var(--border)',
                            color: draftStatus === lbl ? 'var(--accent-fg)' : 'var(--ink)',
                          }}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>

                    {draftStatus === 'Confirmed' && (
                      <label className="mt-3 block">
                        <span className="text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                          Supporting quote or client confirmation (required for Confirmed)
                        </span>
                        <input
                          type="text"
                          value={draftQuote}
                          onChange={(e) => setDraftQuote(e.target.value)}
                          placeholder="Paste exact phrase or note e.g. 'Confirmed on call Dec 20'"
                          className="focus-ring mt-1 w-full rounded-lg border px-3 py-1.5 text-xs"
                          style={{
                            backgroundColor: 'var(--surface)',
                            borderColor: 'var(--border)',
                            color: 'var(--ink)',
                          }}
                        />
                      </label>
                    )}

                    <label className="mt-2.5 block">
                      <span className="text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                        Reviewer note (optional)
                      </span>
                      <input
                        type="text"
                        value={draftNote}
                        onChange={(e) => setDraftNote(e.target.value)}
                        placeholder="Why you adjusted this label..."
                        className="focus-ring mt-1 w-full rounded-lg border px-3 py-1.5 text-xs"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--border)',
                          color: 'var(--ink)',
                        }}
                      />
                    </label>

                    {overrideError && (
                      <p className="mt-2 text-xs font-medium" style={{ color: 'var(--missing-fg)' }}>
                        {overrideError}
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="focus-ring rounded-lg border px-3 py-1 text-xs font-medium"
                        style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => submitOverride(d)}
                        className="focus-ring rounded-lg px-3 py-1 text-xs font-semibold"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                      >
                        Save override
                      </button>
                    </div>
                  </div>
                )}

                {d.matches.length > 0 && (
                  <div className="mt-3 border-t pt-2" style={{ borderColor: 'var(--border)' }}>
                    <button
                      type="button"
                      onClick={() => toggleTrace(d.id)}
                      className="focus-ring inline-flex items-center gap-1 rounded text-[11px] font-medium"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                      <span>
                        Why this label? ({d.matches.length} rule{' '}
                        {d.matches.length === 1 ? 'hit' : 'hits'})
                      </span>
                    </button>

                    {isExpanded && (
                      <ul className="mt-2 space-y-2">
                        {d.matches.map((m) => (
                          <li
                            key={m.id}
                            className="rounded-lg border p-2.5 text-[11px] leading-relaxed"
                            style={{
                              backgroundColor: 'var(--surface-elevated)',
                              borderColor: 'var(--border)',
                              color: 'var(--ink-secondary)',
                            }}
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="font-mono-meta font-semibold"
                                style={{ color: 'var(--ink)' }}
                              >
                                {m.ruleId}
                              </span>
                              <span className="font-mono-meta" style={{ color: 'var(--ink-muted)' }}>
                                chars {m.start}–{m.end} · clause {m.clauseId}
                              </span>
                            </div>
                            <p className="mt-1">{m.explanation}</p>
                            {m.modifiers.length > 0 && (
                              <p className="mt-1 font-mono-meta text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                                Modifiers:{' '}
                                {m.modifiers
                                  .map((mod) => `${mod.kind}("${mod.term}")`)
                                  .join(', ')}
                              </p>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
