import questionsData from '../data/questions.json';
import type {
  BriefItem,
  ChecklistItem,
  ClientQuestion,
  DecisionResult,
  QuestionsConfig,
} from './types';

export const QUESTIONS_CONFIG = questionsData as QuestionsConfig;

export const TO_BE_CONFIRMED = 'To be confirmed';

export function buildBriefItems(decisions: DecisionResult[]): BriefItem[] {
  const orderIndex = (group: DecisionResult['group']) =>
    QUESTIONS_CONFIG.groupOrder.indexOf(group);

  return [...decisions]
    .sort((a, b) => {
      const g = orderIndex(a.group) - orderIndex(b.group);
      return g !== 0 ? g : a.priority - b.priority;
    })
    .map((d) => {
      if (d.status === 'Confirmed') {
        const cleanQuotes = d.quotes
          .filter((q) => q.polarity === 'affirmative' || d.source === 'user_override')
          .map((q) => q.text.trim())
          .filter(Boolean);
        const fallbackQuotes = cleanQuotes.length > 0 ? cleanQuotes : d.quotes.map((q) => q.text.trim());
        const unique = Array.from(new Set(fallbackQuotes));
        return {
          decisionId: d.id,
          heading: d.briefHeading,
          group: d.group,
          status: 'Confirmed',
          value: unique.length > 0 ? unique.join('; ') : TO_BE_CONFIRMED,
          quotes: unique,
          isPlaceholder: unique.length === 0,
          note: d.overrideNote,
        };
      }

      // Never put unconfirmed guesses into the Confirmed brief text.
      return {
        decisionId: d.id,
        heading: d.briefHeading,
        group: d.group,
        status: d.status,
        value: TO_BE_CONFIRMED,
        quotes: d.quotes.map((q) => q.text.trim()).filter(Boolean),
        isPlaceholder: true,
        note: d.contradiction
          ? 'Conflicting wording — confirm before starting.'
          : d.status === 'Unclear'
          ? 'Needs clarification from client.'
          : 'Not stated in request.',
      };
    });
}

export function buildDeliverablesChecklist(decisions: DecisionResult[]): ChecklistItem[] {
  return decisions.map((d) => {
    const primaryQuote = d.quotes[0]?.text;
    const isConfirmed = d.status === 'Confirmed';
    return {
      id: `CHK-${d.id}`,
      decisionId: d.id,
      label: isConfirmed
        ? `${d.briefHeading}: "${primaryQuote ?? TO_BE_CONFIRMED}"`
        : `${d.briefHeading}: ${TO_BE_CONFIRMED}`,
      status: d.status,
      quote: primaryQuote,
      checked: isConfirmed,
      isCustom: false,
    };
  });
}

export function buildClientQuestions(decisions: DecisionResult[]): ClientQuestion[] {
  const groupRank = (group: DecisionResult['group']) =>
    QUESTIONS_CONFIG.groupOrder.indexOf(group);

  const open = decisions
    .filter((d) => d.status !== 'Confirmed' && d.suggestedQuestion)
    .sort((a, b) => {
      // Contradictions always jump to the very top
      if (Boolean(a.contradiction) !== Boolean(b.contradiction)) {
        return a.contradiction ? -1 : 1;
      }
      const g = groupRank(a.group) - groupRank(b.group);
      if (g !== 0) return g;
      // Within the same group, Missing before Unclear or by priority
      return a.priority - b.priority;
    });

  let includedCount = 0;
  return open.map((d) => {
    const shouldInclude =
      Boolean(d.contradiction) ||
      (includedCount < QUESTIONS_CONFIG.defaultMaxQuestions && d.coreQuestion);
    if (shouldInclude) includedCount++;

    return {
      id: `Q-${d.id}`,
      decisionId: d.id,
      decisionLabel: d.shortLabel,
      group: d.group,
      priority: d.priority,
      isCore: d.coreQuestion,
      isContradiction: Boolean(d.contradiction),
      reason: d.contradiction ? 'Contradiction' : d.status === 'Missing' ? 'Missing' : 'Unclear',
      text: d.suggestedQuestion ?? '',
      included: shouldInclude,
    };
  });
}

export function formatBriefAsMarkdown(
  briefItems: BriefItem[],
  checklist: ChecklistItem[],
  originalText: string,
  includeOriginal = false
): string {
  const lines: string[] = [
    '# Project Brief Draft (BriefReady)',
    '',
    '> Every Confirmed entry quotes the client directly. Unresolved items are marked **To be confirmed**.',
    '',
    '## Summary of Decisions',
    '',
  ];

  for (const item of briefItems) {
    const tag = item.status.toUpperCase();
    if (item.status === 'Confirmed' && !item.isPlaceholder) {
      lines.push(`- **${item.heading}** [${tag}]: ${item.value}`);
    } else {
      lines.push(
        `- **${item.heading}** [${tag}]: ${TO_BE_CONFIRMED}${
          item.note ? ` _(${item.note})_` : ''
        }`
      );
    }
  }

  lines.push('', '## Deliverables Checklist', '');
  for (const chk of checklist) {
    const box = chk.checked ? '[x]' : '[ ]';
    lines.push(`- ${box} ${chk.label}`);
  }

  if (includeOriginal) {
    lines.push('', '## Original Client Request (Verbatim)', '');
    lines.push(
      originalText
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n')
    );
  }

  return lines.join('\n');
}

export function formatQuestionsMessage(
  questions: ClientQuestion[],
  tone: 'chat' | 'email' | 'formal'
): string {
  const tpl = QUESTIONS_CONFIG.templates[tone];
  const selected = questions.filter((q) => q.included && q.text.trim().length > 0);
  if (selected.length === 0) {
    return `${tpl.opening}\n\nNo open questions selected.\n\n${tpl.closing}`;
  }
  const numbered = selected.map((q, i) => `${i + 1}. ${q.text.trim()}`).join('\n');
  return `${tpl.opening}\n\n${numbered}\n\n${tpl.closing}`;
}
