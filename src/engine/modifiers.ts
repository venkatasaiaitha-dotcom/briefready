import modifiersData from '../data/modifiers.json';
import vagueTermsData from '../data/vagueTerms.json';
import type {
  Clause,
  ModifierHit,
  ModifierKind,
  ModifiersConfig,
  VagueSpan,
  VagueTermConfig,
} from './types';

export const MODIFIERS_CONFIG = modifiersData as ModifiersConfig;
export const VAGUE_TERMS_CONFIG = vagueTermsData as VagueTermConfig[];

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildPhraseRegex(term: string): RegExp {
  const escaped = escapeRegex(term);
  const startsWord = /^[A-Za-z0-9]/.test(term);
  const endsWord = /[A-Za-z0-9]$/.test(term);
  const prefix = startsWord ? '\\b' : '';
  const suffix = endsWord ? '\\b' : '';
  return new RegExp(`${prefix}${escaped}${suffix}`, 'gi');
}

// Sort longest phrases first so "don't need" matches before "no" and "as soon as possible" before "soon".
const SORTED_NEGATIONS = [...MODIFIERS_CONFIG.negations].sort((a, b) => b.length - a.length);
const SORTED_HEDGES = [...MODIFIERS_CONFIG.hedges].sort((a, b) => b.length - a.length);
const SORTED_CONTRADICTIONS = [...MODIFIERS_CONFIG.contradictionCues].sort((a, b) => b.length - a.length);
const SORTED_QUESTION_CUES = [...MODIFIERS_CONFIG.questionCues].sort((a, b) => b.length - a.length);
const SORTED_VAGUE = [...VAGUE_TERMS_CONFIG].sort((a, b) => b.term.length - a.term.length);

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function findNonOverlappingHits(
  clause: Clause,
  terms: string[],
  kind: ModifierKind
): ModifierHit[] {
  const hits: ModifierHit[] = [];
  for (const term of terms) {
    const re = buildPhraseRegex(term);
    let m: RegExpExecArray | null;
    while ((m = re.exec(clause.text)) !== null) {
      const start = clause.start + m.index;
      const end = start + m[0].length;
      if (hits.some((existing) => overlaps(start, end, existing.start, existing.end))) {
        continue;
      }
      hits.push({
        kind,
        term: term.toLowerCase(),
        start,
        end,
        clauseId: clause.id,
      });
    }
  }
  return hits.sort((a, b) => a.start - b.start);
}

// Guard common non-negation idioms like "no rush" vs real negation.
const IGNORED_NEGATION_FOLLOWERS = /\bno\s+(?:rush|problem|worries|issue|issues|preference|preferences)\b/gi;

// Guard "fast" when preceded by "load"/"loading"/"site loads" (performance constraint, not vague deadline).
const NON_VAGUE_FAST_CONTEXT_RE = /\b(?:load(?:s|ing)?|page\s+load|performance|response)\s+fast\b|\bfast\s+(?:load(?:ing)?|performance)\b/gi;

export function detectClauseModifiers(clause: Clause): ModifierHit[] {
  const rawNegations = findNonOverlappingHits(clause, SORTED_NEGATIONS, 'negation');
  const ignoredRanges: Array<{ start: number; end: number }> = [];
  IGNORED_NEGATION_FOLLOWERS.lastIndex = 0;
  let ig: RegExpExecArray | null;
  while ((ig = IGNORED_NEGATION_FOLLOWERS.exec(clause.text)) !== null) {
    ignoredRanges.push({
      start: clause.start + ig.index,
      end: clause.start + ig.index + ig[0].length,
    });
  }
  const negations = rawNegations.filter(
    (hit) => !ignoredRanges.some((r) => overlaps(hit.start, hit.end, r.start, r.end))
  );

  // Avoid matching "around" inside non-hedge phrasing? Keeping simple & transparent for now.
  const hedges = findNonOverlappingHits(clause, SORTED_HEDGES, 'hedge');
  const contradictions = findNonOverlappingHits(clause, SORTED_CONTRADICTIONS, 'contradiction');
  const questions = findNonOverlappingHits(clause, SORTED_QUESTION_CUES, 'question');

  // If a question phrase matched inside hedges ("could we"), keep both markers clearly typed.
  const all: ModifierHit[] = [...negations, ...hedges, ...contradictions, ...questions];
  if (clause.isQuestion && questions.length === 0) {
    all.push({
      kind: 'question',
      term: '?',
      start: Math.max(clause.start, clause.end - 1),
      end: clause.end,
      clauseId: clause.id,
    });
  }
  return all.sort((a, b) => a.start - b.start);
}

export function detectVagueSpans(clause: Clause): VagueSpan[] {
  const spans: VagueSpan[] = [];
  const ignoredFastRanges: Array<{ start: number; end: number }> = [];
  NON_VAGUE_FAST_CONTEXT_RE.lastIndex = 0;
  let fm: RegExpExecArray | null;
  while ((fm = NON_VAGUE_FAST_CONTEXT_RE.exec(clause.text)) !== null) {
    ignoredFastRanges.push({
      start: clause.start + fm.index,
      end: clause.start + fm.index + fm[0].length,
    });
  }

  for (const cfg of SORTED_VAGUE) {
    const re = buildPhraseRegex(cfg.term);
    let m: RegExpExecArray | null;
    while ((m = re.exec(clause.text)) !== null) {
      const start = clause.start + m.index;
      const end = start + m[0].length;
      if (cfg.term === 'fast' && ignoredFastRanges.some((r) => overlaps(start, end, r.start, r.end))) {
        continue;
      }
      if (spans.some((s) => overlaps(start, end, s.start, s.end))) {
        continue;
      }
      // Guard "some" when it is part of "somebody" (already handled by \b) or "simple" already ok.
      spans.push({
        term: cfg.term,
        phrase: clause.text.slice(m.index, m.index + m[0].length),
        category: cfg.category,
        probe: cfg.probe,
        start,
        end,
        clauseId: clause.id,
      });
    }
  }
  return spans.sort((a, b) => a.start - b.start);
}

export function escapeForRegex(str: string): string {
  return escapeRegex(str);
}
