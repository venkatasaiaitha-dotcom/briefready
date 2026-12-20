import { splitIntoClauses } from './splitter';
import { detectClauseModifiers, detectVagueSpans } from './modifiers';
import { DECISIONS_CONFIG, matchClauses } from './matcher';
import { scoreDecision } from './scorer';
import type {
  AnalysisResult,
  ContradictionAlert,
  DecisionResult,
  InvariantReport,
  ModifierHit,
  UnmatchedClause,
  VagueSpan,
} from './types';

export const MAX_REQUEST_LENGTH = 10000;
export const ENGINE_VERSION = '0.2.0-rules';

export function validateInvariants(
  decisions: DecisionResult[],
  originalText: string
): InvariantReport {
  const issues: string[] = [];
  let unsupportedConfirmedCount = 0;
  let invalidQuoteCount = 0;

  for (const d of decisions) {
    if (d.status === 'Confirmed') {
      if (d.quotes.length === 0) {
        unsupportedConfirmedCount++;
        issues.push(`Decision "${d.id}" is Confirmed with zero supporting quotes.`);
      } else if (d.source === 'rule') {
        const hasValidQuote = d.quotes.some(
          (q) => q.text.trim().length > 0 && originalText.includes(q.text)
        );
        if (!hasValidQuote) {
          unsupportedConfirmedCount++;
          issues.push(`Decision "${d.id}" has no verbatim supporting quote in the source text.`);
        }
      }
    }

    if (d.source === 'rule') {
      for (const q of d.quotes) {
        if (!originalText.includes(q.text)) {
          invalidQuoteCount++;
          issues.push(`Quote "${q.text}" in "${d.id}" does not appear verbatim in input.`);
        }
      }
    }
  }

  return {
    unsupportedConfirmedCount,
    invalidQuoteCount,
    passed: unsupportedConfirmedCount === 0 && invalidQuoteCount === 0,
    issues,
  };
}

export function analyzeRequest(rawInput: string): AnalysisResult {
  const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  // Normalize CRLF -> LF while preserving exact indices inside the analyzed text
  const normalized = rawInput.replace(/\r\n/g, '\n');
  const originalLength = normalized.length;
  const truncated = originalLength > MAX_REQUEST_LENGTH;
  const originalText = truncated ? normalized.slice(0, MAX_REQUEST_LENGTH) : normalized;

  const clauses = splitIntoClauses(originalText);

  const modifiersByClause = new Map<string, ModifierHit[]>();
  const vagueByClause = new Map<string, VagueSpan[]>();
  const allVagueSpans: VagueSpan[] = [];

  for (const clause of clauses) {
    modifiersByClause.set(clause.id, detectClauseModifiers(clause));
    const vague = detectVagueSpans(clause);
    vagueByClause.set(clause.id, vague);
    allVagueSpans.push(...vague);
  }

  const { matches, matchedClauseIds } = matchClauses(
    clauses,
    modifiersByClause,
    vagueByClause,
    originalText
  );

  const decisions: DecisionResult[] = DECISIONS_CONFIG.map((cfg) => {
    const decisionMatches = matches.filter((m) => m.decisionId === cfg.id);
    return scoreDecision(cfg, decisionMatches, originalText, clauses);
  });

  const contradictions: ContradictionAlert[] = decisions
    .map((d) => d.contradiction)
    .filter((c): c is ContradictionAlert => c !== null);

  const unmatchedClauses: UnmatchedClause[] = clauses
    .filter((c) => !matchedClauseIds.has(c.id))
    .map((c) => ({
      id: `U-${c.id}`,
      text: c.text,
      start: c.start,
      end: c.end,
      status: 'pending',
    }));

  const invariants = validateInvariants(decisions, originalText);

  const confirmed = decisions.filter((d) => d.status === 'Confirmed').length;
  const unclear = decisions.filter((d) => d.status === 'Unclear').length;
  const missing = decisions.filter((d) => d.status === 'Missing').length;

  const endMs = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    originalText,
    truncated,
    originalLength,
    maxLength: MAX_REQUEST_LENGTH,
    clauses,
    decisions,
    unmatchedClauses,
    vagueSpans: allVagueSpans,
    contradictions,
    counts: {
      confirmed,
      unclear,
      missing,
      unmatched: unmatchedClauses.length,
      vagueTerms: allVagueSpans.length,
      contradictions: contradictions.length,
    },
    invariants,
    durationMs: Math.max(0.01, Math.round((endMs - startMs) * 100) / 100),
    engineVersion: ENGINE_VERSION,
  };
}
