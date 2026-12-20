import { describe, expect, it } from 'vitest';
import { analyzeRequest, MAX_REQUEST_LENGTH } from '../analyzer';
import {
  buildBriefItems,
  buildClientQuestions,
  buildDeliverablesChecklist,
  formatBriefAsMarkdown,
  formatQuestionsMessage,
  TO_BE_CONFIRMED,
} from '../briefBuilder';

describe('BriefReady engine safety & brief invariants', () => {
  it('handles empty and whitespace-only input without inventing requirements', () => {
    const res = analyzeRequest('   \n\t  ');
    expect(res.counts.confirmed).toBe(0);
    expect(res.counts.unclear).toBe(0);
    expect(res.counts.missing).toBe(10);
    expect(res.clauses).toHaveLength(0);
    expect(res.invariants.passed).toBe(true);
  });

  it('enforces input length limit and flags truncation honestly', () => {
    const huge = 'Build a landing page. '.repeat(600);
    expect(huge.length).toBeGreaterThan(MAX_REQUEST_LENGTH);
    const res = analyzeRequest(huge);
    expect(res.truncated).toBe(true);
    expect(res.originalText.length).toBe(MAX_REQUEST_LENGTH);
    expect(res.originalLength).toBe(huge.length);
  });

  it('marks unresolved brief fields strictly as "To be confirmed"', () => {
    const res = analyzeRequest('Build a modern website quickly');
    const items = buildBriefItems(res.decisions);
    const projectType = items.find((i) => i.decisionId === 'project_type')!;
    expect(projectType.status).toBe('Confirmed');
    expect(projectType.isPlaceholder).toBe(false);

    const unresolved = items.filter((i) => i.status !== 'Confirmed');
    expect(unresolved.length).toBe(9);
    for (const u of unresolved) {
      expect(u.value).toBe(TO_BE_CONFIRMED);
      expect(u.isPlaceholder).toBe(true);
    }

    const checklist = buildDeliverablesChecklist(res.decisions);
    const md = formatBriefAsMarkdown(items, checklist, res.originalText, true);
    expect(md).toContain(TO_BE_CONFIRMED);
    expect(md).toContain('Build a modern website quickly');
  });

  it('prioritizes questions Scope -> Timeline/Content -> Approval -> Constraints -> Style', () => {
    const res = analyzeRequest('Build a modern website quickly');
    const qs = buildClientQuestions(res.decisions);
    const groupOrder = ['scope', 'timeline', 'responsibilities', 'constraints', 'style'];
    for (let i = 1; i < qs.length; i++) {
      expect(groupOrder.indexOf(qs[i].group)).toBeGreaterThanOrEqual(
        groupOrder.indexOf(qs[i - 1].group)
      );
    }
    const msg = formatQuestionsMessage(qs, 'chat');
    expect(msg).toContain('1. ');
    expect(qs.filter((q) => q.included).length).toBeLessThanOrEqual(6);
  });

  it('treats HTML/XSS payloads strictly as plain text without losing quotes', () => {
    const input = 'Build a landing page with <img src=x onerror=alert(1)> and contact form by 2027-06-01.';
    const res = analyzeRequest(input);
    expect(res.invariants.passed).toBe(true);
    expect(res.originalText).toContain('<img src=x onerror=alert(1)>');
  });

  it('distinguishes "fast loading" constraint from vague deadline "fast"', () => {
    const res = analyzeRequest('Build a landing page with fast loading and no WordPress.');
    const deadline = res.decisions.find((d) => d.id === 'deadline')!;
    const constraints = res.decisions.find((d) => d.id === 'constraints')!;
    expect(deadline.status).toBe('Missing');
    expect(constraints.status).toBe('Confirmed');
  });

  it('handles slash-separated pages, GBP ranges, and trailing negations safely', () => {
    const res = analyzeRequest(
      'Build a website with Home/About/Contact without a blog. Budget is £2,000 - £3,000.'
    );
    const projectType = res.decisions.find((d) => d.id === 'project_type')!;
    const pages = res.decisions.find((d) => d.id === 'pages')!;
    const budget = res.decisions.find((d) => d.id === 'budget')!;
    expect(projectType.status).toBe('Confirmed');
    expect(pages.status).toBe('Unclear');
    expect(budget.status).toBe('Confirmed');
  });

  it('surfaces pronoun-based contradiction clause in Unmatched instead of silently dropping it', () => {
    const res = analyzeRequest('We want a blog. On second thought, drop it.');
    expect(res.unmatchedClauses.some((u) => u.text.toLowerCase().includes('drop it'))).toBe(true);
  });

  it('prevents negation from bleeding across commas into unrelated decisions', () => {
    const res = analyzeRequest('No blog, need a contact form by 2027-06-01.');
    const pages = res.decisions.find((d) => d.id === 'pages')!;
    const features = res.decisions.find((d) => d.id === 'features')!;
    const deadline = res.decisions.find((d) => d.id === 'deadline')!;
    expect(pages.status).toBe('Unclear');
    expect(features.status).toBe('Confirmed');
    expect(deadline.status).toBe('Confirmed');
  });
});
