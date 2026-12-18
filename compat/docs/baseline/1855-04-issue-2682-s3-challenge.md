# Challenger Report — Item 04 (#2682) Slice 3 (PR #2701)

- **Branch:** `gemini/1855-04-issue-2682-s3-internal-factories`
- **PR:** #2701
- **Audited HEAD:** `e7e6c31cddc1e78a13245dd1f903ea2ecd59cf39`
- **Date:** 2026-12-10

## Findings

### F1 (HIGH — Hard Rule 3 / Merge Gate Blocker): Forbidden `as unknown as` in added lines — **FIXED**

- **Locations:**
  - `functions/tests/complex-pow-1086.test.ts:72`
  - `functions/tests/hypot-nan-1259.test.ts:20`
  - `functions/tests/hypot-nan-1259.test.ts:24`
  - `functions/tests/hypot-nan-1259.test.ts:27`
  - `functions/tests/round-ties-996.test.ts:20`
- **Evidence:** `git diff origin/main...HEAD` adds 5 lines containing `as unknown as Fn` when rewriting `F.factory_*` / `math.factory_*` to `internalFactories.factory_*`. Hard Rule 3 forbids `as unknown as` in ANY added line of `.ts/.mts/.cts/.tsx/.js/.mjs/.cjs` (enforced by the scripted merge gate).
- **Expected fix:** Replace those 5 casts with direct calls or a typed helper (e.g. `Reflect.apply` / typed function signature without `as unknown as`), matching the pattern already used in `functions/tests/parity/g12-exports.test.ts`.
- **Resolution:** Replaced all 5 `as unknown as Fn` casts with `Reflect.apply(internalFactories.factory_*, undefined, ...)` wrappers. Verified by `functions/tests/challenger-2682-s3.test.ts` and the 3 updated test files passing.

### F2 (MEDIUM — Missing Step PR 3 acceptance item from #2682): Stale `factory_` handling not updated — **FIXED**

- **Locations:**
  - `functions/src/type/chain/native-chain.ts:17,40`
  - `tools/generate-functions-reference.mjs:391,401-404,452-455`
- **Evidence:** Issue #2682 Step PR 3 explicitly requires:
  > Update the `factory_` handling in `functions/src/type/chain/native-chain.ts:40` and `tools/generate-functions-reference.mjs:401`.
  > Neither file was modified in PR #2701. `native-chain.ts` still checks `!name.startsWith('factory_')`, and `generate-functions-reference.mjs` still maintains a dead `factoryShadows` array and `if (name.startsWith('factory_'))` branch.
- **Expected fix:** Remove the obsolete `factory_` special-case handling from `functions/src/type/chain/native-chain.ts` and `tools/generate-functions-reference.mjs`.
- **Resolution:** Removed the obsolete `factory_` check and doc reference from `functions/src/type/chain/native-chain.ts`, and removed `factoryShadows` and the `factory_` branch from `tools/generate-functions-reference.mjs`. Verified by `functions/tests/challenger-2682-s3.test.ts` passing.

## Notes on Verified Items

- `compat` imports, `functions/package.json` `./internal/factories` export, `functions/tsdown.config.ts`, `functions/tsconfig.dts.json`, `tools/test/export-lock.json`, `compat/src/internal-names.generated.ts`, and `tools/test/bundle-budget.json` (under the #2682 budget-removal override) are properly wired.
- Commit messages and PR body use `Refs #2682` / `Refs #1855` only (no forbidden closing keywords).
- CI `Test (24.x)` failed on 3 pre-existing `Decimal.prototype` spy tests (`compat/tests/parity/bignumber-tiny-cosh.test.ts`, `bignumber-reciprocal-of-trig.test.ts`, `bignumber-large-unit-power.test.ts`); all `functions` tests, `Compile & Lint`, `Pinned MathJS unit suite against compat`, `Benchmark baseline`, `Architecture docs`, and `Browser` passed.
