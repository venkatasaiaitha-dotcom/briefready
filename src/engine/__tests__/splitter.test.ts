import { describe, expect, it } from 'vitest';
import { splitIntoClauses } from '../splitter';

describe('splitIntoClauses', () => {
  it('preserves exact verbatim offsets for every clause', () => {
    const text =
      'Build a modern website quickly. We need Home, About, and Contact pages; however, maybe skip the blog.\n- Host on Vercel\n- Launch by 2027-03-15';
    const clauses = splitIntoClauses(text);
    expect(clauses.length).toBeGreaterThanOrEqual(4);
    for (const clause of clauses) {
      expect(text.slice(clause.start, clause.end)).toBe(clause.text);
    }
  });

  it('does not split on abbreviations or file/domain extensions', () => {
    const text = 'Build in Next.js, host on example.com, e.g. static output with approx. 5 pages.';
    const clauses = splitIntoClauses(text);
    expect(clauses).toHaveLength(1);
    expect(clauses[0].text).toBe(text);
  });

  it('splits on em-dash and contrastive conjunctions to isolate negation/hedges', () => {
    const text = 'We need a blog — there will be no blog in v1, but maybe add one later.';
    const clauses = splitIntoClauses(text);
    expect(clauses.length).toBe(3);
    expect(clauses[0].text).toContain('need a blog');
    expect(clauses[1].text).toContain('no blog');
    expect(clauses[2].text).toContain('maybe add one later');
  });

  it('detects bulleted chat lists and sets isBullet', () => {
    const text = 'Hi!\n- Pricing page\n- Contact form\n2. Host on Netlify';
    const clauses = splitIntoClauses(text);
    expect(clauses.map((c) => c.isBullet)).toEqual([false, true, true, true]);
  });

  it('marks interrogative clauses as questions', () => {
    const text = 'Can you build a course portal? Launch by 2027-05-01.';
    const clauses = splitIntoClauses(text);
    expect(clauses[0].isQuestion).toBe(true);
    expect(clauses[1].isQuestion).toBe(false);
  });
});
