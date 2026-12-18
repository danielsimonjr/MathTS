# #2484 slice 16 challenge (PR #2747, nthRoots declaration)

Refs #2484, Refs #1855. Branch `gemini/1855-07-issue-2484-s16-strict-fixture`, audited head 01ad68159.

## Audit

- Diff: declaration + tests only; no forbidden pattern added in src beyond the pre-existing
  `as unknown as F` in `withCompatComplexResults` (unchanged line). No budget, gate, tolerance or
  expected-value edits. No closing keywords.
- Runtime probe (mathjs 15.3.0 vs compat dist), `nthRoots` with (4,2), (-8,3), (0,3), (4), (NaN,2),
  (Infinity,2), (-0,2), (4,0), (4,-2), (4,2.5), ([4,9],2), ('4',2), (4n,2): identical results and
  identical error messages in every case.

## Findings

- **F1 (medium) `compat/src/complex-results.ts:23-27`.** `CompatNthRoots` is
  `((value, root?: number) => Complex[]) & typeof nthRoots`. The intersection keeps the native
  overloads, so the type accepts `nthRoots([4, 9], 2)`, `nthRoots(4n, 2)` and
  `nthRoots(4, bignumber(2))` (instance and named export). Pinned mathjs declares
  `nthRoots(a: number | BigNumber | Complex, n?: number)` and rejects all three (TS2345); both
  runtimes throw `Unexpected type of argument in function nthRoots` for all three.
  Failing pin: `compat/tests/nth-roots-2484-s16-challenge.test.ts` (fixture
  `nth-roots-2484-s16-challenge-invalid.mts`, lines 8-13 get no error today).
- **F2 (low) `compat/tests/nth-roots-2484-s16.test.ts`.** The test named "rejects results and
  arguments that neither runtime gives" has only result lines in its fixture; no invalid argument
  is checked, which is why F1 was not caught.

## Commands

- `bun nr-probe.mjs` (runtime table above, both libraries).
- `bunx tsc --ignoreConfig --noEmit --strict --module nodenext --moduleResolution nodenext --skipLibCheck compat/tests/nth-roots-2484-s16-challenge-invalid.mts` → 0 errors (expected 6).
- Same probe with `mathjs` as the import → TS2345 on each line.
- `bun test compat/tests/nth-roots-2484-s16-challenge.test.ts` → 1 pass (runtime), 1 fail (F1).

## Review resolution (pass 3)

- **F1 Fixed.** `CompatNthRoots` now intersects the mathjs-shaped signature with
  `Omit<typeof nthRoots, never>` (typed-function metadata only, no native call signatures).
  `bun test compat/tests/nth-roots-2484-s16-challenge.test.ts` → 2 pass.
- **F2 Fixed.** `nth-roots-2484-s16-invalid.mts` gains three argument lines (array, bigint,
  BigNumber root); `bun test compat/tests/nth-roots-2484-s16.test.ts` → 3 pass.
