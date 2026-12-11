# #2484 slice 7 challenge (Refs #2484, Refs #1855)

Branch `gemini/1855-07-issue-2484-s7-rounding-types` (PR #2720, head 507a7d0e6). Diff audited: declaration-only
(`compat/src/compat-arithmetic-types.ts`), one fixture, fragment. No forbidden patterns, no budget/threshold edits,
no closing keywords.

Runtime probes (pinned mathjs 15.3.0 vs `compat/dist`, identical in all cases): `round([1.234],[1,2])` TypeError;
`round([1.234], bignumber(1))` -> `[1.2]`; `ceil(unit('5.2cm'))` TypeError "Too few arguments";
`ceil(unit('5.25cm'), bignumber(1), unit('cm'))` -> `5.3 cm`; `round(unit('5.25cm'), unit('2 cm'))` Error
"Cannot convert to a unit with a value"; `fix([-0.5,-1.5])` -> `[0,-1]`; `round(matrix([1.25]), bignumber(1))` -> `[1.3]`.

Type probe (`tsc --strict --module nodenext`, file under `compat/tests/`, against `compat/dist`):

## F1 (low, pre-existing catch-all) `compat/src/compat-arithmetic-types.ts:129`

`round(unit('5cm'))` compiles (result `unknown`) through the `<Args extends unknown[]>` catch-all; both runtimes throw
`TypeError: Too few arguments`. mathjs 15.3.0 declarations have no one-argument Unit overload. Failing pin:

```ts
// must NOT compile (mathjs rejects): currently accepted
export const a = round(unit('5cm'));
```

## F2 (medium) `compat/src/compat-arithmetic-types.ts:120`

New collection overloads cover only `number` elements. `ceil([bignumber(1.2)])` resolves to `unknown`; mathjs
declares `ceil<T extends MathCollection>(x: T, n?): T`, and both runtimes return an Array of BigNumber.
Failing pin:

```ts
import { ceil, bignumber, type MathArray, type BigNumber } from '@danielsimonjr/mathts-compat';
export const c: MathArray<BigNumber> = ceil([bignumber(1.2)]); // TS2322 unknown -> MathArray<BigNumber>
```

Same for Fraction/Complex element collections and `CollectionMatrix<BigNumber>`.

Not wired into `tsconfig.test.json` runs: rule 3 forbids `@ts-expect-error`, and a positive failing fixture would
break the compat typecheck gate; the snippets above reproduce each finding.

Verified correct: `ceil([[1.25]], 1)`, `round(unit, bignumber(1), unit('cm'))`, `round(matrix, bignumber(1))`,
rejection of `round(matrix)` to `string` and of array result to `number`.
