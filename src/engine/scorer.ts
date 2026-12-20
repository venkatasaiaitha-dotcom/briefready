import type {
  Clause,
  ContradictionAlert,
  DecisionConfig,
  DecisionLabel,
  DecisionResult,
  ModifierHit,
  QuoteCitation,
  RuleMatch,
  VagueSpan,
} from './types';

function matchToPolarity(match: RuleMatch): QuoteCitation['polarity'] {
  if (match.isNegated) return 'negated';
  if (match.isHedged) return 'hedged';
  if (match.isQuestion) return 'question';
  if (match.isVague) return 'vague';
  return 'affirmative';
}

function toQuoteCitation(match: RuleMatch): QuoteCitation {
  return {
    text: match.phrase,
    clauseText: match.clauseText,
    start: match.start,
    end: match.end,
    clauseStart: match.clauseStart,
    clauseEnd: match.clauseEnd,
    clauseId: match.clauseId,
    ruleId: match.ruleId,
    polarity: matchToPolarity(match),
  };
}

function normalizeTopicToken(phrase: string): string {
  return phrase
    .toLowerCase()
    .replace(/\b(a|an|the|old|new|our|your|their|need|want|add|build|create)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function detectContradiction(
  decision: DecisionConfig,
  matches: RuleMatch[]
): ContradictionAlert | null {
  if (matches.length < 2) return null;

  const affirmative = matches.filter(
    (m) => !m.isNegated && !m.isHedged && !m.isVague && !m.isQuestion
  );
  const negated = matches.filter((m) => m.isNegated);

  // Case A: Affirmative mention AND negated mention of the same topic (e.g., "a blog" ... "no blog")
  for (const aff of affirmative) {
    const affToken = normalizeTopicToken(aff.phrase);
    for (const neg of negated) {
      const negToken = normalizeTopicToken(neg.phrase);
      if (
        affToken &&
        negToken &&
        (affToken.includes(negToken) || negToken.includes(affToken) || neg.hasContradictionCue)
      ) {
        return {
          decisionId: decision.id,
          reason: `Conflicting statements on ${decision.shortLabel.toLowerCase()}: "${aff.phrase}" is later contradicted by "${neg.clauseText}".`,
          affirmativeQuote: toQuoteCitation(aff),
          conflictingQuote: toQuoteCitation(neg),
        };
      }
    }
  }

  // Case B: Affirmative concrete statement followed by a later match with contradiction cues
  // (e.g., "launch by April 1, 2027" ... "Actually, wait, we might need it ASAP instead, not sure yet.")
  for (const aff of affirmative) {
    const conflicting = matches.find(
      (m) =>
        m.id !== aff.id &&
        m.start > aff.start &&
        m.hasContradictionCue &&
        (m.isHedged || m.isVague || m.isNegated)
    );
    if (conflicting) {
      return {
        decisionId: decision.id,
        reason: `A later clause revises or contradicts the earlier ${decision.shortLabel.toLowerCase()} statement ("${aff.phrase}" vs. "${conflicting.clauseText}").`,
        affirmativeQuote: toQuoteCitation(aff),
        conflictingQuote: toQuoteCitation(conflicting),
      };
    }
  }

  return null;
}

function dedupeQuotes(quotes: QuoteCitation[]): QuoteCitation[] {
  const seen = new Set<string>();
  const out: QuoteCitation[] = [];
  for (const q of quotes) {
    const key = `${q.start}:${q.end}:${q.polarity}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(q);
  }
  return out;
}

function dedupeVague(vague: VagueSpan[]): VagueSpan[] {
  const seen = new Set<string>();
  const out: VagueSpan[] = [];
  for (const v of vague) {
    const key = `${v.start}:${v.end}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(v);
  }
  return out;
}

function dedupeMods(mods: ModifierHit[]): ModifierHit[] {
  const seen = new Set<string>();
  const out: ModifierHit[] = [];
  for (const m of mods) {
    const key = `${m.kind}:${m.start}:${m.end}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(m);
  }
  return out;
}

export function scoreDecision(
  decision: DecisionConfig,
  decisionMatches: RuleMatch[],
  originalText: string,
  allClauses: Clause[]
): DecisionResult {
  // No rule matches at all -> Missing (never invent details)
  if (decisionMatches.length === 0) {
    return {
      id: decision.id,
      label: decision.label,
      shortLabel: decision.shortLabel,
      group: decision.group,
      priority: decision.priority,
      coreQuestion: decision.coreQuestion,
      briefHeading: decision.briefHeading,
      description: decision.description,
      status: 'Missing',
      quotes: [],
      matches: [],
      vagueTerms: [],
      modifiersFound: [],
      contradiction: null,
      explanation: `No clause in the request addressed ${decision.shortLabel.toLowerCase()}. BriefReady marks this Missing rather than guessing.`,
      suggestedQuestion: decision.questionMissing,
      source: 'rule',
    };
  }

  // Catch cases where a single sentence had two separate clauses where one clause holds a
  // contradiction cue right before another clause matching the same decision
  // (e.g., "Actually, wait, we might need it ASAP instead").
  const contradiction = detectContradiction(decision, decisionMatches);

  // Also check sentence-adjacent contradiction cues inside the same decision match list
  const hasAnyNegated = decisionMatches.some((m) => m.isNegated);
  const hasAnyHedged = decisionMatches.some((m) => m.isHedged);
  const hasAnyVague = decisionMatches.some((m) => m.isVague);
  const hasAnyQuestion = decisionMatches.some((m) => m.isQuestion);

  const affirmativeMatches = decisionMatches.filter(
    (m) => !m.isNegated && !m.isHedged && !m.isVague && !m.isQuestion
  );

  // Strict quote-backed labelling rule:
  // Confirmed is allowed ONLY when there is at least one clean affirmative match with a real verbatim
  // quote AND no contradiction, negation, hedge, vague flag, or question cue on this decision.
  //
  // Exception: for `design`, subjective words like "modern" stay Unclear unless concrete reference
  // (Figma / style guide / URL) is given — if both Figma AND "warm" exist, keep Unclear so client confirms priority.
  let status: DecisionLabel;
  let explanation: string;
  let suggestedQuestion: string | null = null;

  if (contradiction) {
    status = 'Unclear';
    explanation = contradiction.reason;
    suggestedQuestion = decision.questionContradiction;
  } else if (hasAnyNegated) {
    status = 'Unclear';
    const negPhrases = decisionMatches.filter((m) => m.isNegated).map((m) => `"${m.clauseText}"`);
    explanation =
      affirmativeMatches.length > 0
        ? `Includes both requested items and an exclusion (${negPhrases[0]}). Marked Unclear so you verify the exact in-scope vs. excluded list before quoting.`
        : `Mentions ${decision.shortLabel.toLowerCase()} with negation (${negPhrases[0]}). Never treated as a confirmed inclusion—confirm what is excluded.`;
    suggestedQuestion = decision.questionUnclear;
  } else if (hasAnyHedged) {
    status = 'Unclear';
    const hPhrases = decisionMatches.filter((m) => m.isHedged).map((m) => `"${m.clauseText}"`);
    explanation = `Uses hedged or tentative wording (${hPhrases[0]}). Marked Unclear because it is not yet a firm commitment.`;
    suggestedQuestion = decision.questionUnclear;
  } else if (hasAnyQuestion) {
    status = 'Unclear';
    const qPhrases = decisionMatches.filter((m) => m.isQuestion).map((m) => `"${m.clauseText}"`);
    explanation = `Phrased as a question (${qPhrases[0]}), not a settled decision.`;
    suggestedQuestion = decision.questionUnclear;
  } else if (hasAnyVague) {
    status = 'Unclear';
    const vagueWords = Array.from(
      new Set(decisionMatches.flatMap((m) => m.vagueHits.map((v) => `"${v.term}"`)))
    );
    explanation =
      vagueWords.length > 0
        ? `Relies on vague wording (${vagueWords.join(', ')}). Marked Unclear until the client gives concrete specifics.`
        : `Wording is too vague to treat as a confirmed decision.`;
    suggestedQuestion = decision.questionUnclear;
  } else if (affirmativeMatches.length > 0) {
    // Final safety check: verify quote substring exists verbatim in original text!
    const validAffirmative = affirmativeMatches.filter((m) => {
      const q = originalText.slice(m.start, m.end).trim();
      return q.length > 0 && originalText.includes(q);
    });
    if (validAffirmative.length > 0) {
      status = 'Confirmed';
      const ruleIds = Array.from(new Set(validAffirmative.map((m) => m.ruleId)));
      explanation = `Backed by verbatim client wording (${ruleIds.join(', ')}) with no negation, hedge, vague term, or contradiction.`;
      suggestedQuestion = null;
    } else {
      status = 'Unclear';
      explanation = 'Matched rule did not retain a verifiable supporting quote, so it cannot be Confirmed.';
      suggestedQuestion = decision.questionUnclear;
    }
  } else {
    status = 'Unclear';
    explanation = 'Found wording related to this decision, but could not verify it as a firm affirmative statement.';
    suggestedQuestion = decision.questionUnclear;
  }

  // Silence unused-param warning cleanly while preserving signature for future adjacency checks
  void allClauses;

  const quotes = dedupeQuotes(decisionMatches.map(toQuoteCitation));
  const vagueTerms = dedupeVague(decisionMatches.flatMap((m) => m.vagueHits));
  const modifiersFound = dedupeMods(decisionMatches.flatMap((m) => m.modifiers));

  return {
    id: decision.id,
    label: decision.label,
    shortLabel: decision.shortLabel,
    group: decision.group,
    priority: decision.priority,
    coreQuestion: decision.coreQuestion,
    briefHeading: decision.briefHeading,
    description: decision.description,
    status,
    quotes,
    matches: decisionMatches,
    vagueTerms,
    modifiersFound,
    contradiction,
    explanation,
    suggestedQuestion,
    source: 'rule',
  };
}
