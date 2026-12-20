import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  FileSearch2,
  ListChecks,
  MessageSquareQuote,
} from 'lucide-react';
import samplesData from './data/samples.json';
import { analyzeRequest, validateInvariants } from './engine/analyzer';
import {
  buildBriefItems,
  buildClientQuestions,
  buildDeliverablesChecklist,
  formatBriefAsMarkdown,
  formatQuestionsMessage,
  TO_BE_CONFIRMED,
} from './engine/briefBuilder';
import type {
  AnalysisResult,
  BriefItem,
  ChecklistItem,
  ClientQuestion,
  DecisionLabel,
  DecisionResult,
  SampleRequest,
  UnmatchedClause,
} from './engine/types';
import { Header } from './components/Header';
import { IntakeView } from './components/IntakeView';
import { SummaryStrip } from './components/SummaryStrip';
import { OriginalPane } from './components/OriginalPane';
import { ReviewTab } from './components/ReviewTab';
import { UnmatchedTab } from './components/UnmatchedTab';
import { BriefTab } from './components/BriefTab';
import { QuestionsTab } from './components/QuestionsTab';
import { SamplesModal } from './components/SamplesModal';
import { InfoModal, type InfoTab } from './components/InfoModal';
import { Toast } from './components/Toast';
import { copyToClipboard, downloadTextFile } from './utils/clipboard';
import { getInitialTheme, persistTheme, type ThemeMode } from './utils/storage';

const SAMPLES = samplesData as SampleRequest[];

