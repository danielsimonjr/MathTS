# 1855 item 07 (#2484) slice 8 challenge (2026-12-11)

Refs #2484, Refs #1855. Branch `gemini/1855-07-issue-2484-s8-chain-assertions` (PR 2722, head `2599566ac`).

Audit: diff has no forbidden patterns, no budget/gate edits, no closing keywords, no changed expected values. Runtime probe (14 edge cases: Unit, undefined, null, non-numeric string, SparseMatrix, nested array, `count(5)`/`count(null)` errors, bigint, Complex with Infinity) is identical for mathjs 15.3.0 and compat.

## Findings

- **F1 (important)** `compat/src/compat-predicate-types.ts:31-35`: `CompatIsFinite` has separate `MathArray<E>` and `CollectionMatrix<E>` overloads and no `MathCollection` overload, so `math.isFinite(x)` with `x: MathCollection` fails (TS2769). mathjs declares `isFinite(A: MathCollection): MathCollection` and accepts it.
- **F2 (important)** same lines: `math.isFinite(math.sparse([[1, 0]]))` fails (TS2769, `BridgeMatrix` is not a `CollectionMatrix<unknown>`: `toArray()` returns `unknown`). Both runtimes return SparseMatrix `[[true, true]]`; mathjs compiles it.

Pinned (failing) by `compat/tests/chain-predicates-2484-s8-challenge-type-consumer.mts`, added to `compat/tests/chain-generic-2484-s4-challenge.test.ts`. The same file with `mathjs` as the import compiles with 0 diagnostics (strict NodeNext).

Command: `cd compat && bunx vitest run tests/chain-generic-2484-s4-challenge.test.ts` -> 1 failed (4 diagnostics, lines 11-12).

## Resolution (reviewer pass)

- **F1 Fixed**: `CompatIsFinite` gains a last overload `(x: MathCollection | BridgeMatrix): MathCollection` (mathjs's declared result); the typed `MathArray<E>` / `CollectionMatrix<E>` overloads still return boolean collections.
- **F2 Fixed**: the same overload accepts `BridgeMatrix` (the `sparse(...)` result).

Command: `cd compat && bunx vitest run tests/chain-generic-2484-s4-challenge.test.ts` -> 1 passed (0 diagnostics).
