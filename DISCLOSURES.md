# Disclosures: Tools, Libraries, Models, Data & AI Assistance

This document satisfies the hackathon's **Submission Integrity** and **Round 2 Submission** requirements (*General Rules #5, #6, #7, #10, #17*).

---

## 1. AI Models & External APIs in the Product

- **AI models / LLMs used in the running product:** **None.**
- **External APIs / backend services / databases:** **None.** All request parsing, matching, labeling, editing, and copying run strictly inside the user's browser using deterministic TypeScript rules and local JSON files.
- **Analytics / telemetry / tracking scripts:** **None.**
- **Network enforcement:** Production hosting (`vercel.json`) applies `Content-Security-Policy: ... connect-src 'none';` so the browser blocks any runtime API/WebSocket request.

---

## 2. AI Assistance During Planning & Development

Per General Rule #7, significant AI tools used to create the submission are disclosed truthfully:

| Stage | Tool | What It Was Used For |
|---|---|---|
| Round 1 (Plan) | Claude (Anthropic) | Desk research synthesis and drafting the Round 1 PDF plan (previously disclosed in Round 1 Section 13). |
| Round 2 (Build) | Antigravity AI coding assistant | Scaffolding the Vite/React/TypeScript project, drafting the modular TypeScript rule engine, JSON word lists, 15 synthetic sample fixtures, Vitest suite, responsive UI components, and Round 2 Markdown documentation. |

All product code, rule decisions, sample expectations, UI behavior, and documentation are inspectable in this repository and must be reviewed and understood by both team members so either member can explain and defend any technical decision during judging (General Rule #16).

---

## 3. Open-Source Libraries & Templates

No pre-built website template, commercial boilerplate, or prior BriefReady codebase was reused. The project was scaffolded cleanly for Round 2 using standard open-source libraries:

### Runtime Dependencies
| Package | Purpose | Licence |
|---|---|---|
| `react` | UI rendering & state | MIT |
| `react-dom` | Browser DOM mounting | MIT |
| `lucide-react` | Crisp UI icons | ISC |

### Development & Test Dependencies
| Package | Purpose | Licence |
|---|---|---|
| `vite` | Dev server & production bundler | MIT |
| `@vitejs/plugin-react` | React Fast Refresh & JSX transform | MIT |
| `typescript` | Static type checking (strict mode) | Apache-2.0 |
| `tailwindcss` & `@tailwindcss/vite` | Utility styling & design tokens | MIT |
| `vitest` | Unit & sample evaluation test runner | MIT |
| `@types/react` & `@types/react-dom` | TypeScript DOM/React type definitions | MIT |

### Typography
- `Newsreader`, `Inter`, and `JetBrains Mono` loaded via Google Fonts stylesheet (`fonts.googleapis.com` / `fonts.gstatic.com`, SIL Open Font License), with full local system fallback stacks so the interface remains readable offline.

---

## 4. Datasets & Evidence Sources

- **Built-in sample requests (`src/data/samples.json`):** 15 **synthetic** test fixtures written specifically to evaluate clause splitting, negations, hedges, vague terms, contradictions, unmatched clauses, and XSS plain-text safety. They are **not** real client messages or user interviews.
- **Word lists (`src/data/*.json`):** Authored specifically for BriefReady (`decisions.json`, `modifiers.json`, `vagueTerms.json`, `questions.json`).
- **Secondary research cited in Round 1 Plan (accessed Dec 2026):**
  - iHire — *The Freelance Revolution* (2026 U.S. workforce report)
  - PMI — *Requirements Management? Required for Success* (2014)
  - it-daily — report on freelancermap *Freelancer-Kompass 2026*

---

## 5. Hosting & External Services

- **Source control:** GitHub (public repository for judge review).
- **Static hosting:** Vercel static site (`dist/` output, no serverless functions, no environment secrets, no server-side logs of pasted content).
