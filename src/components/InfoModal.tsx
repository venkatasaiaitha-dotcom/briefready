import { useEffect } from 'react';
import {
  Cpu,
  FileSearch2,
  Lock,
  Quote,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { ENGINE_VERSION, MAX_REQUEST_LENGTH } from '../engine/analyzer';
import type { InvariantReport } from '../engine/types';

export type InfoTab = 'pillars' | 'architecture' | 'integrity' | 'team';

interface InfoModalProps {
  activeTab: InfoTab;
  onChangeTab: (tab: InfoTab) => void;
  onClose: () => void;
  invariants?: InvariantReport | null;
}

export function InfoModal({ activeTab, onChangeTab, onClose, invariants }: InfoModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const tabs: Array<{ id: InfoTab; label: string; Icon: typeof ShieldCheck }> = [
    { id: 'pillars', label: '3 Pillars', Icon: ShieldCheck },
    { id: 'architecture', label: 'Architecture', Icon: Cpu },
    { id: 'integrity', label: 'Integrity & Privacy', Icon: Lock },
    { id: 'team', label: 'Team & Scope', Icon: Users },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(19, 18, 16, 0.58)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
    >
      <div
        className="paper-card-elevated animate-modal-in flex max-h-[86vh] w-full max-w-[780px] flex-col overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-start justify-between gap-3 border-b px-5 py-4"
          style={{
            backgroundColor: 'var(--surface-elevated)',
            borderColor: 'var(--border)',
          }}
        >
          <div>
            <h2 id="info-modal-title" className="font-serif-editorial text-2xl font-medium">
              BriefReady — Build Reference
            </h2>
            <p className="font-mono-meta mt-0.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              Team Problem Solvers · Engine {ENGINE_VERSION} · Round 2 Build
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="focus-ring rounded-lg border p-1.5"
            style={{ borderColor: 'var(--border)', color: 'var(--ink-secondary)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          className="flex flex-wrap gap-1 border-b px-5 py-2.5"
          style={{ borderColor: 'var(--border)' }}
        >
          {tabs.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTab(id)}
                className="focus-ring inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'transparent',
                  color: active ? 'var(--accent-fg)' : 'var(--ink-secondary)',
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="subtle-scroll flex-1 space-y-4 overflow-y-auto p-5 text-sm leading-relaxed">
          {activeTab === 'pillars' && (
            <>
              <p style={{ color: 'var(--ink-secondary)' }}>
                Mapped directly to the three core commitments from our Round 1 plan:
              </p>

              <div className="space-y-3">
                <div
                  className="rounded-xl border p-4"
                  style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    <ShieldCheck className="h-4 w-4" style={{ color: 'var(--confirmed-fg)' }} />
                    <span>1. Zero-invention deterministic rules</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    No generative AI fills gaps. Brief fields are built strictly from fixed templates
                    and verbatim client quotes. Unresolved fields always read{' '}
                    <span className="font-mono-meta font-semibold">To be confirmed</span>. A runtime
                    invariant validator checks every rule-confirmed label before rendering.
                  </p>
                </div>

                <div
                  className="rounded-xl border p-4"
                  style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    <Quote className="h-4 w-4" style={{ color: 'var(--unclear-fg)' }} />
                    <span>2. Explainable labels with verbatim quote &amp; rule trace</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    Every Confirmed and Unclear item displays the exact client phrase, character
                    offsets, rule ID, and any detected negation, hedge, vague term, or cross-clause
                    contradiction—showing both conflicting quotes side by side.
                  </p>
                </div>

                <div
                  className="rounded-xl border p-4"
                  style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    <FileSearch2 className="h-4 w-4" style={{ color: 'var(--unmatched-fg)' }} />
                    <span>3. Private in-browser review &amp; unmatched-clause safety net</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    Requests stay strictly in React memory (never persisted to storage or sent to a
                    server). Any clause no rule recognizes stays visible in the Unmatched tray so the
                    reviewer can assign it or explicitly mark it out of scope.
                  </p>
                </div>
              </div>

              {invariants && (
                <div
                  className="rounded-xl border px-4 py-3 font-mono-meta text-xs"
                  style={{
                    backgroundColor: invariants.passed ? 'var(--confirmed-bg)' : 'var(--missing-bg)',
                    borderColor: invariants.passed
                      ? 'var(--confirmed-border)'
                      : 'var(--missing-border)',
                    color: invariants.passed ? 'var(--confirmed-fg)' : 'var(--missing-fg)',
                  }}
                >
                  Live audit for current review: {invariants.unsupportedConfirmedCount} unsupported
                  confirmed · {invariants.invalidQuoteCount} invalid quotes ·{' '}
                  {invariants.passed ? 'PASS' : 'CHECK ISSUES'}
                </div>
              )}
            </>
          )}

          {activeTab === 'architecture' && (
            <>
              <div
                className="rounded-xl border p-4 font-mono-meta text-xs leading-loose"
                style={{
                  backgroundColor: 'var(--surface-elevated)',
                  borderColor: 'var(--border)',
                  color: 'var(--ink)',
                }}
              >
                Paste ({MAX_REQUEST_LENGTH.toLocaleString()} char cap) → Normalize (CRLF→LF) → Split
                sentences &amp; clauses (exact offsets) → Match JSON rules (10 decisions) → Detect
                modifiers (negation, hedge, vague, question, contradiction) → Score &amp; enforce
                quote invariant → Render split pane, Unmatched tray, editable Brief &amp; Questions
              </div>

              <div className="grid gap-3 text-xs sm:grid-cols-2">
                <div
                  className="rounded-xl border p-3.5"
                  style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}
                >
                  <h3 className="font-semibold">Stack</h3>
                  <ul className="mt-1.5 space-y-1" style={{ color: 'var(--ink-secondary)' }}>
                    <li>• React 19 + TypeScript 7 (strict)</li>
                    <li>• Vite 8 + Tailwind CSS v4</li>
                    <li>• Editable JSON word lists (src/data/)</li>
                    <li>• Vitest 5 (32 automated unit &amp; sample checks)</li>
                    <li>• Vercel static hosting + strict CSP headers</li>
                  </ul>
                </div>

                <div
                  className="rounded-xl border p-3.5"
                  style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}
                >
                  <h3 className="font-semibold">Honest Trade-offs &amp; Limits</h3>
                  <ul className="mt-1.5 space-y-1" style={{ color: 'var(--ink-secondary)' }}>
                    <li>• English-only word lists &amp; rules</li>
                    <li>• No pronoun coreference (e.g. “drop it” goes to Unmatched for human review)</li>
                    <li>• Unusual wording may miss rules; never silently dropped</li>
                    <li>• Directional negation scoping guards against comma bleed</li>
                    <li>• No pricing estimation, contracts, or PM features (out of scope)</li>
                  </ul>
                </div>
              </div>
            </>
          )}

          {activeTab === 'integrity' && (
            <div className="space-y-3 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              <div
                className="rounded-xl border p-4"
                style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}
              >
                <h3 className="font-semibold" style={{ color: 'var(--ink)' }}>
                  AI in the Product: None
                </h3>
                <p className="mt-1">
                  BriefReady calls zero LLM APIs, zero backend servers, and zero databases.
                  Production deploys set <span className="font-mono-meta">connect-src 'none'</span>{' '}
                  via Vercel CSP headers to prove no request text can leave the browser.
                </p>
              </div>

              <div
                className="rounded-xl border p-4"
                style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}
              >
                <h3 className="font-semibold" style={{ color: 'var(--ink)' }}>
                  Security &amp; Privacy Safeguards
                </h3>
                <ul className="mt-1 space-y-1">
                  <li>• {MAX_REQUEST_LENGTH.toLocaleString()}-character input limit</li>
                  <li>• Plain-text JSX rendering only (zero dangerouslySetInnerHTML)</li>
                  <li>• Pasted text kept only in memory — never written to localStorage or URL</li>
                  <li>• Human-in-the-loop: nothing is sent automatically; manual overrides labeled</li>
                </ul>
              </div>

              <div
                className="rounded-xl border p-4"
                style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}
              >
                <h3 className="font-semibold" style={{ color: 'var(--ink)' }}>
                  Hackathon Disclosures
                </h3>
                <ul className="mt-1 space-y-1">
                  <li>
                    • <strong>AI development assistance:</strong> Disclosed in{' '}
                    <span className="font-mono-meta">DISCLOSURES.md</span> (Claude helped with
                    Round 1 research/plan; Antigravity AI coding assistant helped scaffold and
                    implement Round 2 build and docs).
                  </li>
                  <li>
                    • <strong>Libraries:</strong> React, React DOM, Lucide React, Tailwind CSS,
                    TypeScript, Vite, Vitest (all open-source under MIT/Apache licences).
                  </li>
                  <li>
                    • <strong>User testing status:</strong> No real client interviews completed yet;
                    the 15 built-in samples are synthetic test fixtures, accompanied by an honest
                    feedback protocol in <span className="font-mono-meta">USER_TESTING_AND_EVAL.md</span>.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'team' && (
            <div className="space-y-3 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              <div
                className="rounded-xl border p-4"
                style={{ backgroundColor: 'var(--surface-elevated)', borderColor: 'var(--border)' }}
              >
                <h3 className="font-semibold" style={{ color: 'var(--ink)' }}>
                  Team Problem Solvers · SR University (CSE, 2nd Year)
                </h3>
                <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  <div
                    className="rounded-lg border p-3"
                    style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                  >
                    <p className="font-semibold" style={{ color: 'var(--ink)' }}>
                      Aitha Venkata Sai (Team Leader)
                    </p>
                    <p className="mt-1">
                      Matching engine, clause splitting, directional modifier scoping, contradiction
                      checks, quote invariant validator, repository &amp; Vercel deployment.
                    </p>
                  </div>
                  <div
                    className="rounded-lg border p-3"
                    style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                  >
                    <p className="font-semibold" style={{ color: 'var(--ink)' }}>
                      Ravuri Pranitha
                    </p>
                    <p className="mt-1">
                      Interface UX, editable JSON word lists, 15 synthetic sample requests &amp;
                      expected labels, user-testing protocol, verification &amp; demo walkthrough.
                    </p>
                  </div>
                </div>
                <p className="mt-2.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  See <span className="font-mono-meta">CONTRIBUTIONS.md</span> for individual
                  sign-off statements before final submission.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
