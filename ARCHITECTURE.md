# Product Architecture & Technical Decisions

BriefReady is a zero-backend, deterministic static web app built with React 19.3, TypeScript 7.1 (strict), Vite 8.4, Tailwind CSS 4.3, and Vitest 5.1.

---

## 1. End-to-End Pipeline

```text
Raw pasted text (<= 10,000 chars)
  │
  ▼  src/engine/analyzer.ts
Normalize CRLF -> LF (preserve character offsets)
  │
  ▼  src/engine/splitter.ts
Split lines/bullets -> sentences -> clauses
  • Guards abbreviations (e.g., i.e., etc., approx.), decimals, domains (Next.js, example.com)
  • Splits on semicolons, em/en dashes, and contrastive markers (, but, however, actually, wait, instead)
  • Invariant: originalText.slice(clause.start, clause.end) === clause.text
  │
  ▼  src/engine/modifiers.ts
Detect clause-level modifiers & vague spans (longest-first non-overlapping matching)
  • Negations ("don't need", "no", "skip", "scratch", "without", "not needed")
  • Hedges ("maybe", "phase 2", "later", "TBD", "if budget allows", "not sure")
  • Contradiction cues ("actually", "wait", "instead", "on second thought", "scratch")
  • Question cues ("can we", "could we", "who provides", trailing "?")
  • Vague terms ("modern", "simple", "clean", "quickly", "ASAP", "affordable", "a few", etc.)
  │
  ▼  src/engine/matcher.ts
Match clauses against editable JSON rule lists (src/data/decisions.json)
  • 10 fixed project decisions across 5 groups: scope, timeline, responsibilities, constraints, style
  • Directional negation scoping + comma boundary barrier
  • Context guards (e.g., "fast loading" = performance constraint, NOT vague deadline; "no WordPress" = platform constraint)
  • Records ruleId, phrase, exact [start, end], clauseId, modifiers, vagueHits, explanation
  │
  ▼  src/engine/scorer.ts
Score each decision + cross-clause contradiction detection
  • Contradiction Case A: affirmative + negated match sharing topic token or contradiction cue (e.g., "blog" vs "scratch the blog")
  • Contradiction Case B: concrete affirmative + later contradiction-cued vague/hedged/negated match (e.g., "April 1, 2027" vs "Actually, wait, ASAP")
  • Label precedence: Contradiction -> Negation -> Hedge -> Question -> Vague -> Confirmed (ONLY with verbatim quote) -> Missing
  │
  ▼  src/engine/analyzer.ts :: validateInvariants()
Runtime audit verifying:
  • 0 Confirmed rule decisions without a supporting quote
  • 0 quotes absent from originalText
  │
  ▼  src/engine/briefBuilder.ts
Generate editable brief ("To be confirmed" for unresolved items), deliverables checklist,
prioritised client questions (Contradictions -> Scope -> Timeline/Content -> Approval -> Constraints -> Style),
and Markdown/message formatters
```

---

## 2. Key Technical Decisions & Why We Chose Them

| Decision | Choice | Why |
|---|---|---|
| **Rules instead of LLMs** | TypeScript + editable JSON rule files | Zero hallucinations, instant (<5 ms typical) execution, inspectable provenance, zero API keys, and strict privacy for confidential client chats. |
| **Exact character offsets everywhere** | `start`/`end` indices into normalized `originalText` | Guarantees every quote is a literal substring (`originalText.includes(quote)`) and enables bi-directional click-to-highlight between the source text and review cards. |
| **Directional negation scoping** | Prefix negations (`no`, `without`, `don't need`) scope forward only; only trailing phrases (`not needed`, `excluded`) scope backward; commas/semicolons act as barriers | Caught by our own adversarial test (`"fast loading and no WordPress"` and `"No blog, need a contact form"`). Prevents negation from bleeding backward or across clauses. |
| **Conservative contradiction handling** | Any decision combining affirmative + negated/contradiction-cued phrasing becomes `Unclear` with both quotes surfaced | Safer for freelancers to ask one clarifying question than to quote the wrong scope. |
| **Editable JSON word lists** | `src/data/{decisions,modifiers,vagueTerms,questions,samples}.json` | Either teammate can extend keywords, vague words, or sample fixtures without editing TypeScript engine code. |
| **In-memory client text only** | React state only; never `localStorage`, cookies, URL params, or network | Protects sensitive client names, budgets, and unreleased product ideas. Only theme preference (`light`/`dark`) uses `localStorage`. |
| **Strict static CSP** | `connect-src 'none'` in `vercel.json` | Enforces at the browser security layer that production builds cannot exfiltrate text via `fetch`, `XHR`, or WebSockets. |
| **Plain-text DOM rendering** | Standard React JSX text nodes; zero `dangerouslySetInnerHTML` | Prevents XSS when clients paste HTML/script snippets (verified by sample `S14` and unit test). |

---

## 3. Data Flow & State Separation

- **`baseRuleDecisions`**: immutable output of `analyzeRequest(text)` so users can revert any manual override cleanly.
- **`decisions`**: current reviewed state (rule output + any explicit `user_override` or assigned unmatched clause). Overridden items always render a visible **`User override`** badge.
- **`unmatchedClauses`**: tracks `pending`, `assigned`, and `dismissed` clauses with reversible Undo.
- **`briefItems` / `checklist` / `questions`**: derived from `decisions` and then inline-editable by the user. Reset restores them from `decisions`.

---

## 4. Honest Limitations & Trade-offs

1. **English only** — Word lists and regex patterns currently support English requests only. Multi-language word lists (e.g., Hindi/Telugu) are deferred to post-event future scope.
2. **No pronoun coreference resolution** — Sentences like `"We want a blog. On second thought, drop it."` cannot link `"it"` back to `"blog"` with pure keyword rules. BriefReady keeps `"On second thought, drop it."` visible in **Unmatched Clauses** so the human reviewer catches it instead of silently dropping it.
3. **Unusual phrasing & implicit dates** — Relative phrases outside defined patterns (e.g., `"right after Diwali"`) may land in Unmatched Clauses rather than matching `deadline`.
4. **Rule-match ≠ semantic understanding** — As stated in our Round 1 plan, a rule match proves *which words were found*, not that every nuance was understood. Human review before sending anything to a client remains mandatory.
5. **Client-side export only** — Exports Markdown (`.md`) and clipboard text; PDF/Word export, history versioning, and chat/email extensions remain future scope.
