import type { Clause } from './types';

const ABBREVIATIONS = new Set([
  'e.g',
  'i.e',
  'etc',
  'mr',
  'mrs',
  'ms',
  'dr',
  'prof',
  'vs',
  'approx',
  'inc',
  'ltd',
  'co',
  'st',
  'no',
  'fig',
  'dept',
  'jr',
  'sr',
  'rs',
]);

const BULLET_PREFIX_RE = /^\s*(?:[-*•–—]|\d+[.)])\s+/;

interface RawSpan {
  start: number;
  end: number;
}

function trimSpan(text: string, start: number, end: number): RawSpan | null {
  let s = start;
  let e = end;
  while (s < e && /\s/.test(text[s])) s++;
  while (e > s && /\s/.test(text[e - 1])) e--;
  if (s >= e) return null;
  return { start: s, end: e };
}

function stripBulletPrefix(text: string, span: RawSpan): { span: RawSpan; isBullet: boolean } {
  const slice = text.slice(span.start, span.end);
  const m = slice.match(BULLET_PREFIX_RE);
  if (!m) return { span, isBullet: false };
  const trimmed = trimSpan(text, span.start + m[0].length, span.end);
  if (!trimmed) return { span, isBullet: true };
  return { span: trimmed, isBullet: true };
}

function isSentenceBoundaryPeriod(text: string, idx: number): boolean {
  const prev = idx > 0 ? text[idx - 1] : '';
  const next = idx + 1 < text.length ? text[idx + 1] : '';

  // Decimal numbers like 1.5 or 2027.01
  if (/\d/.test(prev) && /\d/.test(next)) return false;

  // Domain/file extensions like Next.js, example.com, script.js
  if (/[A-Za-z0-9]/.test(prev) && /[A-Za-z0-9]/.test(next)) return false;

  // Period inside angle-bracketed code/tags like <script>...</script>
  // (no special break unless followed by whitespace + uppercase/end)

  // Check if preceded by a common abbreviation
  const before = text.slice(Math.max(0, idx - 12), idx);
  const abbrMatch = before.match(/([A-Za-z]+(?:\.[A-Za-z]+)?)$/);
  if (abbrMatch && ABBREVIATIONS.has(abbrMatch[1].toLowerCase())) {
    return false;
  }

  // Must be followed by whitespace or end of string
  if (next !== '' && !/\s/.test(next) && next !== '"' && next !== "'" && next !== ')') {
    return false;
  }

  return true;
}

function splitIntoSentences(text: string): Array<{ span: RawSpan; isBullet: boolean }> {
  const lines = text.split('\n');
  const results: Array<{ span: RawSpan; isBullet: boolean }> = [];
  let lineOffset = 0;

  for (const rawLine of lines) {
    const lineStart = lineOffset;
    const lineEnd = lineOffset + rawLine.length;
    lineOffset = lineEnd + 1; // account for '\n'

    const trimmedLine = trimSpan(text, lineStart, lineEnd);
    if (!trimmedLine) continue;

    const { span: cleanLine, isBullet } = stripBulletPrefix(text, trimmedLine);
    let sentStart = cleanLine.start;

    for (let i = cleanLine.start; i < cleanLine.end; i++) {
      const ch = text[i];
      const isEndBangOrQ = ch === '?' || ch === '!';
      const isPeriodBreak = ch === '.' && isSentenceBoundaryPeriod(text, i);

      if (isEndBangOrQ || isPeriodBreak) {
        // Consume repeated punctuation like "!!" or "??"
        while (i + 1 < cleanLine.end && (text[i + 1] === '!' || text[i + 1] === '?' || text[i + 1] === '.')) {
          i++;
        }
        const span = trimSpan(text, sentStart, i + 1);
        if (span) results.push({ span, isBullet });
        sentStart = i + 1;
      }
    }

    const tail = trimSpan(text, sentStart, cleanLine.end);
    if (tail) results.push({ span: tail, isBullet });
  }

  return results;
}

