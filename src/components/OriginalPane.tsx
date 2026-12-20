import { useMemo, useState } from 'react';
import { Eye, Highlighter, Lock } from 'lucide-react';
import type { DecisionResult, UnmatchedClause, VagueSpan } from '../engine/types';

interface OriginalPaneProps {
  originalText: string;
  decisions: DecisionResult[];
  unmatchedClauses: UnmatchedClause[];
  vagueSpans: VagueSpan[];
  activeHighlight: { start: number; end: number } | null;
  onSelectDecision: (decisionId: string) => void;
  onSelectUnmatched: (unmatchedId: string) => void;
}

type SegmentKind = 'plain' | 'confirmed' | 'unclear' | 'contradiction' | 'unmatched' | 'vague';

interface HighlightSegment {
  start: number;
  end: number;
  text: string;
  kind: SegmentKind;
  isVague: boolean;
  decisionId?: string;
  unmatchedId?: string;
  tooltip?: string;
}

function buildSegments(
  originalText: string,
  decisions: DecisionResult[],
  unmatchedClauses: UnmatchedClause[],
  vagueSpans: VagueSpan[]
): HighlightSegment[] {
  if (!originalText) return [];

  const points = new Set<number>([0, originalText.length]);

  interface Annotation {
    start: number;
    end: number;
    kind: SegmentKind;
    priority: number;
    decisionId?: string;
    unmatchedId?: string;
    tooltip?: string;
  }

  const annotations: Annotation[] = [];

  for (const d of decisions) {
    if (d.status === 'Missing') continue;
    for (const q of d.quotes) {
      if (q.start < 0 || q.end > originalText.length || q.start >= q.end) continue;
      if (originalText.slice(q.start, q.end) !== q.text) continue;
      const isConflict = Boolean(d.contradiction);
      annotations.push({
        start: q.start,
        end: q.end,
        kind: isConflict
          ? 'contradiction'
          : d.status === 'Confirmed' && q.polarity === 'affirmative'
          ? 'confirmed'
          : 'unclear',
        priority: isConflict ? 4 : d.status === 'Confirmed' ? 2 : 3,
        decisionId: d.id,
        tooltip: `${d.shortLabel} — ${d.status} (${q.ruleId})`,
      });
      points.add(q.start);
      points.add(q.end);
    }
  }

  for (const u of unmatchedClauses) {
    if (u.status !== 'pending') continue;
    if (u.start < 0 || u.end > originalText.length || u.start >= u.end) continue;
    annotations.push({
      start: u.start,
      end: u.end,
      kind: 'unmatched',
      priority: 1,
      unmatchedId: u.id,
      tooltip: 'Unmatched clause — click to review or assign',
    });
    points.add(u.start);
    points.add(u.end);
  }

  for (const v of vagueSpans) {
    if (v.start < 0 || v.end > originalText.length || v.start >= v.end) continue;
    points.add(v.start);
    points.add(v.end);
  }

  const sorted = Array.from(points).sort((a, b) => a - b);
  const segments: HighlightSegment[] = [];

  for (let i = 0; i < sorted.length - 1; i++) {
    const start = sorted[i];
    const end = sorted[i + 1];
    if (start >= end) continue;
    const text = originalText.slice(start, end);

    const covering = annotations.filter((a) => a.start <= start && a.end >= end);
    covering.sort((a, b) => b.priority - a.priority);
    const best = covering[0];

    const vagueHit = vagueSpans.find((v) => v.start <= start && v.end >= end);

    segments.push({
      start,
      end,
      text,
      kind: best ? best.kind : vagueHit ? 'vague' : 'plain',
      isVague: Boolean(vagueHit),
      decisionId: best?.decisionId,
      unmatchedId: best?.unmatchedId,
      tooltip:
        best && vagueHit
          ? `${best.tooltip} · Vague term: "${vagueHit.term}"`
          : vagueHit
          ? `Vague term: "${vagueHit.term}" — ${vagueHit.probe}`
          : best?.tooltip,
    });
  }

  return segments;
}

