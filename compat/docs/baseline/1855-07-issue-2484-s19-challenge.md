# Challenge: #2484 slice 19 (Refs #2484, Refs #1855)

Audit of PR #2754 (`string` array overloads, chain `pickRandom`). Hard rules: no forbidden patterns, no budget/gate edits, no closing keywords, no changed expected values.

Probes (pinned mathjs 15.3.0 vs compat build): `chain(matrix([1,2,3])).pickRandom(2)` DenseMatrix in both; `pickRandom({number: 2})`, `pickRandom([1,1,1], 2)` arrays in both and still accepted by tsc; `string([1,[2]])` `['1',['2']]` in both.

## F1 (low): chain `pickRandom()` of a nested array is typed as the row

- `compat/src/chain-types.ts:192` `PickRandomChainMethod` returns `MathJsChain<Element>` with `Element = number[]` for `chain([[1,2],[3,4]])`.
- Both runtimes flatten and hold a number (`chain([[1,2],[3,4]]).pickRandom().done()` gives e.g. `4` / `2`).
- mathjs's declaration has the same gap, so this is not a fixture regression.
- Failing test: `compat/tests/pick-random-nested-2484-s19-challenge.test.ts` (tsc TS2322 on the fixture).

## F2 (nit): `string` of a mixed-depth array is typed `string[]`

- `functions/src/factories/index.ts:2452`: `string([1, [2]])` selects `string(readonly unknown[]): string[]`; both runtimes return `['1', ['2']]`. Not pinned by a test (a `string[]` result is assignable to any wider target).

## Review resolution

- F1: Fixed. `PickRandomChainMethod` returns `MathJsChain<FlatElement<Element>>` (recursive flatten), and `FlatElement<Element>[]` with a count. `bun test compat/tests/pick-random-nested-2484-s19-challenge.test.ts`: 2 pass. Nested `pickRandom(2)` added to the slice fixture.
- F2: Fixed. The flat `string(readonly unknown[]): string[]` overload became `string<T extends readonly unknown[]>(x: T): StringResult<T>` (shape-preserving mapped type, exported from functions), and the chain `string` method reads `StringChainResult<Held>`, so `string([1, [2]])` is `(string | string[])[]`. The positive and INVALID fixtures pin it. Strict fixture stays at 67.
