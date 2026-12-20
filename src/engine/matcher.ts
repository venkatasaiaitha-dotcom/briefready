import decisionsData from '../data/decisions.json';
import type {
  Clause,
  DecisionConfig,
  DecisionRuleConfig,
  ModifierHit,
  RuleMatch,
  VagueSpan,
} from './types';
import { escapeForRegex } from './modifiers';

export const DECISIONS_CONFIG = decisionsData as DecisionConfig[];

function compileRulePatterns(rule: DecisionRuleConfig): RegExp[] {
  if (rule.type === 'phrase' && rule.terms) {
    const sorted = [...rule.terms].sort((a, b) => b.length - a.length);
    return sorted.map((term) => {
      const escaped = escapeForRegex(term);
      const startsWord = /^[A-Za-z0-9]/.test(term);
      const endsWord = /[A-Za-z0-9]$/.test(term);
      return new RegExp(`${startsWord ? '\\b' : ''}${escaped}${endsWord ? '\\b' : ''}`, 'gi');
    });
  }
  if (rule.type === 'regex' && rule.pattern) {
    // Respect case sensitivity only for rules intentionally targeting capitalized names if needed;
    // 'gi' keeps matching reliable on messy lowercase chat/email input.
    return [new RegExp(rule.pattern, 'gi')];
  }
  return [];
}

const COMPILED_RULES = DECISIONS_CONFIG.map((decision) => ({
  decision,
  rules: decision.rules.map((rule) => ({
    rule,
    patterns: compileRulePatterns(rule),
  })),
}));

// Check if a modifier applies directly to a matched phrase inside a clause.
// Negation/hedge before the match (or trailing "not needed"/"later"/"TBD") scopes to it;
// for short clauses (<120 chars), a clause-level hedge/negation applies unless another affirmative
// phrase clearly stands separated — which our clause splitter already handles for "but"/"however"/";".
const TRAILING_NEGATIONS = new Set([
  'not needed',
  'not required',
  'not necessary',
  'not included',
  'not part of',
  'out of scope',
  'excluded',
]);

function isModifierRelevantToMatch(
  hit: ModifierHit,
  matchStart: number,
  matchEnd: number,
  clause: Clause,
  decisionId: string
): boolean {
  if (hit.clauseId !== clause.id) return false;
  if (hit.kind === 'question') return true;
  if (hit.kind === 'contradiction') return true;

  // Negation: prefix negations ("no", "don't need", "without") scope FORWARD only,
  // preventing "and no WordPress" from bleeding backward onto "fast loading".
  // Trailing negations ("not needed", "not required", "excluded") may scope backward.
  if (hit.kind === 'negation') {
    const inside = hit.start >= matchStart - 2 && hit.end <= matchEnd + 2;
    const textBetween =
      hit.end <= matchStart ? clause.text.slice(hit.end - clause.start, matchStart - clause.start) : '';
    const crossesBoundary = /[,;]/.test(textBetween);
    const before = hit.end <= matchStart && matchStart - hit.end <= 42 && !crossesBoundary;
    const textAfter =
      hit.start >= matchEnd ? clause.text.slice(matchEnd - clause.start, hit.start - clause.start) : '';
    const afterTrailing =
      TRAILING_NEGATIONS.has(hit.term) &&
      hit.start >= matchEnd &&
      hit.start - matchEnd <= 32 &&
      !/[,;]/.test(textAfter);
    return inside || before || afterTrailing;
  }

  // Hedge: applies across the clause for scope/timeline/budget/design items,
  // e.g. "Maybe a shop later if budget allows" or "Not sure about the deadline yet".
  if (hit.kind === 'hedge') {
    const inside = hit.start >= matchStart - 2 && hit.end <= matchEnd + 2;
    const nearby =
      (hit.end <= matchStart && matchStart - hit.end <= 65) ||
      (hit.start >= matchEnd && hit.start - matchEnd <= 65);
    if (inside || nearby) return true;
    // Also catch clause-wide uncertainty like "not sure" for deadline/features/content
    if (['deadline', 'features', 'pages', 'content', 'budget', 'design'].includes(decisionId)) {
      return clause.text.length <= 130;
    }
    return false;
  }

  return false;
}

