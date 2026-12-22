import {
  ArrowRight,
  Eraser,
  FileSearch2,
  FlaskConical,
  Lock,
  Quote,
  ShieldCheck,
} from 'lucide-react';
import { MAX_REQUEST_LENGTH } from '../engine/analyzer';
import type { SampleRequest } from '../engine/types';

interface IntakeViewProps {
  inputText: string;
  onChangeInput: (val: string) => void;
  onAnalyze: (text?: string) => void;
  samples: SampleRequest[];
  onOpenSamples: () => void;
  onOpenInfo: (tab?: 'pillars' | 'architecture' | 'integrity' | 'team') => void;
}

const FEATURED_SAMPLE_IDS = ['S01', 'S05', 'S03', 'S10'];

export function IntakeView({
  inputText,
  onChangeInput,
  onAnalyze,
  samples,
  onOpenSamples,
  onOpenInfo,
}: IntakeViewProps) {
  const featured = FEATURED_SAMPLE_IDS.map((id) => samples.find((s) => s.id === id)).filter(
    (s): s is SampleRequest => Boolean(s)
  );
  const length = inputText.length;
  const overLimit = length > MAX_REQUEST_LENGTH;
  const canAnalyze = inputText.trim().length > 0;

  return (
    <main className="mx-auto max-w-[960px] px-4 pb-12 pt-6 sm:px-6 sm:pt-9">
      <section className="mx-auto max-w-[740px] text-center">
        <p
          className="font-mono-meta mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-medium uppercase tracking-wider"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--border)',
            color: 'var(--ink-muted)',
          }}
        >
          <span>Team Problem Solvers</span>
          <span aria-hidden="true">·</span>
          <span>Round 2 Build</span>
        </p>

        <h1 className="font-serif-editorial text-4xl font-medium leading-[1.08] tracking-tight sm:text-5xl">
          Find the missing decisions{' '}
          <span className="italic" style={{ color: 'var(--ink-secondary)' }}>
            before work starts.
          </span>
        </h1>

        <p
          className="mx-auto mt-4 max-w-[600px] text-base leading-relaxed sm:text-[17px]"
          style={{ color: 'var(--ink-secondary)' }}
        >
          Paste a client chat or email. BriefReady separates confirmed requirements from unclear
          wording and missing decisions—quoting their exact words and never inventing answers.
        </p>
      </section>

      <section
        className="paper-card-elevated mx-auto mt-8 max-w-[820px] overflow-hidden rounded-2xl"
        aria-label="Project request input"
      >
        <div
          className="flex items-center justify-between gap-3 border-b px-4 py-2.5 sm:px-5"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderColor: 'var(--border)',
          }}
        >
          <label
            htmlFor="request-input"
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--ink-muted)' }}
          >
            Client project request (plain text)
          </label>
          <div className="flex items-center gap-3">
            <span
              className="font-mono-meta text-xs"
              style={{ color: overLimit ? 'var(--missing-fg)' : 'var(--ink-muted)' }}
            >
              {length.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()}
            </span>
            {inputText.length > 0 && (
              <button
                type="button"
                onClick={() => onChangeInput('')}
                className="focus-ring inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium transition-colors"
                style={{ color: 'var(--ink-muted)' }}
              >
                <Eraser className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        <textarea
          id="request-input"
          value={inputText}
          onChange={(e) => onChangeInput(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canAnalyze) {
              e.preventDefault();
              onAnalyze();
            }
          }}
          rows={7}
          placeholder="Example: Build a modern website quickly"
          spellCheck={false}
          className="w-full resize-y border-0 bg-transparent px-4 py-4 text-[15px] leading-relaxed outline-none sm:px-5 sm:py-5"
          style={{ color: 'var(--ink)' }}
        />

        {overLimit && (
          <div
            className="border-t px-4 py-2 text-xs font-medium sm:px-5"
            style={{
              backgroundColor: 'var(--missing-bg)',
              borderColor: 'var(--missing-border)',
              color: 'var(--missing-fg)',
            }}
          >
            Input exceeds {MAX_REQUEST_LENGTH.toLocaleString()} characters and will be safely
            trimmed to the first {MAX_REQUEST_LENGTH.toLocaleString()} characters when reviewed.
          </div>
        )}

        <div
          className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 sm:px-5"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderColor: 'var(--border)',
          }}
        >
          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--ink-muted)' }}>
            <Lock className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--confirmed-fg)' }} />
            <span>Processed strictly in your browser. Nothing is stored or sent anywhere.</span>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className="font-mono-meta hidden text-[11px] sm:inline"
              style={{ color: 'var(--ink-muted)' }}
            >
              Ctrl+Enter
            </span>
            <button
              type="button"
              onClick={() => onAnalyze()}
              disabled={!canAnalyze}
              className="focus-ring inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              <span>Review request</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto mt-5 max-w-[820px]">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
            Try an example:
          </span>
          {featured.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                onChangeInput(s.text);
                onAnalyze(s.text);
              }}
              className="focus-ring rounded-full border px-3 py-1 text-xs font-medium transition-colors"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--ink-secondary)',
              }}
            >
              {s.title.replace(' (PDF benchmark)', '')}
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenSamples}
            className="focus-ring inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-strong)',
              color: 'var(--ink)',
            }}
          >
            <FlaskConical className="h-3 w-3" />
            <span>All 15 synthetic samples</span>
          </button>
        </div>
      </div>

      <section
        aria-label="Core design pillars"
        className="mx-auto mt-7 grid max-w-[820px] gap-3.5 sm:grid-cols-3"
      >
        <div className="paper-card rounded-xl p-4">
          <div
            className="mb-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg"
            style={{ backgroundColor: 'var(--confirmed-bg)', color: 'var(--confirmed-fg)' }}
          >
            <ShieldCheck className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-semibold">Rules, never invented text</h2>
          <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            Fixed templates only. Every unresolved field reads{' '}
            <span className="font-mono-meta font-medium">To be confirmed</span>—zero silently
            guessed requirements.
          </p>
        </div>

        <div className="paper-card rounded-xl p-4">
          <div
            className="mb-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg"
            style={{ backgroundColor: 'var(--unclear-bg)', color: 'var(--unclear-fg)' }}
          >
            <Quote className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-semibold">Explainable quote trace</h2>
          <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            Every Confirmed or Unclear label links to verbatim client words, the rule ID, and any
            negation, hedge, vague term, or contradiction.
          </p>
        </div>

        <div className="paper-card rounded-xl p-4">
          <div
            className="mb-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg"
            style={{ backgroundColor: 'var(--unmatched-bg)', color: 'var(--unmatched-fg)' }}
          >
            <FileSearch2 className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-semibold">Nothing silently dropped</h2>
          <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            Unmatched clauses stay visible in their own tray so you can assign or dismiss them.
            Zero APIs, zero storage, English rules.
          </p>
        </div>
      </section>

      <div className="mt-6 text-center">
        <button
          type="button"
          onClick={() => onOpenInfo('architecture')}
          className="focus-ring rounded text-xs font-medium underline underline-offset-4 transition-colors"
          style={{ color: 'var(--ink-muted)' }}
        >
          Inspect architecture, disclosures &amp; limitations
        </button>
      </div>
    </main>
  );
}
