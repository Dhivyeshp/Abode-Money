# Name Verification App — Plan

## Stack
- Next.js 16 (App Router, TypeScript) — single repo, frontend + API routes.
- Store: in-memory module singleton (`lib/store/targetStore.ts`) — sufficient for `next dev`/`next start` (single process) and for a reviewer running this locally. Swap the two functions in that one file for Upstash Redis (or similar) if deploying to a stateless multi-instance host like Vercel; nothing else changes.
- Matching libs: `natural` (npm) for Jaro-Winkler distance, Double Metaphone, Levenshtein — avoid hand-rolling phonetic algorithms. `@types/natural` doesn't match the installed major version (declarations aren't exported, `DoubleMetaphone` needs `new`), so `types/natural.d.ts` declares only the verified subset actually used here.
- Tests: Vitest, unit tests run the 30 provided pairs as fixtures.

## Architecture — black-box separation

```
app/
  api/
    generate/route.ts    -> POST { prompt } -> calls generator, writes result to store, returns { name }
    verify/route.ts      -> POST { candidate } -> reads store (string only), calls verifier, returns { match, confidence, reason }
    target/route.ts      -> GET -> returns latest name (for UI display)
  page.tsx               -> UI: prompt box + generate button, candidate box + verify button, result panel
lib/
  generator/
    generate.ts           -> parseConstraints(prompt) + buildName(constraints)
    nameData.ts            -> curated first/last name pools per cultural style, particles (Al, ibn, bin, El)
  verifier/
    verify.ts              -> verifyName(target, candidate) -> { match, confidence, reason }
    normalize.ts            -> unicode strip, casing, punctuation, tokenize
    nicknames.ts             -> curated bidirectional variant map
    scoring.ts                -> per-token scoring + overrides
    align.ts                   -> token-count alignment (merge collapsing)
  store/
    targetStore.ts            -> setLatest(name), getLatest() — in-memory singleton. ONLY this file holds the "latest" state.
tests/
  verifier.test.ts             -> all 30 cases as assertions, plus stability/edge-case checks
  generator.test.ts             -> constraint-satisfaction smoke tests
types/
  natural.d.ts                  -> minimal ambient types for `natural`, since @types/natural is stale
```

**Enforced isolation**: `lib/verifier/*` must never import from `lib/generator/*`. Verifier only calls `store/targetStore.getLatest()`, which returns a plain string — no prompt, no generator internals, no LLM/chat state (there is no LLM in this design; generator is deterministic/rule-based, so there's no shared model context to leak in the first place). An ESLint rule (`no-restricted-imports`, scoped to `lib/verifier/**` in `eslint.config.mjs`) makes this a build-time guarantee, not just discipline — verified by lint-testing a deliberate violation.

## Generator design
Rule-based (no external LLM call — deterministic, free, no API key needed):
1. Parse prompt for signals: cultural style keywords (arabic/slavic/western/east-asian), required particles ("al", "ibn", "bin", "el", "bint"), max word count (regex over phrases like "no more than N words").
2. Pick from curated name-component pools matching the detected style; assemble respecting max-word-count and required-particle constraints.
3. Store result as the new "latest" via `targetStore.setLatest(name)`.
4. Return the name string to the UI.

Each call overwrites "latest" — matches spec ("generating again updates what latest means").

## Verifier design (all 30 test cases pass — `npm test`)

Pipeline per `verifyName(target, candidate)`:
1. **Normalize**: NFKD strip diacritics (`\p{M}` regex), lowercase, hyphens/apostrophes → space, strip remaining punctuation, collapse whitespace.
2. **Tokenize** into words, preserving order.
3. **Order-swap guard**: if both token sequences are the exact same multiset but in different order → force NO MATCH (identity depends on order: `Ali Hassan` ≠ `Hassan Ali`, `Fatima Zahra` ≠ `Zahra Fatima`, `Abdullah ibn Omar` ≠ `Omar ibn Abdullah`). Runs before anything else.
4. **Alignment**: if token counts differ (e.g. `Abdul Rahman` vs `Abdulrahman`), brute-force every way to collapse the longer side's tokens into contiguous merged groups, and pick the equal-length alignment that maximizes total per-token score.
5. **Per-token scoring** (`scoring.ts`), in order:
   - exact string match → 1.0
   - curated variant map (`bob`/`robert`, `liz`/`elizabeth`, `sean`/`shawn`/`shaun`) → 1.0. `liam`/`william` is deliberately excluded — case #30 is a non-match despite common real-world usage.
   - **surname-suffix override** (last token only): a trailing "i" appended to an otherwise-identical surname (`Rashid`/`Rashidi`) denotes a different lineage/root in Arabic naming convention → hard 0, distinct from a dropped double consonant (`Hassan`/`Hasan`), which IS the same name.
   - **gendered-suffix override**: identical stem with a final `a`↔`o` vowel swap (`Maria`/`Mario`) → hard 0. Naive edit-distance scores this pair very high, so it must run before thresholding.
   - otherwise: Jaro-Winkler similarity, floored to 0.93 if the two tokens' primary Double Metaphone codes match. This floor is what separates `Katherine`/`Catherine` (phonetically confirmed, JW .926 → accepted) from `Michael`/`Michelle` (not phonetically confirmed, JW .921 → rejected) even though their raw JW scores are within 0.005 of each other.
6. **Combine**: confidence = mean of per-token scores. First and last token must each individually clear the same 0.93 floor (prevents a strong surname match from masking a wrong first name, e.g. `Michael`/`Michelle Thompson`).
7. **Decide**: `match = floor cleared on both ends AND confidence >= 0.85`. `reason` lists which signals fired.
8. **No target yet**: the `/api/verify` route returns `{ error: "NO_TARGET" }` with HTTP 409 instead of calling the verifier — confirmed against a genuinely fresh server process.

Thresholds were derived by computing actual Jaro-Winkler/Levenshtein/Double-Metaphone values for every pair in the 30-case list (not guessed), then picked so a single floor (0.93) cleanly separates every MATCH pair from every NO-MATCH pair once the three explicit overrides (order-swap, surname-suffix, gendered-suffix) are applied. `npm test` runs all 30 as individual assertions.

## API contract
- `POST /api/generate` — body `{ prompt: string }` → `{ name: string }`
- `GET /api/target` — → `{ name: string | null }`
- `POST /api/verify` — body `{ candidate: string }` → `{ match: boolean, confidence: number, reason: string }` or 409 `{ error: "NO_TARGET" }`

## UI (single page)
- Prompt textarea + "Generate" button → shows resulting target name, and keeps a small "current target" indicator visible.
- Candidate input + "Verify" button → shows match/confidence/reason (or the no-target error state).

## Running locally
```
npm install
npm run dev       # http://localhost:3000
npm test          # all 30 verifier cases + generator smoke tests
npm run build     # production build
```
No environment variables or external services required.

## Task checklist
- [x] Scaffold Next.js + TS + Vitest
- [x] `lib/store/targetStore.ts` (in-memory singleton)
- [x] `lib/generator` (nameData pools, parseConstraints, buildName)
- [x] `lib/verifier` (normalize, nicknames, scoring, align, verify)
- [x] API routes (generate/verify/target)
- [x] UI page
- [x] `tests/verifier.test.ts` with all 30 cases — all green
- [x] ESLint import-boundary rule verifier↛generator — verified it actually fires
- [x] Manual end-to-end smoke test (generate → target → verify → NO_TARGET 409 on fresh start)