export function OriginalPane({
  originalText,
  decisions,
  unmatchedClauses,
  vagueSpans,
  activeHighlight,
  onSelectDecision,
  onSelectUnmatched,
}: OriginalPaneProps) {
  const [showHighlights, setShowHighlights] = useState(true);

  const segments = useMemo(
    () => buildSegments(originalText, decisions, unmatchedClauses, vagueSpans),
    [originalText, decisions, unmatchedClauses, vagueSpans]
  );

  return (
    <aside
      aria-label="Original client request"
      className="paper-card flex flex-col overflow-hidden rounded-2xl lg:max-h-[calc(100vh-100px)]"
    >
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
        style={{
          backgroundColor: 'var(--surface-elevated)',
          borderColor: 'var(--border)',
        }}
      >
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--ink)' }}>
            Original Request
          </h2>
          <p className="font-mono-meta text-[11px]" style={{ color: 'var(--ink-muted)' }}>
            Verbatim · {originalText.length.toLocaleString()} chars
          </p>
        </div>

        <div
          className="inline-flex rounded-lg border p-0.5"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border)',
          }}
        >
          <button
            type="button"
            onClick={() => setShowHighlights(true)}
            className="focus-ring inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors"
            style={{
              backgroundColor: showHighlights ? 'var(--surface)' : 'transparent',
              color: showHighlights ? 'var(--ink)' : 'var(--ink-muted)',
              boxShadow: showHighlights ? 'var(--shadow-sm)' : 'none',
            }}
          >
            <Highlighter className="h-3 w-3" />
            <span>Highlighted</span>
          </button>
          <button
            type="button"
            onClick={() => setShowHighlights(false)}
            className="focus-ring inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors"
            style={{
              backgroundColor: !showHighlights ? 'var(--surface)' : 'transparent',
              color: !showHighlights ? 'var(--ink)' : 'var(--ink-muted)',
              boxShadow: !showHighlights ? 'var(--shadow-sm)' : 'none',
            }}
          >
            <Eye className="h-3 w-3" />
            <span>Plain</span>
          </button>
        </div>
      </div>

      <div className="subtle-scroll flex-1 overflow-y-auto px-4 py-5 sm:px-5">
        {!showHighlights ? (
          <pre
            className="whitespace-pre-wrap break-words font-sans text-[15px] leading-[1.8]"
            style={{ color: 'var(--ink)' }}
          >
            {originalText}
          </pre>
        ) : (
          <div
            className="whitespace-pre-wrap break-words text-[15px] leading-[1.85]"
            style={{ color: 'var(--ink)' }}
          >
            {segments.map((seg, i) => {
              const isActive =
                activeHighlight !== null &&
                seg.start >= activeHighlight.start &&
                seg.end <= activeHighlight.end;

              if (seg.kind === 'plain' && !seg.isVague) {
                return <span key={`${seg.start}-${i}`}>{seg.text}</span>;
              }

              const bg =
                seg.kind === 'confirmed'
                  ? 'var(--confirmed-mark)'
                  : seg.kind === 'unclear'
                  ? 'var(--unclear-mark)'
                  : seg.kind === 'contradiction'
                  ? 'var(--contradiction-mark)'
                  : seg.kind === 'unmatched'
                  ? 'var(--unmatched-mark)'
                  : seg.kind === 'vague'
                  ? 'var(--unclear-mark)'
                  : 'transparent';

              const clickable = Boolean(seg.decisionId || seg.unmatchedId);

              const handleClick = () => {
                if (seg.decisionId) onSelectDecision(seg.decisionId);
                else if (seg.unmatchedId) onSelectUnmatched(seg.unmatchedId);
              };

              return (
                <mark
                  key={`${seg.start}-${i}`}
                  title={seg.tooltip}
                  onClick={clickable ? handleClick : undefined}
                  role={clickable ? 'button' : undefined}
                  tabIndex={clickable ? 0 : undefined}
                  onKeyDown={
                    clickable
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleClick();
                          }
                        }
                      : undefined
                  }
                  className={`rounded-[3px] px-[2px] py-[1px] transition-all ${
                    clickable ? 'focus-ring cursor-pointer' : ''
                  } ${isActive ? 'highlight-flash ring-2' : ''}`}
                  style={{
                    backgroundColor: bg,
                    color: 'var(--ink)',
                    textDecorationLine: seg.isVague
                      ? 'underline'
                      : seg.kind === 'contradiction'
                      ? 'underline'
                      : seg.kind === 'unmatched'
                      ? 'underline'
                      : 'none',
                    textDecorationStyle: seg.isVague
                      ? 'dashed'
                      : seg.kind === 'contradiction'
                      ? 'wavy'
                      : 'dotted',
                    textDecorationColor: seg.isVague
                      ? 'var(--vague-underline)'
                      : seg.kind === 'contradiction'
                      ? 'var(--missing-fg)'
                      : 'var(--ink-muted)',
                    textUnderlineOffset: '3px',
                    textDecorationThickness: seg.isVague ? '2px' : '1.5px',
                  }}
                >
                  {seg.text}
                </mark>
              );
            })}
          </div>
        )}
      </div>

      <div
        className="border-t px-4 py-3 text-[11px]"
        style={{
          backgroundColor: 'var(--surface-elevated)',
          borderColor: 'var(--border)',
          color: 'var(--ink-muted)',
        }}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: 'var(--confirmed-mark)', border: '1px solid var(--confirmed-border)' }}
            />
            Confirmed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: 'var(--unclear-mark)', border: '1px solid var(--unclear-border)' }}
            />
            Unclear / hedged
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block w-3.5"
              style={{ borderBottom: '2px dashed var(--vague-underline)' }}
            />
            Vague term
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: 'var(--unmatched-mark)', border: '1px solid var(--unmatched-border)' }}
            />
            Unmatched
          </span>
        </div>
        <p className="mt-2 flex items-center gap-1.5">
          <Lock className="h-3 w-3 shrink-0" style={{ color: 'var(--confirmed-fg)' }} />
          <span>Rendered strictly as plain text. Click any highlight to jump to its card.</span>
        </p>
      </div>
    </aside>
  );
}
