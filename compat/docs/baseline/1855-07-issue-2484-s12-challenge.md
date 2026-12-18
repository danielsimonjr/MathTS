# 1855 item 07 (#2484) slice 12 challenge (PR #2732)

Refs #2484, Refs #1855. Branch `gemini/1855-07-issue-2484-s12-unit-divide`, audited at 24d63438f.

## Audit of the diff

- No forbidden pattern, closing keyword, budget, tolerance, skipped test or changed expected value in `git diff origin/main...HEAD`.
- Runtime probes (pinned mathjs 15.3.0 vs compat, identical): `lsolve(sparse, b)` DenseMatrix,
  `lusolve(slu(S,1,0.001), b)` DenseMatrix, `chain(lup(A)).lusolve(b)` DenseMatrix, `lsolve([[2]],[4])` Array,
  `lsolve(A, 5)` TypeError (same message), `lusolve(A, b, 1, 0.5)` TypeError "Too many arguments in function lusolve (expected: 2, actual: 4)".
- Type probes that pass on the branch: `lsolve(sparse)` → Matrix, `lusolve(slu(...))` → Matrix,
  `chain(lup(A)).lusolve(b)` → `MathJsChain<Matrix>`, `lusolve(lup(matrix(A)))` → Matrix, `chain(sparse).lsolve` → `MathJsChain<Matrix>`.

## Findings

| id  | severity                                  | where                                                                         | evidence                                                                                                                                                                                                                                                                                                                                                                                     |
| --- | ----------------------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | pre_existing (same family, not in the PR) | compat `lsolveAll` / `usolveAll` declarations                                 | Both runtimes return `DenseMatrix[]` for a matrix system and `Array[]` for an array system; mathjs declares `Matrix[]` / `MathArray[]`. Compat declares `DenseMatrix[]` for both, so `const x: MathArray[] = math.lsolveAll(A, b)` and `const y: Matrix[] = math.lsolveAll(matrix(A), b)` fail (TS2322, 4 errors). Failing test: `compat/tests/linear-solve-all-2484-s12-challenge.test.ts`. |
| F2  | nit                                       | `compat/tests/chain-linear-solve-2484-s12-type-consumer.mts` (`lusolveValue`) | The fixture pins `math.lusolve(A, [1, 2], 1, 0.5)` as a valid `MathArray` call; both runtimes throw TypeError for a dense array with `order`/`threshold`. The mathjs declaration accepts it too, so the type is mathjs-faithful, but the fixture asserts a call that never returns. Recorded only.                                                                                           |

## Verdict

PR #2732 is correct for what it claims. #2484 remains open (strict fixture 88 vs 8, `*Ctor` aliases, close-out write-up, F1).

## Review resolution

- F1: Fixed. `CompatTriangularSolveAll` (`compat/src/mathjs-linalg/named.ts`) declares `Matrix[]` for a matrix system and `MathArray[]` for an array system; `lsolveAll`/`usolveAll` of `MathJsInstance` use it (`compat/src/instance-core.ts`). `bun test tests/linear-solve-all-2484-s12-challenge.test.ts`: 2 pass, 0 fail.
- F2: Invalid as a defect. The mathjs 15.3.0 declaration `lusolve(A: MathArray, b, order?, threshold?)` accepts the call, and compat mirrors it; the fixture checks the declaration, not a return value. Kept mathjs-faithful.
