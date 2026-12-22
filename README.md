# BriefReady

**Team:** Problem Solvers — Aitha Venkata Sai & Ravuri Pranitha (SR University, CSE, 2nd Year)  
**Stage:** Round 2 Submission — *The Build*  
**Tagline:** Find the missing decisions before work starts—without inventing answers.

BriefReady is a privacy-first, client-side web application that turns a single pasted project request (from chat or email) into an evidence-backed, editable brief. Every **Confirmed** and **Unclear** label cites the client's exact words and the rule behind it. Unresolved fields strictly read **`To be confirmed`**, and any phrase no rule recognizes stays visible in an **Unmatched Clauses** tray so nothing is silently dropped.

---

## Core Workflow (End to End)

1. **Paste one request** — Plain-text box with a 10,000-character limit and built-in loader for 15 synthetic test fixtures.
2. **Side-by-side verbatim review** — Original request stays visible on the left with toggleable highlights (Confirmed, Unclear/hedged, dashed amber vague terms, wavy-underlined contradictions, unmatched clauses). Click any highlight to jump to its card and vice versa.
3. **Rule-based classification with provenance** — 10 fixed project decisions (`project_type`, `pages`, `features`, `definition_of_done`, `deadline`, `content`, `approval`, `constraints`, `budget`, `design`) are labeled `Confirmed`, `Unclear`, or `Missing`. Expanding **"Why this label?"** shows rule IDs, character offsets, detected modifiers (`negation`, `hedge`, `vague`, `question`, `contradiction`), and reasoning.
4. **Unmatched clauses safety net** — Clauses that match no rule appear in their own tray so reviewers can assign them (`Confirmed` / `Unclear`) or explicitly mark them out of scope (with Undo).
5. **Human oversight** — Reviewers can override any label (`User override` badge clearly separates manual judgment from rule output; manual `Confirmed` requires citing a quote or confirmation note).
6. **Editable brief & deliverables checklist** — Inline editable brief fields (`To be confirmed` for unresolved items), interactive deliverables checklist with custom item entry, Markdown copy, and `.md` download.
7. **Short, prioritised client questions** — Ordered **Contradictions → Scope → Timeline & Content → Approval → Constraints & Budget → Design**, with `WhatsApp / Slack`, `Concise email`, and `Formal discovery` message previews and one-click copy.

---

## The Three Core Pillars (15-pt Criterion)

1. **Zero-invention deterministic rules** — No generative AI fills gaps. Unresolved fields strictly render `To be confirmed`, backed by a live runtime invariant check (`0 unsupported confirmed`).
2. **Explainable quote & rule trace** — Every `Confirmed` and `Unclear` label stores verbatim character slices (`originalText.slice(start, end)`), rule IDs, modifier hits, and side-by-side quotes for contradictions.
3. **Private in-browser review & unmatched-clause safety net** — Zero API calls, zero backend, zero request persistence (`localStorage` stores theme only). Production CSP sets `connect-src 'none'`. Unmatched clauses remain visible until sorted.

---

## Round 1 → Round 2 Progress Against the Plan

| Round 1 Plan Item | Planned Round | Status in This Build |
|---|---|---|
| Paste box + side-by-side original wording | Round 2 | Complete (with interactive highlights & plain toggle) |
| Clause splitting preserving exact quotes | Round 2 | Complete (`src/engine/splitter.ts`) |
| Editable JSON word lists | Round 1 / 2 | Complete (`src/data/*.json`) |
| Confirmed / Unclear / Missing labels + modifiers | Round 2 | Complete (negation, hedge, vague, question, contradiction) |
| Unmatched clauses sorting | Round 2 | Complete (assign or dismiss + undo) |
| Editable brief & deliverables checklist (`To be confirmed`) | Round 3 (pulled forward) | Complete (inline edit, custom items, reset, `.md` export) |
| Prioritised client questions & copy buttons | Round 3 (pulled forward) | Complete (3 tone presets, edit, toggle, copy) |
| 15 sample requests + automated Vitest suite | Round 1 / 3 | Complete (32/32 tests passing in `vitest run`) |
| Real freelancer/team user interviews | Planned validation | **Open** — not yet conducted (protocol in `USER_TESTING_AND_EVAL.md`) |

> Pulling Round 3's editing, checklist, questions, copy, and highlighting into Round 2 ensures the core workflow runs end to end (30 points in the Round 2 rubric) while keeping scope tightly focused on the pre-quote brief review step. No price estimation, contracts, or project management features were added.

---

## Run Locally

```bash
npm install
npm run dev        # Start local dev server
npm run typecheck  # Strict TypeScript check
npm run test:run   # Run 32 Vitest checks (15 synthetic samples + engine safety)
npm run build      # Typecheck + production bundle in dist/
npm run preview    # Serve dist/ locally
```

---

## Repository Guide

| File | Purpose |
|---|---|
| `ARCHITECTURE.md` | Pipeline design, directional modifier scoping, contradiction logic, trade-offs & limitations |
| `DISCLOSURES.md` | Exact list of libraries, fonts, APIs (none), AI models in product (none), AI coding assistance, and reused material |
| `USER_TESTING_AND_EVAL.md` | Automated synthetic test report (clearly labeled non-interview) + structured real-user testing log template |
| `CONTRIBUTIONS.md` | Individual contribution statement for Aitha Venkata Sai and Ravuri Pranitha |
| `vercel.json` | Static deployment config and strict CSP headers (`connect-src 'none'`) |

---

## Quick Links

- **Live deployment:** https://briefready-eight-nu.vercel.app
- **Source repository:** https://github.com/venkatasaiaitha-dotcom/briefready
- **Submission documentation (PDF):** [BriefReady_Round2_Submission.pdf](./BriefReady_Round2_Submission.pdf)
- **License note:** All third-party packages are open-source (MIT/Apache-2.0/ISC); fonts loaded from Google Fonts (`Newsreader`, `Inter`, `JetBrains Mono`) with system fallbacks.
