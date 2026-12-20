# Team Contributions — Team Unvague

Per **General Rules #14 and #16**, each team member must accurately state their role and personal contribution, and both members must be able to explain and defend the full product.

> **Action required before submission:** Both teammates should review the statements below and adjust them to reflect any exact edits, testing sessions, demo recording, or deployment actions completed personally during the build window.

---

## Team Details

- **Team Name:** Unvague
- **College / Dept / Year:** SR University, CSE, 2nd Year
- **Project:** BriefReady — Project Brief Review

---

## Aitha Venkata Sai (Team Leader — `venkatasaiaitha@gmail.com`)

**Primary Area:** Matching engine, validation logic, labeling & release

- Owns the deterministic browser pipeline (`src/engine/`): clause splitting with exact character offsets (`splitter.ts`), modifier and vague-term detection (`modifiers.ts`), directional negation scoping and comma-boundary guards (`matcher.ts`), contradiction detection and conservative scoring (`scorer.ts`), brief/checklist/question builders (`briefBuilder.ts`), and runtime invariant validation (`analyzer.ts`).
- Owns static deployment configuration (`vercel.json` with strict CSP `connect-src 'none'`), TypeScript/Vite build verification, GitHub repository management, and Vercel deployment.
- Shares responsibility for reviewing all labels, edge cases, and explaining the entire product during judging.

---

## Ravuri Pranitha (`ravuripranitha64@gmail.com`)

**Primary Area:** Interface UX, editable word lists, test fixtures, user research & demo

- Owns the product interface flow and visual polish (`src/components/`): Intake paste experience, side-by-side verbatim Original Request highlighting, Review/Unmatched/Brief/Questions workflow, dark/light theme parity, and mobile segmented switching.
- Owns the editable JSON word lists (`src/data/decisions.json`, `modifiers.json`, `vagueTerms.json`, `questions.json`) and the 15 synthetic sample requests with expected labels (`src/data/samples.json`).
- Owns executing the real-user testing protocol in `USER_TESTING_AND_EVAL.md` (when run with anonymized requests) and preparing the Round 2/3 functional demonstration walkthrough.
- Shares responsibility for reviewing all labels, edge cases, and explaining the entire product during judging.
