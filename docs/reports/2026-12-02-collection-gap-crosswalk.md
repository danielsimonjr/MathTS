# Collection fixture-gap crosswalk

This crosswalk reconciles the current MathJS-filtered declaration inventory with the
merged #2048, #2051, and #2053 evidence. It is deliberately supplemental: the
inventory's `fixture gap` and observed counts are not rewritten when a dedicated test
covers a position.

## Reproduction

From this checkout (`e3c8bbc06`, including #2055), the documented inventory command,
using the current contract manifest and the pinned MathJS oracle, emits 50 fixture-gap
rows. Forty-seven have dedicated evidence below; three remain genuine uncovered
numeric collection positions. The distinction explains the often-quoted “47”
filtered positions without changing the generator output.

```text
bun docs/reports/2026-12-01-native-collection-coverage/inventory.mjs \
  /tmp/mathts-1873-ledger-only \
  docs/reports/2026-12-01-native-collection-coverage/fixture-results.tsv \
  /tmp/mathts-1873-ledger-only/ts-api.cjs \
  --manifest=/tmp/mathts-1873-ledger-only/collection-manifest.jsonl --mathjs
```

The manifest itself was produced by `functions/tests/collection-contract-1873.test.ts`;
the contract run passed 397 tests. The historical fixture-results input remains the
generator's input, so this report does not claim that dedicated tests increased its
observed count.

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

These four rows contain 47 positions as written above. The two matrix statistical
controls `std[2]` and `variance[2]` are also covered by
the scalar-operand test's direct/expression cases. They are scalar normalization/axis
controls, not numeric collection operands.

## Genuine remaining positions

The inventory still reports these three positions as fixture gaps, and no merged test
claims collection coverage for them:

| Position   | Why it remains                                                                                                  |
| ---------- | --------------------------------------------------------------------------------------------------------------- |
| `ceil[1]`  | The current dedicated case checks scalar precision (`ceil(1.234, 2)`), not a collection in the first position.  |
| `fix[1]`   | The current dedicated case checks scalar precision (`fix(-1.234, 2)`), not a collection in the first position.  |
| `floor[1]` | The current dedicated case checks scalar precision (`floor(1.234, 2)`), not a collection in the first position. |

`std[2]` and `variance[2]` are intentionally classified as scalar controls rather than
remaining native collection gaps. Likewise, `gcd(18, 12, input)` has direct and
expression numerical evidence across Array, boxed sparse, native dense, and native
sparse families; its boxed result-family distinction is #2005, not an untested value.
