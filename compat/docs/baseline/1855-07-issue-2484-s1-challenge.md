# Challenge Report — Item 07 (`#2484`) Slice 1 (Refs #2484, Refs #1855)

Audited PR `#2706` (`gemini/1855-07-issue-2484-s1-baseline-guards`, commit `15c4323b2`).

## Verified Passing

- Hard rules: no forbidden TypeScript patterns (`any`, `as any`, `as unknown as`, `<any>`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, `.skip(`), no `bundle-budget.json` or `wall-clock-gates.json` edits, no closing keywords in PR title/body/commit messages, changelog fragment present.
- Reproduced `node compat/docs/baseline/audit-declarations-2484.mjs`: 95 names (69 present-as-type, 4 value-only, 22 absent; 19 mutual, 4 `m2cOnly`, 4 `c2mOnly`, 42 `neither`).
- Reproduced `/home/box/.gemini/tmp/issue-2484/strict/run-strict.sh`: 190 diagnostics on compat vs 8 on pinned `mathjs@15.3.0`.

## Findings

### F1 (Medium) — Missing per-name assignability list in baseline doc and script output

- **Location:** `compat/docs/baseline/issue-2484-declaration-audit-2026-12-10.md:41-51`, `compat/docs/baseline/audit-declarations-2484.mjs:170-205`
- **Evidence:** The Slice 1 specification requires recording both the re-derived count **and the list** in `compat/docs/baseline/`. Currently, both the script JSON output and the markdown table report only aggregate counts (`19` mutual, `4` `m2cOnly`, `4` `c2mOnly`, `42` `neither`) without listing which of the 69 present-as-type names fall into each bucket.

### F2 (Medium) — Generic types with required type parameters misclassified as `neither` via 0-arg `TS2314`

- **Location:** `compat/docs/baseline/audit-declarations-2484.mjs:147-179`, `compat/docs/baseline/issue-2484-declaration-audit-2026-12-10.md:48`
- **Evidence:** `audit-declarations-2484.mjs` checks assignability using 0 type arguments (`declare const _m0: M0; export const _c0: C0 = _m0;`) and counts any `tsc` error on the line as non-assignable. Probing the error codes on `m2c.ts` and `c2m.ts` shows 4 of the 42 `neither` names fail solely with `TS2314` ("Generic type requires 1 type argument(s)"):
  - `FactoryFunction` (`m2c: [TS2314]`, `c2m: [TS2314]`)
  - `MathJsChain` (`m2c: [TS2314]`, `c2m: [TS2314]`)
  - `MatrixFromFunctionCallback` (`m2c: [TS2314]`, `c2m: [TS2314]`)
  - `NoLiteralType` (`m2c: [TS2314]`, `c2m: [TS2314]`)
- **Recommendation:** Separate `TS2314` (generic-arity) from structural `TS2322` mismatches, or instantiate generic types with a concrete type argument (matching `compat/tests/public-type-scan-consumer.mts`) so the structural non-mutual count is accurate.

### F3 (Low) — Audit script silently ignores missing `compat/dist/index.d.ts` and `.d.ts` `skipLibCheck: false` errors

- **Location:** `compat/docs/baseline/audit-declarations-2484.mjs:19, 77-87`
- **Evidence:** If `compat/dist/index.d.ts` has not been built, `audit-declarations-2484.mjs` does not fail fast; `tsc` emits `TS2307` and the script exits 0 reporting all 95 names as `absent`. Additionally, `lineErrors()` only parses errors in the generated probe files (`tm.ts`, `vm.ts`, `tc.ts`, `vc.ts`, `m2c.ts`, `c2m.ts`), silently discarding any `skipLibCheck: false` diagnostics emitted inside `compat/dist/index.d.ts` or `node_modules/mathjs/types/index.d.ts`.

### F4 (Low) — Wording omits 46 capitalized value-only exports in `export const { ... }` blocks

- **Location:** `compat/docs/baseline/audit-declarations-2484.mjs:22-38`, `compat/docs/baseline/issue-2484-declaration-audit-2026-12-10.md:16`
- **Evidence:** Both files describe the 95 names as all capitalized exports of `node_modules/mathjs/types/index.d.ts`. In fact, `node_modules/mathjs/types/index.d.ts` also has two `export const { ... }` blocks (lines 4141 and 7721) exporting 46 capitalized value-only names (39 `*Dependencies` objects, 6 constants `LN2`/`LN10`/`LOG2E`/`LOG10E`/`SQRT1_2`/`SQRT2`, and `Node`). Clarifying the scope as "95 capitalized type/interface/re-export declarations" avoids ambiguity.

## Review Resolution

- **F1 — Fixed:** Updated `compat/docs/baseline/audit-declarations-2484.mjs` to emit per-name arrays (`mutual`, `m2cOnly`, `c2mOnly`, `neither`, `genericArity`) and recorded the complete per-name breakdown in `compat/docs/baseline/issue-2484-declaration-audit-2026-12-10.md`.
- **F2 — Fixed:** Separated `TS2314` (required generic type arguments) into its own `genericArity` bucket (4 names: `FactoryFunction`, `MathJsChain`, `MatrixFromFunctionCallback`, `NoLiteralType`), leaving 38 structural `neither` names (46 structural non-mutual, 50 including generic-arity).
- **F3 — Fixed:** Added `existsSync` fail-fast guards for `node_modules/mathjs/types/index.d.ts` and `compat/dist/index.d.ts` in `audit-declarations-2484.mjs`, plus `externalDtsErrors()` to surface any `skipLibCheck: false` diagnostics outside the probe files and exit non-zero if any occur (verified `skipLibCheckDtsErrors: []`).
- **F4 — Fixed:** Clarified both `audit-declarations-2484.mjs` and `issue-2484-declaration-audit-2026-12-10.md` to scope the 95 names as capitalized type/interface/re-export declarations and explicitly note the 46 capitalized value-only names in `export const { ... }` blocks.
