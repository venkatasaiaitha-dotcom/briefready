# User Testing & Evaluation Status

> **Integrity statement (General Rule #17):** No real-world freelancer interviews or live user studies have been completed yet. Everything reported under Section 1 below is **automated synthetic fixture testing**, **not** human user research. Section 2 provides a structured, ready-to-fill testing log for collecting real feedback before final Round 3 judging.

---

## 1. Automated Synthetic Evaluation (Completed)

Executed via `npm run test:run` (`vitest run`):

- **Test suite result:** 3 test files, **32 / 32 checks passed** (runtime ~300 ms).
- **Corpus:** 15 synthetic project requests (`src/data/samples.json`) covering:
  - Baseline vague request (`S01`: *"Build a modern website quickly"*)
  - Well-specified landing page (`S02`) and e-commerce MVP (`S11`)
  - Negations (`S03`: *"don't need a blog"*, *"No login is required"*)
  - Hedges (`S04`: *"Maybe a shop later if budget allows"*, `S08`: question-style request)
  - Cross-clause contradictions (`S05`: blog requested then removed; `S06`: April 1 date vs ASAP)
  - Vague buzzwords & counts (`S07`, `S13`)
  - Missing ownership & acceptance criteria (`S09`)
  - Multi-line chat bullets & unmatched noise (`S10`, `S15`)
  - Mixed exclusions + phase 2 + TBD content (`S12`)
  - Security plain-text XSS & INR currency (`S14`)
- **Additional engine & safety tests:**
  - Empty/whitespace input produces 10 `Missing` labels and 0 invented requirements
  - 10,000-character input cap enforced and flagged cleanly
  - Unresolved brief fields strictly output `To be confirmed`
  - Question ordering follows Contradictions → Scope → Timeline/Content → Approval → Constraints → Style
  - Adversarial bug caught & fixed during Round 2: `"fast loading"` is no longer misclassified as a vague deadline `"fast"`, and prefix negation (`"and no WordPress"`, `"No blog, need a contact form"`) no longer bleeds backward or across commas
  - Pronoun contradiction (`"On second thought, drop it."`) is honestly retained in Unmatched Clauses rather than silently dropped

### Round 1 Target Metrics Check (Synthetic Corpus Only)

| Metric (from Round 1 Section 10) | Status on Synthetic Suite | Notes |
|---|---|---|
| Confirmed items without a supporting quote | **0 / 15 samples** (Target: 0) | Enforced by runtime validator `validateInvariants()` |
| Invalid quotes not found verbatim in input | **0 / 15 samples** | Enforced by `originalText.slice(start, end)` offsets |
| Time to prepare a brief (manual vs. BriefReady) | *Not yet measured with humans* | Measure during Round 2/3 user testing below |
| Important gaps found (manual vs. BriefReady) | *Not yet measured with humans* | Measure during Round 2/3 user testing below |

---

## 2. Real-User Testing Protocol (To Be Run With 3–5 Freelancers / Student Teams)

**Goal:** Test whether BriefReady helps freelancers and small teams catch missing decisions faster than reviewing a request by hand, using anonymized real requests (with client names, emails, and amounts scrubbed).

### Suggested 10-Minute Session Script
1. Ask the participant for one recent vague project request (anonymized — no real client names or private links).
2. **Task A (manual baseline, 2–3 min):** Ask them to list what is confirmed, unclear, missing, and the questions they would send.
3. **Task B (BriefReady, 3–4 min):** Have them paste the same request, review the labels & quotes, handle any Unmatched clauses, adjust labels/brief, and copy the client questions.
4. **Task C (debrief, 3 min):** Ask:
   - Did any label feel wrong or overly cautious?
   - Was any important requirement missed or put in Unmatched?
   - Would you actually send the copied questions message as-is? What would you edit?
   - What was confusing in the layout?

### Structured Feedback Log *(Fill in only after real sessions)*

| # | Participant Type | Request Type (anonymized) | Manual Time | BriefReady Time | Wrong / Missed Labels | Unmatched Helpful? | Would Send Questions? | Action Taken |
|---|---|---|---|---|---|---|---|---|
| 1 | *(Pending)* | | | | | | | |
| 2 | *(Pending)* | | | | | | | |
| 3 | *(Pending)* | | | | | | | |
| 4 | *(Pending)* | | | | | | | |
| 5 | *(Pending)* | | | | | | | |
