# Collection fixture-gap crosswalk

This crosswalk reconciles the current MathJS-filtered declaration inventory with the
merged #2048, #2051, and #2053 evidence. It is deliberately supplemental: the
inventory's `fixture gap` and observed counts are not rewritten when a dedicated test
covers a position.

## Reproduction

From base `e3c8bbc061a099f2150151975076c3c68a94d0af` (including #2055), the
documented inventory command, using the current contract manifest and the pinned
MathJS oracle, emits 52 fixture-gap rows. The crosswalk below links evidence for
49 of those positions. Three positions remain within this filtered inventory and
these fixtures.

```text
audit_dir="$(mktemp -d)"
cd functions
NATIVE_COLLECTION_MANIFEST="$audit_dir/collection-manifest.jsonl" \
  bunx vitest run tests/collection-contract-1873.test.ts --maxWorkers=1
cd ..
npm install --prefix "$audit_dir" --no-save typescript@5.7.3
compiler="$audit_dir/node_modules/typescript"
bun docs/reports/2026-12-01-native-collection-coverage/inventory.mjs \
  "$PWD" docs/reports/2026-12-01-native-collection-coverage/fixture-results.tsv \
  "$compiler" \
  --manifest="$audit_dir/collection-manifest.jsonl" --mathjs
```

The checker package follows the report's documented TypeScript checker setup;
the manifest itself was produced by `functions/tests/collection-contract-1873.test.ts`.
The contract run passed 397 tests. The historical `fixture-results.tsv` input remains
the generator's input, so this report does not claim that dedicated tests increased
its observed count.

## Per-position crosswalk

The following lists are the exact inventory positions. `#2048` is scalar/control or
text operand evidence; `#2051` is domain/host-object evidence; and `#2053` is numeric
sparse-adapter evidence with direct and expression routes. Each reference is a
dedicated test file in this revision.

| Evidence                                                                                                               | Positions                                                                                                                                                                                                                                     | Interpretation                                                                                                                                                                                                              |
| ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [#2048](https://github.com/danielsimonjr/MathTS/pull/2048) — `functions/tests/native-scalar-operands-1873.test.ts`     | `ceil[2]`, `compareText[1]`, `compareText[2]`, `fix[2]`, `floor[2]`, `isPrime[1]`, `nthRoot[1]`, `nthRoot[2]`, `quantileSeq[2]`, `round[2]`, `setCartesian[1]`, `setCartesian[2]`                                                             | Dedicated direct and expression checks. The rounding precision and statistical controls are scalar/domain roles, not collection claims.                                                                                     |
| [#2051](https://github.com/danielsimonjr/MathTS/pull/2051) — `functions/tests/collection-domain-evidence-2007.test.ts` | `compile[1]`, `equalText[1]`, `equalText[2]`, `evaluate[1]`, `matrixFromFunction[1]`, `parse[1]`, `print[2]`, `resolve[1]`, `simplify[2]`, `slu[1]`, `solveODE[2]`, `solveODE[3]`, `splitUnit[2]`, `subset[1]`, `to[1]`, `to[2]`, `toBest[2]` | Domain, callback, source-text, selector, solver-control, or unit operands. These are intentional host/domain boundaries, with expression cases where supported.                                                             |
| [#2053](https://github.com/danielsimonjr/MathTS/pull/2053) — `functions/tests/collection-sparse-values-1873.test.ts`   | `concat[1]`, `corr[1]`, `diff[1]`, `gcd[1]`, `kron[1]`, `lyap[1]`, `lyap[2]`, `pow[1]`, `sqrtm[1]`, `sylvester[1]`, `sylvester[2]`, `sylvester[3]`                                                                                            | Numeric values and shapes are checked through direct and expression routes with matrix-package `SparseMatrix`. `corr[2]` and `kron[2]` are covered there with Arrays (mixed operands), not sparse matrices.                 |
| This branch — `functions/tests/collection-gap-crosswalk-1873.test.ts`                                                  | `corr[2]`, `gcd[2]`, `gcd[3]`, `kron[2]`                                                                                                                                                                                                      | Focused direct and expression checks close the missing operand-position evidence with matrix-package sparse values. Result-class ownership remains tracked by [#2005](https://github.com/danielsimonjr/MathTS/issues/2005). |

The four table rows account for 45 positions. #2048 also tests `std[2]` and
`variance[2]` as scalar axes and `std[3]` and `variance[3]` as normalization
controls. Those four positions bring the evidence-backed total to 49.

## Remaining positions in this crosswalk

The shared inventory still reports three rounding positions. Existing tests
exercise Array rounding and direct boxed-matrix cases, including
[`factory-signatures-1860.test.ts`](../../functions/tests/factory-signatures-1860.test.ts)
and [`issue-968-items.test.ts`](../../functions/tests/issue-968-items.test.ts).
The remaining work is to verify the matrix-package overload with a precision
argument through both direct calls and expressions.

| Position   | #2048 fixture                                          |
| ---------- | ------------------------------------------------------ |
| `ceil[1]`  | `ceil(1.234, 2)` tests the scalar precision argument.  |
| `fix[1]`   | `fix(-1.234, 2)` tests the scalar precision argument.  |
| `floor[1]` | `floor(1.234, 2)` tests the scalar precision argument. |

`gcd(18, 12, input)` has committed direct and expression numerical evidence with a
matrix-package sparse input. The observed boxed result family is tracked in #2005.

The mixed `kron` case also exposes a declaration gap. Its runtime accepts a
matrix-package sparse right operand, while the factory overload currently lists
Arrays and boxed matrices. The fixture verifies runtime dispatch.
