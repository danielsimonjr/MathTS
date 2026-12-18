# #2484 slice 11 challenge (PR #2728, `cube`/`cbrt` types)

Refs #2484, Refs #1855. Challenger pass on head `5b15cad1f`.

## Audit

- Diff: declarations and tests only (`compat-arithmetic-types.ts`, `instance-core.ts`,
  `named-dispatch-exports.ts`, one type-consumer fixture). No forbidden patterns, no
  budget/threshold edits, no changed expected values, no closing keywords.
- Runtime probes (mathjs 15.3.0 vs compat, identical): `cbrt(bignumber(-8))` -2,
  `cbrt(bignumber(2))` 64-digit value, `cbrt(bignumber(NaN))` NaN, `cbrt(bignumber(-Infinity))`
  -Infinity, `cube(bignumber('-0'))` 0, `cbrt(unit('2 m'))` `1.2599… m^0.333…`,
  `cbrt(unit('-8 m^3'))` `-2 m`, `cube(unit('m'))` `m^3`, `cbrt(complex(-8,0), true)` and
  `cbrt(-8, true)` DenseMatrix of 3 roots, chain `cbrt(bignumber(27))` 3.
- Positive types accepted (no diagnostics): `cbrt(8)` number, `cbrt(complex)` / `cube(complex)`
  Complex, chain Complex/number/Unit.

## Findings

- **F1 (minor, pre-existing, `compat/src/compat-arithmetic-types.ts:82`)**: `CompatCbrt` /
  `CompatCube` intersect the permissive `typeof cbrt` / `typeof cube`, so calls that throw a
  TypeError in both runtimes and that the mathjs declarations reject type-check in compat
  (result `unknown`): `cbrt(fraction(1, 8))`, `cbrt(matrix([8]))`, `cube([2])`,
  `chain(fraction(1, 8)).cbrt()`, `cbrt(unit, true)`. Evidence:
  `bunx tsc --ignoreConfig --noEmit --strict --module nodenext --moduleResolution nodenext --skipLibCheck compat/tests/cube-cbrt-2484-s11-challenge-invalid.mts`
  exits 0; the same calls against `mathjs` give TS2769. Failing test:
  `compat/tests/cube-cbrt-2484-s11-challenge.test.ts` (0/5 marked lines rejected).
- Not a finding: `cbrt(x, true)` returns a DenseMatrix in both runtimes while mathjs declares
  `Complex`; that declaration contradicts both runtimes and is not pinned.

## Resolution (reviewer pass)

- **F1: Fixed.** `CompatCube` / `CompatCbrt` (`compat/src/compat-arithmetic-types.ts`) no longer
  intersect `typeof cube` / `typeof cbrt`; they list the accepted overloads only (number,
  BigNumber, Complex, Unit, plus Fraction for `cube`; `cbrt(complex, true)` declares the
  `CollectionMatrix<Complex>` both runtimes return). A chain holding a Fraction (and
  `MathJsChain<Fraction>`, as in mathjs, whose chain `cbrt` excludes Fraction) rejects `cbrt`
  (`FractionRejects` in `compat/src/chain-types.ts`). `bun test
compat/tests/cube-cbrt-2484-s11-challenge.test.ts`: 1 pass (5/5 lines rejected). Strict
  NodeNext fixture: 96 before and after (diffed line by line, identical). All
  `compat/tests/*-type-consumer.mts` compile clean; `cd compat && bun run typecheck` passes.
