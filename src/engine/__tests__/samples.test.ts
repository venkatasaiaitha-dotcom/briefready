import { describe, expect, it } from 'vitest';
import samplesData from '../../data/samples.json';
import { analyzeRequest } from '../analyzer';
import type { SampleRequest } from '../types';

const samples = samplesData as SampleRequest[];

describe('BriefReady 15 synthetic sample requests', () => {
  it('contains exactly 15 synthetic sample fixtures', () => {
    expect(samples).toHaveLength(15);
    expect(samples.every((s) => s.isSynthetic)).toBe(true);
  });

  for (const sample of samples) {
    it(`${sample.id}: ${sample.title}`, () => {
      const result = analyzeRequest(sample.text);

      // Core invariant: zero unsupported Confirmed items & every quote is verbatim
      expect(result.invariants.unsupportedConfirmedCount).toBe(0);
      expect(result.invariants.invalidQuoteCount).toBe(0);
      expect(result.invariants.passed).toBe(true);

      // Compare every decision label against expected labels
      const actual: Record<string, string> = {};
      for (const d of result.decisions) {
        actual[d.id] = d.status;
      }

      expect(actual).toEqual(sample.expectedLabels);

      // Extra provenance check: Confirmed and Unclear items must cite at least one verbatim quote
      for (const d of result.decisions) {
        if (d.status === 'Confirmed' || d.status === 'Unclear') {
          expect(d.quotes.length).toBeGreaterThan(0);
          for (const q of d.quotes) {
            expect(result.originalText.includes(q.text)).toBe(true);
            expect(q.ruleId.length).toBeGreaterThan(0);
          }
        } else {
          expect(d.quotes).toHaveLength(0);
        }
      }
    });
  }

  it('S05 and S06 trigger explicit contradiction alerts with two verbatim quotes', () => {
    const s05 = samples.find((s) => s.id === 'S05')!;
    const r05 = analyzeRequest(s05.text);
    const pages05 = r05.decisions.find((d) => d.id === 'pages')!;
    expect(pages05.contradiction).not.toBeNull();
    expect(r05.originalText.includes(pages05.contradiction!.affirmativeQuote.text)).toBe(true);
    expect(r05.originalText.includes(pages05.contradiction!.conflictingQuote.text)).toBe(true);

    const s06 = samples.find((s) => s.id === 'S06')!;
    const r06 = analyzeRequest(s06.text);
    const dl06 = r06.decisions.find((d) => d.id === 'deadline')!;
    expect(dl06.contradiction).not.toBeNull();
  });

  it('S10 and S15 preserve unmatched clauses instead of dropping them silently', () => {
    const s10 = samples.find((s) => s.id === 'S10')!;
    const r10 = analyzeRequest(s10.text);
    expect(r10.unmatchedClauses.some((u) => u.text.toLowerCase().includes('call tomorrow'))).toBe(true);

    const s15 = samples.find((s) => s.id === 'S15')!;
    const r15 = analyzeRequest(s15.text);
    expect(r15.unmatchedClauses.some((u) => u.text.toLowerCase().includes('poster'))).toBe(true);
  });
});
