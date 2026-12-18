# Challenge: #2484 slice 9 (PR #2723, gcd/lcm/hypot types)

Refs #2484, Refs #1855. Branch `gemini/1855-07-issue-2484-s9-chain-overloads`, head audited `bb88e2c0c`.

## Audit

- Diff is declaration and test only (`compat/src/compat-arithmetic-types.ts`, `compat/src/instance-core.ts`, one fixture, one fixture-list row, doc, fragment). No forbidden patterns, no budget, threshold or expected-value edits, no closing keywords.
- Runtime probe (40 cases: gcd/lcm/hypot lists, variadic, Fraction, BigNumber, mixed, Dense/Sparse, `-0`, `NaN`/`Infinity`, Complex, empty call, chain): pinned mathjs 15.3.0 and compat return identical `typeOf`, values and error class/message.

## Findings

Pinned by `compat/tests/number-theory-2484-s9-challenge.test.ts` (fails on bb88e2c0c).

- **F1 (important)** `compat/src/compat-arithmetic-types.ts:131`: `CompatHypot` ends in `& typeof hypot`, whose wide signature accepts calls that throw `TypeError` in both runtimes and that the mathjs declarations reject: `hypot(complex(3, 4), 4)`, `hypot(3, [4])`, `hypot()`. Each compiles with type `number | BigNumber`.
- **F2 (minor, pre-existing, kept)** `compat/src/compat-arithmetic-types.ts:120`: the `& CompatTypedArithmetic` fallback on `CompatLcm` accepts `lcm([4, 6])` (both runtimes: `Too few arguments in function lcm`; mathjs declarations: TS2554).
- **F3 (minor)** results both runtimes agree on are typed `unknown` or a wide union: `gcd([F(1,2), F(1,3)])` (Fraction), `gcd(3, [4, 6])` (Array `[1, 3]`), `lcm(matrix([4, 6]), [3, 4])` (DenseMatrix), `hypot([bignumber(3), 4])` (BigNumber). mathjs declarations also mistype these, so these are improvements beyond parity, not regressions.

## Commands

- `node <probe> mathjs|compat` (40 cases, identical output).
- `bunx vitest run compat/tests/number-theory-2484-s9-challenge.test.ts`: 2 failed (invalid lines 9-12 compile; 4 valid lines error).

## Resolution (reviewer, pass 3)

- **F1 Fixed.** `CompatHypot` no longer intersects `typeof hypot`; its fallback is `Pick<TypedFunction, keyof TypedFunction>` (metadata only, no call signature), so the three throwing calls are TS2769/TS2554.
- **F2 Fixed.** `CompatLcm` uses the same metadata-only fallback; `lcm([4, 6])` is rejected.
- **F3 Fixed.** Added overloads `gcd(Fraction[]): Fraction`, `gcd(number, MathArray): MathArray`, `lcm(Matrix, Array)` / `lcm(Array, Matrix)`: Matrix, `hypot((number | BigNumber)[] | Matrix): BigNumber`. Probe (pinned mathjs 15.3.0 and compat dist, identical): `hypot([4, bignumber(3)])`, `hypot(matrix([bignumber(3), 4]))` BigNumber 5; `gcd([F(1,2), F(1,3)])` Fraction 1/6; `gcd(3, [4, 6])` Array [1, 3]; `lcm([4, 6], matrix([3, 4]))` and `lcm(matrix([4, 6]), [3, 4])` DenseMatrix [12, 12].
- `bunx vitest run tests/number-theory-2484-s9-challenge.test.ts` (from compat/): 2 passed. `bun run typecheck` (compat): clean.