function isVagueRelevantToDecision(
  vague: VagueSpan,
  matchStart: number,
  matchEnd: number,
  decisionId: string
): boolean {
  // Exact overlap with the matched phrase (e.g., "modern website", "ASAP", "a few pages", "basic features")
  if (vague.start < matchEnd + 4 && vague.end > matchStart - 4) return true;

  // Category alignment within the same clause (e.g., "Build a modern website quickly":
  // "modern" aligns with design, "quickly" aligns with deadline).
  if (decisionId === 'design' && vague.category === 'style') return true;
  if (decisionId === 'deadline' && vague.category === 'timeline') return true;
  if (decisionId === 'budget' && vague.category === 'budget') return true;
  if ((decisionId === 'pages' || decisionId === 'features') && vague.category === 'scope') {
    return vague.start < matchEnd + 24 && vague.end > matchStart - 24;
  }
  return false;
}

function buildMatchExplanation(
  decision: DecisionConfig,
  ruleId: string,
  phrase: string,
  isNegated: boolean,
  isHedged: boolean,
  isVague: boolean,
  isQuestion: boolean,
  vagueHits: VagueSpan[],
  mods: ModifierHit[]
): string {
  const parts: string[] = [`Matched ${decision.shortLabel} via rule ${ruleId} on "${phrase}".`];
  if (isNegated) {
    const negs = mods.filter((m) => m.kind === 'negation').map((m) => `"${m.term}"`);
    parts.push(`Negation cue detected (${negs.join(', ') || 'exclusion'}), so it is not treated as a confirmed inclusion.`);
  }
  if (isHedged) {
    const hdgs = mods.filter((m) => m.kind === 'hedge').map((m) => `"${m.term}"`);
    parts.push(`Hedged or tentative wording detected (${hdgs.join(', ') || 'uncertain'}), marking this Unclear.`);
  }
  if (isVague) {
    const vs = vagueHits.map((v) => `"${v.term}"`);
    parts.push(
      vs.length > 0
        ? `Vague term flagged (${vs.join(', ')}), which needs a concrete answer.`
        : `Rule flags this phrasing as too vague to confirm.`
    );
  }
  if (isQuestion) {
    parts.push(`Written as a question rather than a settled commitment.`);
  }
  if (!isNegated && !isHedged && !isVague && !isQuestion) {
    parts.push(`Stated affirmatively with no negation, hedge, or vague modifier in this clause.`);
  }
  return parts.join(' ');
}

function spansOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function matchClauses(
  clauses: Clause[],
  modifiersByClause: Map<string, ModifierHit[]>,
  vagueByClause: Map<string, VagueSpan[]>,
  originalText: string
): { matches: RuleMatch[]; matchedClauseIds: Set<string> } {
  const matches: RuleMatch[] = [];
  const matchedClauseIds = new Set<string>();
  let matchCounter = 0;

  for (const clause of clauses) {
    const clauseMods = modifiersByClause.get(clause.id) ?? [];
    const clauseVague = vagueByClause.get(clause.id) ?? [];

    for (const { decision, rules } of COMPILED_RULES) {
      const decisionClauseHits: Array<{
        start: number;
        end: number;
        rule: DecisionRuleConfig;
      }> = [];

      for (const { rule, patterns } of rules) {
        for (const regex of patterns) {
          regex.lastIndex = 0;
          let m: RegExpExecArray | null;
          while ((m = regex.exec(clause.text)) !== null) {
            if (!m[0] || m[0].trim().length === 0) continue;
            // Guard: "fast loading" / "fast page load" is a performance constraint, not a vague deadline
            if (decision.id === 'deadline' && m[0].toLowerCase() === 'fast') {
              const context = clause.text.slice(
                Math.max(0, m.index - 12),
                Math.min(clause.text.length, m.index + m[0].length + 12)
              );
              if (/\b(?:load(?:s|ing)?|performance|response)\b/i.test(context)) {
                continue;
              }
            }
            const start = clause.start + m.index;
            const end = start + m[0].length;
            // Avoid overlapping duplicates for the exact same decision inside the same clause
            const duplicate = decisionClauseHits.some((h) => spansOverlap(start, end, h.start, h.end));
            if (duplicate) continue;

            // Special guard: in "Build a modern website quickly", "modern" matches design (DS-03) and
            // "Build a modern website" matches project_type (PT-04). Keep project_type CONFIRMED
            // because the deliverable ("website") IS explicitly stated even though "modern" is vague!
            decisionClauseHits.push({ start, end, rule });
          }
        }
      }

      for (const hit of decisionClauseHits) {
        const phrase = originalText.slice(hit.start, hit.end);
        // Double-guard project_type: vague adjectives ("modern", "simple", "clean", "sleek", "fresh")
        // describe the DESIGN, not ambiguity over whether a website/app is wanted.
        const relevantVague =
          decision.id === 'project_type'
            ? []
            : clauseVague.filter((v) =>
                isVagueRelevantToDecision(v, hit.start, hit.end, decision.id)
              );

        const relevantMods = clauseMods.filter((mod) =>
          isModifierRelevantToMatch(mod, hit.start, hit.end, clause, decision.id)
        );

        // Guard: "no X needed" inside a compound clause like "with a contact form, no blog"
        // (clause splitter already splits after comma+conjunction, not always comma+"no").
        // Guard "build ... no WordPress": "no WordPress" is a technical constraint, NOT a negated project_type.
        let isNegated = relevantMods.some((mod) => mod.kind === 'negation');
        if (decision.id === 'constraints' && /\bno\s+(wordpress|wix|squarespace)\b/i.test(phrase)) {
          // Explicit constraint against a platform is actually a confirmed constraint!
          isNegated = false;
        }
        // Guard: "without a blog" inside "build a landing page without a blog" shouldn't negate project_type.
        if (decision.id === 'project_type' && isNegated) {
          const negationBeforeMatch = relevantMods.some(
            (mod) => mod.kind === 'negation' && mod.end <= hit.start
          );
          if (!negationBeforeMatch) {
            isNegated = false;
          }
        }
        // Guard: "No X" on a deadline/budget phrase like "no rush" already filtered in modifiers.ts.

        // Guard: "I'll send copy and photos" vs "who provides images is still TBD"
        const isHedged =
          Boolean(hit.rule.forceHedge) || relevantMods.some((mod) => mod.kind === 'hedge');

        const isVague =
          Boolean(hit.rule.forceVague) ||
          relevantVague.length > 0 ||
          (Boolean(hit.rule.checkVague) &&
            clauseVague.some((v) => v.category === 'timeline' || v.category === 'budget'));

        const isQuestion = clause.isQuestion || relevantMods.some((mod) => mod.kind === 'question');
        const hasContradictionCue = relevantMods.some((mod) => mod.kind === 'contradiction');

        // Special guard for deadline: if a clause matches bare word "deadline" / "launch date"
        // without any date OR vague time term (e.g., "Deadline is flexible" vs "Not sure about the deadline yet"),
        // ensure vague/hedge catches it; if purely generic mention "deadline" with no date, mark vague!
        let adjustedVague = isVague;
        if (
          decision.id === 'deadline' &&
          hit.rule.id === 'DL-06' &&
          !isHedged &&
          !/\b(20\d{2}|\d{1,2}\/\d{1,2}|monday|tuesday|wednesday|thursday|friday|saturday|sunday|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|weeks?|days?|months?)\b/i.test(
            clause.text
          )
        ) {
          adjustedVague = true;
        }

        // Special guard for budget: bare "budget" mention with no number (e.g., "Budget is tight") is vague.
        if (
          decision.id === 'budget' &&
          hit.rule.id === 'BG-04' &&
          !/\d/.test(clause.text)
        ) {
          adjustedVague = true;
        }

        // Special guard for design: DS-03 matches subjective adjectives directly ("modern", "clean", "warm", "calm"),
        // which are inherently Unclear unless accompanied by concrete refs (Figma / style guide / URL).
        if (decision.id === 'design' && (hit.rule.id === 'DS-03' || hit.rule.id === 'DS-04')) {
          adjustedVague = true;
        }

        // Special guard for CT-02 ("who provides ..."): always treated as question/unclear when phrased as a question.
        // Special guard for approval AP-03 bare keyword without a clear owner: mark unclear if vague/question.
        if (decision.id === 'pages' && hit.rule.id === 'PG-05' && clause.text.trim().length < 10) {
          adjustedVague = true;
        }

        matchCounter++;
        const match: RuleMatch = {
          id: `M${String(matchCounter).padStart(3, '0')}`,
          ruleId: hit.rule.id,
          decisionId: decision.id,
          phrase,
          start: hit.start,
          end: hit.end,
          clauseId: clause.id,
          clauseText: clause.text,
          clauseStart: clause.start,
          clauseEnd: clause.end,
          modifiers: relevantMods,
          vagueHits: relevantVague,
          isNegated,
          isHedged,
          isVague: adjustedVague,
          isQuestion,
          hasContradictionCue,
          explanation: buildMatchExplanation(
            decision,
            hit.rule.id,
            phrase,
            isNegated,
            isHedged,
            adjustedVague,
            isQuestion,
            relevantVague,
            relevantMods
          ),
        };

        matches.push(match);
        matchedClauseIds.add(clause.id);
      }
    }
  }

  return { matches, matchedClauseIds };
}
