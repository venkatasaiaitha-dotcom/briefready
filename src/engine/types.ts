export type DecisionLabel = 'Confirmed' | 'Unclear' | 'Missing';

export type DecisionGroup =
  | 'scope'
  | 'timeline'
  | 'responsibilities'
  | 'constraints'
  | 'style';

export type ModifierKind = 'negation' | 'hedge' | 'vague' | 'question' | 'contradiction';

export interface DecisionRuleConfig {
  id: string;
  type: 'phrase' | 'regex';
  terms?: string[];
  pattern?: string;
  forceVague?: boolean;
  forceHedge?: boolean;
  checkVague?: boolean;
}

export interface DecisionConfig {
  id: string;
  label: string;
  shortLabel: string;
  group: DecisionGroup;
  priority: number;
  coreQuestion: boolean;
  briefHeading: string;
  description: string;
  rules: DecisionRuleConfig[];
  questionMissing: string;
  questionUnclear: string;
  questionContradiction: string;
}

export interface ModifiersConfig {
  negations: string[];
  hedges: string[];
  contradictionCues: string[];
  questionCues: string[];
  affirmationCues: string[];
}

export interface VagueTermConfig {
  term: string;
  category: string;
  probe: string;
}

export interface QuestionTemplateConfig {
  label: string;
  opening: string;
  closing: string;
}

export interface QuestionsConfig {
  groupOrder: DecisionGroup[];
  groupLabels: Record<DecisionGroup, string>;
  defaultMaxQuestions: number;
  templates: Record<'chat' | 'email' | 'formal', QuestionTemplateConfig>;
}

export interface SampleRequest {
  id: string;
  title: string;
  category: string;
  isSynthetic: boolean;
  text: string;
  expectedLabels: Record<string, DecisionLabel>;
  notes: string;
}

export interface Clause {
  id: string;
  index: number;
  sentenceIndex: number;
  text: string;
  start: number;
  end: number;
  isQuestion: boolean;
  isBullet: boolean;
}

export interface ModifierHit {
  kind: ModifierKind;
  term: string;
  start: number;
  end: number;
  clauseId: string;
}

export interface VagueSpan {
  term: string;
  phrase: string;
  category: string;
  probe: string;
  start: number;
  end: number;
  clauseId: string;
}

export interface RuleMatch {
  id: string;
  ruleId: string;
  decisionId: string;
  phrase: string;
  start: number;
  end: number;
  clauseId: string;
  clauseText: string;
  clauseStart: number;
  clauseEnd: number;
  modifiers: ModifierHit[];
  vagueHits: VagueSpan[];
  isNegated: boolean;
  isHedged: boolean;
  isVague: boolean;
  isQuestion: boolean;
  hasContradictionCue: boolean;
  explanation: string;
}

export interface QuoteCitation {
  text: string;
  clauseText: string;
  start: number;
  end: number;
  clauseStart: number;
  clauseEnd: number;
  clauseId: string;
  ruleId: string;
  polarity: 'affirmative' | 'negated' | 'hedged' | 'vague' | 'question';
}

export interface ContradictionAlert {
  decisionId: string;
  reason: string;
  affirmativeQuote: QuoteCitation;
  conflictingQuote: QuoteCitation;
}

export interface DecisionResult {
  id: string;
  label: string;
  shortLabel: string;
  group: DecisionGroup;
  priority: number;
  coreQuestion: boolean;
  briefHeading: string;
  description: string;
  status: DecisionLabel;
  quotes: QuoteCitation[];
  matches: RuleMatch[];
  vagueTerms: VagueSpan[];
  modifiersFound: ModifierHit[];
  contradiction: ContradictionAlert | null;
  explanation: string;
  suggestedQuestion: string | null;
  source: 'rule' | 'user_override';
  overrideNote?: string;
}

export interface UnmatchedClause {
  id: string;
  text: string;
  start: number;
  end: number;
  status: 'pending' | 'assigned' | 'dismissed';
  assignedDecisionId?: string;
  assignedLabel?: 'Confirmed' | 'Unclear';
}

export interface BriefItem {
  decisionId: string;
  heading: string;
  group: DecisionGroup;
  status: DecisionLabel;
  value: string;
  quotes: string[];
  isPlaceholder: boolean;
  note?: string;
}

export interface ChecklistItem {
  id: string;
  decisionId?: string;
  label: string;
  status: DecisionLabel | 'Custom';
  quote?: string;
  checked: boolean;
  isCustom?: boolean;
}

export interface ClientQuestion {
  id: string;
  decisionId: string;
  decisionLabel: string;
  group: DecisionGroup;
  priority: number;
  isCore: boolean;
  isContradiction: boolean;
  reason: 'Missing' | 'Unclear' | 'Contradiction';
  text: string;
  included: boolean;
}

export interface InvariantReport {
  unsupportedConfirmedCount: number;
  invalidQuoteCount: number;
  passed: boolean;
  issues: string[];
}

export interface AnalysisCounts {
  confirmed: number;
  unclear: number;
  missing: number;
  unmatched: number;
  vagueTerms: number;
  contradictions: number;
}

export interface AnalysisResult {
  originalText: string;
  truncated: boolean;
  originalLength: number;
  maxLength: number;
  clauses: Clause[];
  decisions: DecisionResult[];
  unmatchedClauses: UnmatchedClause[];
  vagueSpans: VagueSpan[];
  contradictions: ContradictionAlert[];
  counts: AnalysisCounts;
  invariants: InvariantReport;
  durationMs: number;
  engineVersion: string;
}