type WorkspaceTab = 'review' | 'unmatched' | 'brief' | 'questions';
type MobilePane = 'original' | 'workspace';

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [inputText, setInputText] = useState('');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [decisions, setDecisions] = useState<DecisionResult[]>([]);
  const [baseRuleDecisions, setBaseRuleDecisions] = useState<DecisionResult[]>([]);
  const [unmatchedClauses, setUnmatchedClauses] = useState<UnmatchedClause[]>([]);
  const [briefItems, setBriefItems] = useState<BriefItem[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [questionTone, setQuestionTone] = useState<'chat' | 'email' | 'formal'>('chat');
  const [includeOriginalInExport, setIncludeOriginalInExport] = useState(true);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('review');
  const [mobilePane, setMobilePane] = useState<MobilePane>('workspace');
  const [selectedDecisionId, setSelectedDecisionId] = useState<string | null>(null);
  const [selectedUnmatchedId, setSelectedUnmatchedId] = useState<string | null>(null);
  const [activeHighlight, setActiveHighlight] = useState<{ start: number; end: number } | null>(
    null
  );

  const [showSamples, setShowSamples] = useState(false);
  const [infoModalTab, setInfoModalTab] = useState<InfoTab | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'ok' | 'error' } | null>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#131210' : '#F7F5F0');
    persistTheme(theme);
  }, [theme]);

  const showToast = useCallback((message: string, tone: 'ok' | 'error' = 'ok') => {
    setToast({ message, tone });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const syncDerivedArtifacts = useCallback((nextDecisions: DecisionResult[]) => {
    setBriefItems(buildBriefItems(nextDecisions));
    setChecklist(buildDeliverablesChecklist(nextDecisions));
    setQuestions(buildClientQuestions(nextDecisions));
  }, []);

  const handleAnalyze = useCallback(
    (overrideText?: string) => {
      const textToRun = overrideText ?? inputText;
      if (!textToRun.trim()) return;
      const res = analyzeRequest(textToRun);
      setAnalysis(res);
      setBaseRuleDecisions(res.decisions);
      setDecisions(res.decisions);
      setUnmatchedClauses(res.unmatchedClauses);
      syncDerivedArtifacts(res.decisions);
      setActiveTab('review');
      setMobilePane('workspace');
      setSelectedDecisionId(null);
      setSelectedUnmatchedId(null);
      setActiveHighlight(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [inputText, syncDerivedArtifacts]
  );

  const liveCounts = useMemo(() => {
    const confirmed = decisions.filter((d) => d.status === 'Confirmed').length;
    const unclear = decisions.filter((d) => d.status === 'Unclear').length;
    const missing = decisions.filter((d) => d.status === 'Missing').length;
    const pendingUnmatched = unmatchedClauses.filter((u) => u.status === 'pending').length;
    return {
      confirmed,
      unclear,
      missing,
      unmatched: pendingUnmatched,
      vagueTerms: analysis?.counts.vagueTerms ?? 0,
      contradictions: decisions.filter((d) => d.contradiction !== null && d.status !== 'Confirmed')
        .length,
    };
  }, [decisions, unmatchedClauses, analysis]);

  const liveInvariants = useMemo(() => {
    if (!analysis) return null;
    return validateInvariants(decisions, analysis.originalText);
  }, [analysis, decisions]);

  const handleOverrideDecision = useCallback(
    (decisionId: string, newStatus: DecisionLabel, note: string, quoteText?: string) => {
      setDecisions((prev) => {
        const next = prev.map((d) => {
          if (d.id !== decisionId) return d;
          const quotes =
            newStatus === 'Confirmed' && quoteText
              ? [
                  {
                    text: quoteText,
                    clauseText: quoteText,
                    start: analysis?.originalText.indexOf(quoteText) ?? -1,
                    end:
                      analysis && analysis.originalText.indexOf(quoteText) >= 0
                        ? analysis.originalText.indexOf(quoteText) + quoteText.length
                        : -1,
                    clauseStart: -1,
                    clauseEnd: -1,
                    clauseId: 'USER',
                    ruleId: 'MANUAL',
                    polarity: 'affirmative' as const,
                  },
                  ...d.quotes.filter((q) => q.text !== quoteText),
                ]
              : d.quotes;
          return {
            ...d,
            status: newStatus,
            quotes,
            contradiction: newStatus === 'Confirmed' ? null : d.contradiction,
            source: 'user_override' as const,
            overrideNote: note || undefined,
            explanation:
              newStatus === 'Confirmed'
                ? 'Manually confirmed by the reviewer.'
                : newStatus === 'Missing'
                ? 'Manually marked Missing by the reviewer.'
                : 'Manually marked Unclear by the reviewer.',
          };
        });
        syncDerivedArtifacts(next);
        return next;
      });
      showToast('Label updated (recorded as User override)');
    },
    [analysis, syncDerivedArtifacts, showToast]
  );

  const handleResetOverride = useCallback(
    (decisionId: string) => {
      const base = baseRuleDecisions.find((d) => d.id === decisionId);
      if (!base) return;
      setDecisions((prev) => {
        const next = prev.map((d) => (d.id === decisionId ? base : d));
        syncDerivedArtifacts(next);
        return next;
      });
      showToast('Reverted to rule engine label');
    },
    [baseRuleDecisions, syncDerivedArtifacts, showToast]
  );

  const handleAssignClause = useCallback(
    (unmatchedId: string, decisionId: string, label: 'Confirmed' | 'Unclear') => {
      const clause = unmatchedClauses.find((u) => u.id === unmatchedId);
      if (!clause) return;

      setUnmatchedClauses((prev) =>
        prev.map((u) =>
          u.id === unmatchedId
            ? { ...u, status: 'assigned', assignedDecisionId: decisionId, assignedLabel: label }
            : u
        )
      );

      setDecisions((prev) => {
        const next = prev.map((d) => {
          if (d.id !== decisionId) return d;
          const addedQuote = {
            text: clause.text,
            clauseText: clause.text,
            start: clause.start,
            end: clause.end,
            clauseStart: clause.start,
            clauseEnd: clause.end,
            clauseId: clause.id,
            ruleId: 'USER-ASSIGNED',
            polarity: label === 'Confirmed' ? ('affirmative' as const) : ('hedged' as const),
          };
          const mergedStatus: DecisionLabel =
            d.status === 'Missing'
              ? label
              : label === 'Unclear' || d.status === 'Unclear'
              ? 'Unclear'
              : 'Confirmed';
          return {
            ...d,
            status: mergedStatus,
            quotes: [...d.quotes, addedQuote],
            source: 'user_override' as const,
            overrideNote: `Includes assigned unmatched clause: "${clause.text}"`,
            explanation: `Updated with reviewer-assigned clause from Unmatched tray.`,
          };
        });
        syncDerivedArtifacts(next);
        return next;
      });

      const target = decisions.find((d) => d.id === decisionId);
      showToast(`Assigned clause to ${target?.shortLabel ?? decisionId}`);
    },
    [unmatchedClauses, decisions, syncDerivedArtifacts, showToast]
  );

  const handleDismissClause = useCallback(
    (unmatchedId: string) => {
      setUnmatchedClauses((prev) =>
        prev.map((u) => (u.id === unmatchedId ? { ...u, status: 'dismissed' } : u))
      );
      showToast('Marked clause out of scope');
    },
    [showToast]
  );

  const handleRestoreClause = useCallback(
    (unmatchedId: string) => {
      const target = unmatchedClauses.find((u) => u.id === unmatchedId);
      setUnmatchedClauses((prev) =>
        prev.map((u) =>
          u.id === unmatchedId
            ? {
                ...u,
                status: 'pending',
                assignedDecisionId: undefined,
                assignedLabel: undefined,
              }
            : u
        )
      );
      // If it was previously assigned to a decision, strip that assigned quote cleanly
      if (target && target.status === 'assigned' && target.assignedDecisionId) {
        setDecisions((prev) => {
          const next = prev.map((d) => {
            if (d.id !== target.assignedDecisionId) return d;
            const remainingQuotes = d.quotes.filter((q) => q.clauseId !== target.id);
            const base = baseRuleDecisions.find((b) => b.id === d.id);
            if (remainingQuotes.every((q) => q.ruleId !== 'USER-ASSIGNED') && base) {
              return base;
            }
            return { ...d, quotes: remainingQuotes };
          });
          syncDerivedArtifacts(next);
          return next;
        });
      }
      showToast('Restored unmatched clause');
    },
    [unmatchedClauses, baseRuleDecisions, syncDerivedArtifacts, showToast]
  );

  const handleSelectDecisionFromOriginal = useCallback((decisionId: string) => {
    setActiveTab('review');
    setMobilePane('workspace');
    setSelectedDecisionId(decisionId);
    window.setTimeout(() => {
      document.getElementById(`decision-${decisionId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 60);
    window.setTimeout(() => setSelectedDecisionId(null), 1600);
  }, []);

  const handleSelectUnmatchedFromOriginal = useCallback((unmatchedId: string) => {
    setActiveTab('unmatched');
    setMobilePane('workspace');
    setSelectedUnmatchedId(unmatchedId);
    window.setTimeout(() => {
      document.getElementById(`unmatched-${unmatchedId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 60);
    window.setTimeout(() => setSelectedUnmatchedId(null), 1600);
  }, []);

  const handleHighlightSpan = useCallback((start: number, end: number) => {
    setActiveHighlight({ start, end });
    setMobilePane('original');
    window.setTimeout(() => setActiveHighlight(null), 1800);
  }, []);

  const handleCopyBrief = useCallback(async () => {
    if (!analysis) return;
    const md = formatBriefAsMarkdown(
      briefItems,
      checklist,
      analysis.originalText,
      includeOriginalInExport
    );
    const ok = await copyToClipboard(md);
    showToast(ok ? 'Brief & checklist copied as Markdown' : 'Copy failed — select manually', ok ? 'ok' : 'error');
  }, [analysis, briefItems, checklist, includeOriginalInExport, showToast]);

  const handleDownloadBrief = useCallback(() => {
    if (!analysis) return;
    const md = formatBriefAsMarkdown(
      briefItems,
      checklist,
      analysis.originalText,
      includeOriginalInExport
    );
    downloadTextFile('briefready-draft.md', md);
    showToast('Downloaded briefready-draft.md');
  }, [analysis, briefItems, checklist, includeOriginalInExport, showToast]);

  const handleCopyQuestions = useCallback(async () => {
    const msg = formatQuestionsMessage(questions, questionTone);
    const ok = await copyToClipboard(msg);
    showToast(ok ? 'Client questions copied' : 'Copy failed — select manually', ok ? 'ok' : 'error');
  }, [questions, questionTone, showToast]);

  const selectedQuestionsCount = questions.filter((q) => q.included).length;

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)', color: 'var(--ink)' }}>
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onGoHome={() => setAnalysis(null)}
        onOpenSamples={() => setShowSamples(true)}
        onOpenInfo={(tab = 'pillars') => setInfoModalTab(tab)}
        hasActiveAnalysis={analysis !== null}
      />

      {!analysis ? (
        <IntakeView
          inputText={inputText}
          onChangeInput={setInputText}
          onAnalyze={handleAnalyze}
          samples={SAMPLES}
          onOpenSamples={() => setShowSamples(true)}
          onOpenInfo={(tab = 'architecture') => setInfoModalTab(tab)}
        />
      ) : (
        <div className="animate-fade-in-up">
          <SummaryStrip
            counts={liveCounts}
            pendingUnmatched={liveCounts.unmatched}
            invariants={liveInvariants ?? analysis.invariants}
            durationMs={analysis.durationMs}
            truncated={analysis.truncated}
            onEditInput={() => setAnalysis(null)}
            onCopyQuestions={handleCopyQuestions}
            onCopyBrief={handleCopyBrief}
            onOpenIntegrity={() => setInfoModalTab('pillars')}
          />

          <main className="mx-auto max-w-[1440px] px-4 pb-16 pt-4 sm:px-6">
            {/* Mobile pane toggle (< lg) */}
            <div
              className="mb-3 grid grid-cols-2 rounded-xl border p-1 lg:hidden"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border)',
              }}
            >
              <button
                type="button"
                onClick={() => setMobilePane('original')}
                className="focus-ring rounded-lg py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: mobilePane === 'original' ? 'var(--surface)' : 'transparent',
                  color: mobilePane === 'original' ? 'var(--ink)' : 'var(--ink-muted)',
                  boxShadow: mobilePane === 'original' ? 'var(--shadow-sm)' : 'none',
                }}
              >
                Original request
              </button>
              <button
                type="button"
                onClick={() => setMobilePane('workspace')}
                className="focus-ring rounded-lg py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: mobilePane === 'workspace' ? 'var(--surface)' : 'transparent',
                  color: mobilePane === 'workspace' ? 'var(--ink)' : 'var(--ink-muted)',
                  boxShadow: mobilePane === 'workspace' ? 'var(--shadow-sm)' : 'none',
                }}
              >
                Review &amp; brief
              </button>
            </div>

            <div className="grid gap-5 lg:grid-cols-[minmax(330px,40%)_1fr] lg:items-start">
              <div
                className={
                  mobilePane === 'workspace'
                    ? 'hidden lg:sticky lg:top-[76px] lg:block'
                    : 'block lg:sticky lg:top-[76px]'
                }
              >
                <OriginalPane
                  originalText={analysis.originalText}
                  decisions={decisions}
                  unmatchedClauses={unmatchedClauses}
                  vagueSpans={analysis.vagueSpans}
                  activeHighlight={activeHighlight}
                  onSelectDecision={handleSelectDecisionFromOriginal}
                  onSelectUnmatched={handleSelectUnmatchedFromOriginal}
                />
              </div>

              <section
                aria-label="Brief review workspace"
                className={mobilePane === 'original' ? 'hidden lg:block' : 'block'}
              >
                <div
                  role="tablist"
                  aria-label="Review sections"
                  className="mb-4 flex flex-wrap gap-1 rounded-xl border p-1"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border)',
                  }}
                >
                  {(
                    [
                      {
                        id: 'review',
                        label: 'Review',
                        count: decisions.length,
                        Icon: ListChecks,
                      },
                      {
                        id: 'unmatched',
                        label: 'Unmatched',
                        count: liveCounts.unmatched,
                        Icon: FileSearch2,
                      },
                      {
                        id: 'brief',
                        label: 'Brief & Checklist',
                        count: briefItems.filter((b) => b.value !== TO_BE_CONFIRMED).length,
                        Icon: CheckSquare,
                      },
                      {
                        id: 'questions',
                        label: 'Questions',
                        count: selectedQuestionsCount,
                        Icon: MessageSquareQuote,
                      },
                    ] as const
                  ).map(({ id, label, count, Icon }) => {
                    const active = activeTab === id;
                    return (
                      <button
                        key={id}
                        role="tab"
                        aria-selected={active}
                        type="button"
                        onClick={() => setActiveTab(id)}
                        className="focus-ring inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-all sm:flex-initial"
                        style={{
                          backgroundColor: active ? 'var(--surface)' : 'transparent',
                          color: active ? 'var(--ink)' : 'var(--ink-muted)',
                          boxShadow: active ? 'var(--shadow-sm)' : 'none',
                        }}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{label}</span>
                        <span
                          className="font-mono-meta rounded-full px-1.5 py-0.2 text-[10px]"
                          style={{
                            backgroundColor:
                              id === 'unmatched' && count > 0
                                ? 'var(--unclear-bg)'
                                : active
                                ? 'var(--bg-subtle)'
                                : 'transparent',
                            color:
                              id === 'unmatched' && count > 0
                                ? 'var(--unclear-fg)'
                                : 'var(--ink-muted)',
                          }}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {activeTab === 'review' && (
                  <ReviewTab
                    decisions={decisions}
                    selectedDecisionId={selectedDecisionId}
                    onHighlightSpan={handleHighlightSpan}
                    onOverrideDecision={handleOverrideDecision}
                    onResetOverride={handleResetOverride}
                  />
                )}

                {activeTab === 'unmatched' && (
                  <UnmatchedTab
                    unmatchedClauses={unmatchedClauses}
                    decisions={decisions}
                    selectedUnmatchedId={selectedUnmatchedId}
                    onHighlightSpan={handleHighlightSpan}
                    onAssignClause={handleAssignClause}
                    onDismissClause={handleDismissClause}
                    onRestoreClause={handleRestoreClause}
                  />
                )}

                {activeTab === 'brief' && (
                  <BriefTab
                    briefItems={briefItems}
                    checklist={checklist}
                    includeOriginalInExport={includeOriginalInExport}
                    onToggleIncludeOriginal={() => setIncludeOriginalInExport((v) => !v)}
                    onUpdateBriefValue={(decisionId, value) =>
                      setBriefItems((prev) =>
                        prev.map((item) =>
                          item.decisionId === decisionId
                            ? {
                                ...item,
                                value,
                                isPlaceholder: value.trim() === TO_BE_CONFIRMED,
                              }
                            : item
                        )
                      )
                    }
                    onToggleChecklist={(id) =>
                      setChecklist((prev) =>
                        prev.map((c) => (c.id === id ? { ...c, checked: !c.checked } : c))
                      )
                    }
                    onUpdateChecklistLabel={(id, label) =>
                      setChecklist((prev) =>
                        prev.map((c) => (c.id === id ? { ...c, label } : c))
                      )
                    }
                    onAddChecklistItem={(label) =>
                      setChecklist((prev) => [
                        ...prev,
                        {
                          id: `CHK-CUSTOM-${Date.now()}`,
                          label,
                          status: 'Custom',
                          checked: false,
                          isCustom: true,
                        },
                      ])
                    }
                    onDeleteChecklistItem={(id) =>
                      setChecklist((prev) => prev.filter((c) => c.id !== id))
                    }
                    onResetDraft={() => {
                      syncDerivedArtifacts(decisions);
                      showToast('Draft brief and checklist reset from review');
                    }}
                    onCopyBrief={handleCopyBrief}
                    onDownloadBrief={handleDownloadBrief}
                  />
                )}

                {activeTab === 'questions' && (
                  <QuestionsTab
                    questions={questions}
                    tone={questionTone}
                    onChangeTone={setQuestionTone}
                    onToggleQuestion={(id) =>
                      setQuestions((prev) =>
                        prev.map((q) => (q.id === id ? { ...q, included: !q.included } : q))
                      )
                    }
                    onUpdateQuestionText={(id, text) =>
                      setQuestions((prev) =>
                        prev.map((q) => (q.id === id ? { ...q, text } : q))
                      )
                    }
                    onCopyQuestions={handleCopyQuestions}
                  />
                )}
              </section>
            </div>
          </main>
        </div>
      )}

      {showSamples && (
        <SamplesModal
          samples={SAMPLES}
          onClose={() => setShowSamples(false)}
          onSelectSample={(sample) => {
            setInputText(sample.text);
            setShowSamples(false);
            handleAnalyze(sample.text);
          }}
        />
      )}

      {infoModalTab && (
        <InfoModal
          activeTab={infoModalTab}
          onChangeTab={setInfoModalTab}
          onClose={() => setInfoModalTab(null)}
          invariants={liveInvariants}
        />
      )}

      {toast && <Toast message={toast.message} tone={toast.tone} />}
    </div>
  );
}
