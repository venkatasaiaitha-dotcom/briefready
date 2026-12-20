import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCopy,
  FileText,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import type { AnalysisCounts, InvariantReport } from '../engine/types';

interface SummaryStripProps {
  counts: AnalysisCounts;
  pendingUnmatched: number;
  invariants: InvariantReport;
  durationMs: number;
  truncated: boolean;
  onEditInput: () => void;
  onCopyQuestions: () => void;
  onCopyBrief: () => void;
  onOpenIntegrity: () => void;
}

export function SummaryStrip({
  counts,
  pendingUnmatched,
  invariants,
  durationMs,
  truncated,
  onEditInput,
  onCopyQuestions,
  onCopyBrief,
  onOpenIntegrity,
}: SummaryStripProps) {
  return (
    <div
      className="border-b"
      style={{
        backgroundColor: 'var(--surface-elevated)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onEditInput}
            className="focus-ring inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--ink)',
            }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Edit request</span>
          </button>

          <div className="hidden h-4 w-px sm:block" style={{ backgroundColor: 'var(--border)' }} />

          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--confirmed-bg)',
              borderColor: 'var(--confirmed-border)',
              color: 'var(--confirmed-fg)',
            }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{counts.confirmed} Confirmed</span>
          </span>

          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--unclear-bg)',
              borderColor: 'var(--unclear-border)',
              color: 'var(--unclear-fg)',
            }}
          >
            <span>{counts.unclear} Unclear</span>
          </span>

          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--missing-bg)',
              borderColor: 'var(--missing-border)',
              color: 'var(--missing-fg)',
            }}
          >
            <span>{counts.missing} Missing</span>
          </span>

          {counts.contradictions > 0 && (
            <span
              className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--missing-bg)',
                borderColor: 'var(--missing-fg)',
                color: 'var(--missing-fg)',
              }}
            >
              <AlertTriangle className="h-3 w-3" />
              <span>
                {counts.contradictions} Conflict{counts.contradictions > 1 ? 's' : ''}
              </span>
            </span>
          )}

          {pendingUnmatched > 0 && (
            <span
              className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium"
              style={{
                backgroundColor: 'var(--unmatched-bg)',
                borderColor: 'var(--unmatched-border)',
                color: 'var(--unmatched-fg)',
              }}
            >
              <span>{pendingUnmatched} Unmatched</span>
            </span>
          )}

          <button
            type="button"
            onClick={onOpenIntegrity}
            className="focus-ring hidden items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono-meta text-[11px] font-medium xl:inline-flex"
            style={{
              backgroundColor: invariants.passed ? 'var(--surface)' : 'var(--missing-bg)',
              borderColor: invariants.passed ? 'var(--border)' : 'var(--missing-border)',
              color: invariants.passed ? 'var(--confirmed-fg)' : 'var(--missing-fg)',
            }}
            title="Live invariant audit: every rule-confirmed decision must hold a verbatim supporting quote"
          >
            <ShieldCheck className="h-3 w-3" />
            <span>{invariants.unsupportedConfirmedCount} unsupported confirmed</span>
          </button>

          {truncated && (
            <span
              className="rounded-full border px-2 py-0.5 text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--unclear-bg)',
                borderColor: 'var(--unclear-border)',
                color: 'var(--unclear-fg)',
              }}
            >
              Trimmed to 10,000 chars
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span
            className="font-mono-meta hidden items-center gap-1 text-[11px] lg:inline-flex"
            style={{ color: 'var(--ink-muted)' }}
          >
            <Lock className="h-3 w-3" />
            <span>{durationMs.toFixed(1)} ms</span>
          </span>

          <button
            type="button"
            onClick={onCopyBrief}
            className="focus-ring inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              color: 'var(--ink)',
            }}
          >
            <FileText className="h-3.5 w-3.5" style={{ color: 'var(--ink-muted)' }} />
            <span className="hidden sm:inline">Copy brief</span>
            <span className="sm:hidden">Brief</span>
          </button>

          <button
            type="button"
            onClick={onCopyQuestions}
            className="focus-ring inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-fg)',
            }}
          >
            <ClipboardCopy className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Copy questions</span>
            <span className="sm:hidden">Questions</span>
          </button>
        </div>
      </div>
    </div>
  );
}
