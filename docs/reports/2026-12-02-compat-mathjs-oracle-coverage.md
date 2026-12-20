# MathJS 15.3.0 unit oracle coverage

The eight compatibility oracle manifests list 288 distinct files from the pinned
311-file MathJS unit suite. This inventory records the remaining 23 files and the
single test replaced with a public-precision regression. Paths below
are relative to MathJS's `test/unit-tests/` directory.

## Public behavior with a separate precision assertion

| File                           | Disposition                                                                                                                                                                                                                                                                                                                         |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `function/matrix/eigs.test.js` | The upstream recursive comparator reads private BigNumber fields. The compatibility regression in #2063 compares the six-by-six eigensystem and reconstructed matrix through public decimal values at 64-digit precision. The eigs1855 manifest runs the 15 other upstream tests and names the excluded comparator case explicitly. |

## Mixed public and private assertions

| File                    | Disposition                                                                                                                                                                                                                                                    |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `utils/factory.test.js` | Covers public `factory` dependency projection, optional dependencies and metadata alongside private `isFactory` and `sortFactories`. The public cases run in [the named symbol parity suite](../../compat/tests/factories/named/named-symbols-parity.test.ts). |
| `utils/string.test.js`  | The public formatting cases run in [the named and instance format oracle suite](../../compat/tests/dispatch/unary-and-numeric/public-format-oracle-1855.test.ts). The remaining cases exercise private suffix and HTML escape helpers.                         |

## Private implementation tests with public setup

These files construct inputs through the public API, then assert behavior of the
listed private implementation. Public setup calls do not establish coverage for
that private behavior. Their public-facing equivalents belong in tests for the
public functions that use them.

| File                                                   | Private implementation under test                          |
| ------------------------------------------------------ | ---------------------------------------------------------- |
| `expression/operators.test.js`                         | Operator metadata lookup, precedence and associativity     |
| `expression/transform/utils/lastDimToZeroBase.test.js` | Index conversion used by expression transforms             |
| `function/algebra/sparse/csLu.test.js`                 | Internal sparse LU factorization, ordering and permutation |
| `type/matrix/utils/broadcast.test.js`                  | Internal matrix broadcasting helper                        |
| `type/matrix/utils/deepForEach.test.js`                | Internal collection traversal                              |
| `type/matrix/utils/deepMap.test.js`                    | Internal collection mapping                                |
| `type/matrix/utils/reduce.test.js`                     | Internal collection reduction                              |
| `utils/array.test.js`                                  | Array helpers, including resizing and index validation     |
| `utils/customs.test.js`                                | Object and property checks                                 |
| `utils/optimizeCallback.test.js`                       | Callback optimization and arity detection                  |

## Private implementation tests

| File                                  | Private implementation under test                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------------ |
| `constants.test.js`                   | Internal constant factories and class construction                                         |
| `expression/keywords.test.js`         | Internal expression keyword table                                                          |
| `plain/number/arithmetic.test.js`     | Plain-number arithmetic implementation                                                     |
| `utils/bignumber/constants.test.js`   | Decimal constant generators                                                                |
| `utils/bignumber/formatter.test.js`   | Internal Decimal formatter                                                                 |
| `utils/bignumber/nearlyEqual.test.js` | Internal Decimal comparison helper                                                         |
| `utils/function.test.js`              | Memoization helpers                                                                        |
| `utils/latex.test.js`                 | Internal LaTeX symbol conversion                                                           |
| `utils/map.test.js`                   | Internal map wrappers, partitioning and conversion                                         |
| `utils/number.test.js`                | Internal number helpers. Public `format`, `sign` and `isInteger` have separate unit files. |
| `utils/object.test.js`                | Object cloning, extension and comparison helpers                                           |

The file inventory supports the full-suite tracking in #1855. The acceptance
criterion for a single CI command covering the full applicable suite remains open.