// Punctuation/discourse markers that always create a clause boundary when surrounded properly.
const STRONG_CLAUSE_BREAK_RE =
  /(?:\s*;\s*|\s+[—–]\s+|\s+--\s+|,\s*(?:but|however|although|though|yet|except|unless|instead|actually|wait|otherwise|whereas|while|plus|also)\b|\s+\b(?:but|however|although|though|except|unless|whereas)\b)/gi;

function splitSentenceIntoClauses(text: string, sentSpan: RawSpan): RawSpan[] {
  const sentText = text.slice(sentSpan.start, sentSpan.end);
  const breaks: Array<{ cutAt: number; resumeAt: number }> = [];

  STRONG_CLAUSE_BREAK_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = STRONG_CLAUSE_BREAK_RE.exec(sentText)) !== null) {
    const matchStart = m.index;
    const matchText = m[0];

    // Don't split tiny leading prefixes like "Actually, " alone — keep "Actually" attached to the second clause!
    if (matchText.startsWith(';') || matchText.includes('—') || matchText.includes('–') || matchText.includes('--')) {
      breaks.push({ cutAt: matchStart, resumeAt: matchStart + matchText.length });
    } else if (matchText.startsWith(',')) {
      // Keep conjunction inside the new clause so modifiers stay scoped to it
      const afterComma = matchStart + 1;
      const wsOffset = matchText.slice(1).search(/\S/);
      breaks.push({
        cutAt: matchStart,
        resumeAt: wsOffset >= 0 ? afterComma + wsOffset : matchStart + matchText.length,
      });
    } else {
      // Bare "but"/"however"/etc.
      const wsOffset = matchText.search(/\S/);
      // Skip if right at the very beginning of the sentence
      if (matchStart <= 2) continue;
      breaks.push({
        cutAt: matchStart,
        resumeAt: wsOffset >= 0 ? matchStart + wsOffset : matchStart + matchText.length,
      });
    }
  }

  if (breaks.length === 0) return [sentSpan];

  const clauses: RawSpan[] = [];
  let cursor = 0;
  for (const br of breaks) {
    if (br.cutAt < cursor) continue;
    const before = trimSpan(text, sentSpan.start + cursor, sentSpan.start + br.cutAt);
    if (before && before.end - before.start >= 2) {
      clauses.push(before);
    }
    cursor = br.resumeAt;
  }

  const remainder = trimSpan(text, sentSpan.start + cursor, sentSpan.end);
  if (remainder) {
    clauses.push(remainder);
  }

  // Filter degenerate single-word punctuation remnants by merging back if tiny
  if (clauses.length === 0) return [sentSpan];
  return clauses;
}

const QUESTION_START_RE =
  /^(?:can|could|would|should|will|do|does|did|is|are|was|were|have|has|who|what|when|where|why|how|which)\b/i;

export function splitIntoClauses(originalText: string): Clause[] {
  const sentences = splitIntoSentences(originalText);
  const clauses: Clause[] = [];
  let clauseIndex = 0;

  sentences.forEach((sentence, sentenceIndex) => {
    const rawClauses = splitSentenceIntoClauses(originalText, sentence.span);
    rawClauses.forEach((span) => {
      const text = originalText.slice(span.start, span.end);
      // Skip punctuation-only noise
      if (!/[A-Za-z0-9]/.test(text)) return;

      const sentEndsWithQ = originalText.slice(sentence.span.start, sentence.span.end).trim().endsWith('?');
      const isQuestion =
        text.trim().endsWith('?') ||
        (sentEndsWithQ && QUESTION_START_RE.test(text.trim()));

      clauses.push({
        id: `C${String(clauseIndex + 1).padStart(2, '0')}`,
        index: clauseIndex,
        sentenceIndex,
        text,
        start: span.start,
        end: span.end,
        isQuestion,
        isBullet: sentence.isBullet,
      });
      clauseIndex++;
    });
  });

  return clauses;
}
