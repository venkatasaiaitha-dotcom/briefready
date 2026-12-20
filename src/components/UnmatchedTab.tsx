import { useState } from 'react';
import { ArrowRightCircle, Check, RotateCcw, XCircle } from 'lucide-react';
import type { DecisionResult, UnmatchedClause } from '../engine/types';

interface UnmatchedTabProps {
  unmatchedClauses: UnmatchedClause[];
  decisions: DecisionResult[];
  selectedUnmatchedId: string | null;
  onHighlightSpan: (start: number, end: number) => void;
  onAssignClause: (
    unmatchedId: string,
    decisionId: string,
    label: 'Confirmed' | 'Unclear'
  ) => void;
  onDismissClause: (unmatchedId: string) => void;
  onRestoreClause: (unmatchedId: string) => void;
}

export function UnmatchedTab({
  unmatchedClauses,
  decisions,
  selectedUnmatchedId,
  onHighlightSpan,
  onAssignClause,
  onDismissClause,
  onRestoreClause,
}: UnmatchedTabProps) {
  const [targetByClause, setTargetByClause] = useState<Record<string, string>>({});
  const [labelByClause, setLabelByClause] = useState<Record<string, 'Confirmed' | 'Unclear'>>({});

  if (unmatchedClauses.length === 0) {
    return (
      <div className="paper-card rounded-xl p-8 text-center">
        <div
          className="mx-auto mb-2.5 flex h-9 w-9 items-center justify-center rounded-full"
          style={{ backgroundColor: 'var(--confirmed-bg)', color: 'var(--confirmed-fg)' }}
        >
          <Check className="h-4 w-4" />
        </div>
        <h3 className="text-sm font-semibold">Every clause matched a decision rule</h3>
        <p className="mt-1 text-xs" style={{ color: 'var(--ink-secondary)' }}>
          Nothing was left unassigned. You can still inspect or override any label in the Review
          tab.
        </p>
      </div>
    );
  }

  const pending = unmatchedClauses.filter((u) => u.status === 'pending');
  const resolved = unmatchedClauses.filter((u) => u.status !== 'pending');

  return (
    <div className="space-y-4">
      <div
        className="rounded-xl border px-4 py-3 text-xs leading-relaxed"
        style={{
          backgroundColor: 'var(--surface-elevated)',
          borderColor: 'var(--border)',
          color: 'var(--ink-secondary)',
        }}
      >
        <strong style={{ color: 'var(--ink)' }}>Safety net:</strong> Rule engines can miss unusual
        phrasing, pronoun references (like “drop it”), or side requests (like “printed poster”).
        Every unmatched clause stays here so nothing is silently dropped—assign it to a decision or
        mark it out of scope.
      </div>

      {pending.length > 0 && (
        <div className="space-y-3">
          {pending.map((u) => {
            const targetId = targetByClause[u.id] ?? decisions[0]?.id ?? 'features';
            const chosenLabel = labelByClause[u.id] ?? 'Unclear';
            const isSelected = selectedUnmatchedId === u.id;

            return (
              <article
                key={u.id}
                id={`unmatched-${u.id}`}
                className={`paper-card rounded-xl p-4 ${isSelected ? 'highlight-flash' : ''}`}
                style={{
                  borderColor: isSelected ? 'var(--ink)' : 'var(--border)',
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onHighlightSpan(u.start, u.end)}
                    className="focus-ring rounded text-left text-sm font-medium leading-relaxed"
                    style={{ color: 'var(--ink)' }}
                    title="Click to highlight in original request"
                  >
                    “{u.text}”
                  </button>
                  <span
                    className="font-mono-meta rounded px-1.5 py-0.5 text-[10px]"
                    style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-muted)' }}
                  >
                    chars {u.start}–{u.end}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Target decision category"
                    value={targetId}
                    onChange={(e) =>
                      setTargetByClause((prev) => ({ ...prev, [u.id]: e.target.value }))
                    }
                    className="focus-ring rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--surface-elevated)',
                      borderColor: 'var(--border)',
                      color: 'var(--ink)',
                    }}
                  >
                    {decisions.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Label to assign"
                    value={chosenLabel}
                    onChange={(e) =>
                      setLabelByClause((prev) => ({
                        ...prev,
                        [u.id]: e.target.value as 'Confirmed' | 'Unclear',
                      }))
                    }
                    className="focus-ring rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--surface-elevated)',
                      borderColor: 'var(--border)',
                      color: 'var(--ink)',
                    }}
                  >
                    <option value="Unclear">Mark Unclear</option>
                    <option value="Confirmed">Mark Confirmed</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => onAssignClause(u.id, targetId, chosenLabel)}
                    className="focus-ring inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                  >
                    <ArrowRightCircle className="h-3.5 w-3.5" />
                    <span>Assign</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDismissClause(u.id)}
                    className="focus-ring inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                      color: 'var(--ink-secondary)',
                    }}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>Out of scope</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {resolved.length > 0 && (
        <div className="space-y-2 pt-2">
          <h3
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--ink-muted)' }}
          >
            Sorted ({resolved.length})
          </h3>
          {resolved.map((u) => {
            const target = decisions.find((d) => d.id === u.assignedDecisionId);
            return (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs"
                style={{
                  backgroundColor: 'var(--surface-elevated)',
                  borderColor: 'var(--border)',
                  color: 'var(--ink-secondary)',
                }}
              >
                <div className="min-w-0 flex-1">
                  <span className={u.status === 'dismissed' ? 'line-through opacity-75' : ''}>
                    “{u.text}”
                  </span>
                  <span className="ml-2 font-mono-meta text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                    {u.status === 'assigned'
                      ? `→ Assigned to ${target?.shortLabel ?? u.assignedDecisionId} (${u.assignedLabel})`
                      : '→ Dismissed (out of scope)'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onRestoreClause(u.id)}
                  className="focus-ring inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Undo</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
