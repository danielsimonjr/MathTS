# MathJS 15.3.0 baseline against `@danielsimonjr/mathts-compat`

Measured on 2026-12-09 against `main` `5d7a1613af21847217d43ad2b7cb0cd26e2adb1e`. MathJS sources are tag `v15.3.0` at `0f5c9095c38db71180a175990c73407db4a0db70`. Node is `v22.23.5`. The machine-readable copy is `mathjs-15.3.0-baseline-2026-12-08.json` in this directory.

## Commands

```sh
bunx turbo build --filter=@danielsimonjr/mathts-compat
MATHJS_SOURCE_ROOT=/tmp/mathjs-15.3.0 node compat/scripts/run-mathjs-unit-oracle.mjs all
MATHJS_SOURCE_ROOT=/tmp/mathjs-15.3.0 node compat/scripts/run-mathjs-unit-suite.mjs --out /tmp/mathjs-unit-suite.json --jobs 4
bun test compat/tests/parity/named-instance-pool.test.ts compat/tests/json-type-key-1800.test.ts compat/tests/parity/full-surface.test.ts
cd compat && bunx tsc --noEmit && bunx tsc -p tsconfig.test.json
node tools/test/consumer-typecheck.mjs --module-resolution=NodeNext --skip-build
```

The full-tree command runs every `test/unit-tests/**/*.test.js` file in its own mocha process. It does not stop at the committed manifests. Files the loader classifies as private internals are recorded and then run again in a second mocha process so the refusal is an observed error, not only a static label.

## Headline

| Run                                                         |                                                  Files | Passing | Pending | Failing |
| ----------------------------------------------------------- | -----------------------------------------------------: | ------: | ------: | ------: |
| Pinned manifests (`run-mathjs-unit-oracle.mjs all`, exit 0) |           291 covered, 20 inapplicable, 311 classified |   6,502 |      18 |       0 |
| Full tree, one process per file (exit 1)                    | 291 ran, 18 static not-applicable, 2 crashed at import |   6,489 |      21 |       0 |

Zero tests failed on either run. Nothing was dropped from the 291 public files. The 13-test gap is:

`6502 − 93 + 63 + 16 + 1 = 6489`

| Effect                                                                                                               | Tests | Direction                          |
| -------------------------------------------------------------------------------------------------------------------- | ----: | ---------------------------------- |
| `add.test.js` / `gcd.test.js` / `subtract.test.js` in both `arithmetic1787` (named) and `matrix` (default): 25+34+34 |    93 | counted twice in the manifest sum  |
| `resolve.test.js` imports `simplify.test.js`; the per-file full-tree sum counts those passing tests again            |    63 | counted twice in the full-tree sum |
| `publicUtils1855` greps 4 tests; isolated `factory.test.js` + `map.test.js` pass 3+17 = 20                           |    16 | present only in the full-tree sum  |
| `eigs1855` excludes "eigs diagonalizes matrix with bigNumber"; the full-tree file reports 16 passing                 |     1 | present only in the full-tree sum  |

That excluded eigs case passes when the file is run. It is not a hidden public-API failure. The exclusion stays because the upstream approximate comparator recurses into private BigNumber fields; `compat/tests/parity/g10-eigs.test.ts` is the public-precision equivalent.

Pending is `18 + 2 + 1 = 21`: the two `factory.test.js` `it.skip` titles are omitted from the pinned grep, and the simplify skip is reported again because `resolve.test.js` imports that file. Full-tree pending 21 is not 21 distinct upstream skips.

The full-tree process exits 1 because two private-internals files crash at import (`utils/array.test.js`, `utils/number.test.js`); that exit is the runner rule for a crash, and both files are already on the inapplicable list. The 3 internal assertions inside `factory.test.js` / `map.test.js` are loader refusals of `isFactory` / `sortFactories` / `assign`.

No file that ran sits outside the nine manifests (`filesOutsideManifests: 0`).

## Manifest suites

| Suite           | Files | Passing | Pending | Failing |
| --------------- | ----: | ------: | ------: | ------: |
| algebra1790     |     8 |     130 |       1 |       0 |
| arithmetic1787  |    45 |     996 |       4 |       0 |
| eigs1855        |     1 |      15 |       0 |       0 |
| expression1786  |    33 |    2279 |       5 |       0 |
| extended1855    |   166 |    2010 |       3 |       0 |
| json1869        |     2 |      44 |       0 |       0 |
| matrix          |    29 |     820 |       4 |       0 |
| publicUtils1855 |     2 |       4 |       0 |       0 |
| unit1784        |     8 |     204 |       1 |       0 |

`eigs1855` excludes the upstream test "eigs diagonalizes matrix with bigNumber" (15 passing in the manifest, 16 when the file runs alone). The runner printed: the upstream approximate comparator recurses into private BigNumber representation fields. The case passes against compat. The public-precision equivalent is `compat/tests/parity/g10-eigs.test.ts`.

## Pending tests (21 rows, 20 distinct titles)

Each title below was pending in the mocha JSON of that file. Each body in the MathJS 15.3.0 sources is `it.skip`. `resolve.test.js` reports the skipped derivative test because it imports `simplify.test.js`, where that test is defined, so the same skip is listed twice. The two `factory.test.js` skips are in the full tree and not in the pinned grep (manifest pending is 18).

| File                                                      | Test                                                                                              | Category              |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | --------------------- |
| `test/unit-tests/core/import.test.js`                     | import should import a factory with name                                                          | pending-upstream-skip |
| `test/unit-tests/core/import.test.js`                     | import should import a factory with path                                                          | pending-upstream-skip |
| `test/unit-tests/core/import.test.js`                     | import should import a factory without name                                                       | pending-upstream-skip |
| `test/unit-tests/core/import.test.js`                     | import should pass the namespace to a factory function                                            | pending-upstream-skip |
| `test/unit-tests/core/import.test.js`                     | import should import an Array                                                                     | pending-upstream-skip |
| `test/unit-tests/function/algebra/resolve.test.js`        | simplify expression parser should compute and simplify derivatives (3)                            | pending-upstream-skip |
| `test/unit-tests/function/algebra/simplify.test.js`       | simplify expression parser should compute and simplify derivatives (3)                            | pending-upstream-skip |
| `test/unit-tests/function/arithmetic/mod.test.js`         | mod should calculate the modulus of bignumbers for fractions                                      | pending-upstream-skip |
| `test/unit-tests/function/arithmetic/multiply.test.js`    | multiply Scalar should multiply a bignumber and a unit correctly                                  | pending-upstream-skip |
| `test/unit-tests/function/arithmetic/multiply.test.js`    | multiply Scalar should multiply a bignumber and a unit without value correctly                    | pending-upstream-skip |
| `test/unit-tests/function/arithmetic/unaryMinus.test.js`  | unaryMinus should return bignumber unary minus of a boolean                                       | pending-upstream-skip |
| `test/unit-tests/function/statistics/prod.test.js`        | prod should return the product of strings (with BigNumber config)                                 | pending-upstream-skip |
| `test/unit-tests/function/statistics/prod.test.js`        | prod should return the product of strings (with bigint config)                                    | pending-upstream-skip |
| `test/unit-tests/function/statistics/quantileSeq.test.js` | quantileSeq should return the quantileSeq of an array of bignumbers with number probability       | pending-upstream-skip |
| `test/unit-tests/function/statistics/sum.test.js`         | sum should return the max of strings by their numerical value (with BigNumber config)             | pending-upstream-skip |
| `test/unit-tests/function/statistics/sum.test.js`         | sum should return the max of strings by their numerical value (with bigint config)                | pending-upstream-skip |
| `test/unit-tests/type/matrix/SparseMatrix.test.js`        | SparseMatrix constructor should throw an error when input array does not have two dimensions      | pending-upstream-skip |
| `test/unit-tests/type/matrix/SparseMatrix.test.js`        | SparseMatrix constructor should throw an error when the dimensions of the input array are invalid | pending-upstream-skip |
| `test/unit-tests/type/unit/Unit.test.js`                  | Unit multiply, divide, and pow should cancel units in numerator and denominator                   | pending-upstream-skip |
| `test/unit-tests/utils/factory.test.js`                   | factory should order functions by their dependencies (1)                                          | pending-upstream-skip |
| `test/unit-tests/utils/factory.test.js`                   | factory should not go crazy with circular dependencies                                            | pending-upstream-skip |

## Internal assertions inside files that otherwise ran (3)

These are not numeric failures. The loader throws because the name is not on the mathjs public API.

| File                                    | Test                                                      | Error                                                                                                              |
| --------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `test/unit-tests/utils/factory.test.js` | factory should test whether something is a factory        | [mathjs internal, not applicable to compat] isFactory of /src/utils/factory.js is not on the mathjs public API     |
| `test/unit-tests/utils/factory.test.js` | factory should order functions by their dependencies (2)  | [mathjs internal, not applicable to compat] sortFactories of /src/utils/factory.js is not on the mathjs public API |
| `test/unit-tests/utils/map.test.js`     | maps should provide an assign function like Object.assign | [mathjs internal, not applicable to compat] assign of /src/utils/map.js is not on the mathjs public API            |

## Inapplicable files, exercised

A second mocha process was started for every file the suite marked `not-applicable` or `crashed-at-import`. All 20 exited 1 before any test body. Eighteen stopped on `[mathjs unit oracle] ... imports the mathjs-internal module ...`. Three stopped on a missing named export from the redirected module (`arraySize` from `utils/array.js`, `digits` from `utils/number.js`, `canDefineProperty` from `utils/object.js`). Category for all twenty: internals-only/inapplicable.

| File                                                                   | Observed error                                                       |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `test/unit-tests/expression/keywords.test.js`                          | refused `/src/expression/keywords.js` (reserved-keyword set)         |
| `test/unit-tests/expression/operators.test.js`                         | refused `/src/expression/operators.js` (operator precedence table)   |
| `test/unit-tests/expression/transform/utils/lastDimToZeroBase.test.js` | refused `/src/expression/transform/utils/lastDimToZeroBase.js`       |
| `test/unit-tests/function/algebra/sparse/csLu.test.js`                 | refused `/src/function/algebra/sparse/csPermute.js` (CSparse kernel) |
| `test/unit-tests/plain/number/arithmetic.test.js`                      | refused `/src/plain/number/arithmetic.js`                            |
| `test/unit-tests/type/matrix/utils/broadcast.test.js`                  | refused `/src/type/matrix/utils/broadcast.js`                        |
| `test/unit-tests/type/matrix/utils/deepForEach.test.js`                | refused `/src/utils/collection.js` (`deepForEach`)                   |
| `test/unit-tests/type/matrix/utils/deepMap.test.js`                    | refused `/src/utils/collection.js` (`deepMap`)                       |
| `test/unit-tests/type/matrix/utils/reduce.test.js`                     | refused `/src/utils/collection.js` (`reduce`)                        |
| `test/unit-tests/utils/array.test.js`                                  | SyntaxError: no export named `arraySize`                             |
| `test/unit-tests/utils/bignumber/constants.test.js`                    | refused `/src/utils/bignumber/constants.js`                          |
| `test/unit-tests/utils/bignumber/formatter.test.js`                    | refused `/src/utils/bignumber/formatter.js`                          |
| `test/unit-tests/utils/bignumber/nearlyEqual.test.js`                  | refused `/src/utils/bignumber/nearlyEqual.js`                        |
| `test/unit-tests/utils/customs.test.js`                                | refused `/src/utils/customs.js`                                      |
| `test/unit-tests/utils/function.test.js`                               | refused `/src/utils/function.js`                                     |
| `test/unit-tests/utils/latex.test.js`                                  | refused `/src/utils/latex.js`                                        |
| `test/unit-tests/utils/number.test.js`                                 | SyntaxError: no export named `digits`                                |
| `test/unit-tests/utils/object.test.js`                                 | SyntaxError: no export named `canDefineProperty`                     |
| `test/unit-tests/utils/optimizeCallback.test.js`                       | refused `/src/utils/optimizeCallback.js`                             |
| `test/unit-tests/utils/string.test.js`                                 | refused `/src/utils/string.js`                                       |

## Compat parity suites

`bun test` on the three files: 224 pass, 0 fail, exit 0.

- Named-instance pool, including every pinned overload witness table: pass.
- Known-gap registry: 12 JSON files, 0 labels. `full-surface.test.ts` passed, including the empty-gap assertions.
- JSON type key: `loading compat leaves the native key active` passed.
- Typed signature keys: 240 typed mathjs functions, 2,048 signature keys, 0 key-set differences on the named export, `compat.default`, and `create(all)`.
- Positive pinned witnesses: 1,833 of 2,048. The 215 keys with no witness are listed in the JSON under `unwitnessedSignatures`.

## Types

- `tsc --noEmit` and `tsc -p tsconfig.test.json` in `compat`: exit 0.
- Packed strict NodeNext consumer (`consumer-typecheck.mjs --module-resolution=NodeNext --skip-build`): the planner recorded 24 packages, 34 entry points, 3,973 callable-export assertions, and 0 unexpected errors on `main` `5d7a1613`. That command was not re-run on this branch (docs-only; the 24-package pack was not rebuilt). It is a historical measurement, not a live gate of this SHA. Re-run it after `bun run build` before treating 3,973 as current.
- Separate import-type scan of the 94 capitalized exports in `mathjs/types/index.d.ts` against local `compat/dist` (`strict`, `skipLibCheck: false`, NodeNext): 45 errors. 23 names (`absentTs2614` in the JSON) fail with TS2614 "has no exported member". The diagnostic text "Did you mean to use import default" is misleading: those names are absent, not a value/type merge. 22 further names (`AccessorNodeCtor` and the other `*Ctor` / helper aliases, field `absent`) are TS2724 absences. The packed consumer fixture does not import these names.

## Categories

| Category                                                         | Count |
| ---------------------------------------------------------------- | ----: |
| Runtime behavior failures                                        |     0 |
| Numeric precision failures                                       |     0 |
| BigNumber/Decimal fallback failures in this oracle               |     0 |
| Upstream `it.skip` (pending)                                     |    21 |
| Internals-only assertions inside ran files                       |     3 |
| Internals-only files (import refused or missing internal export) |    20 |
| Declaration names that fail `import type`                        |    45 |
| Signature keys without a positive witness                        |   215 |

A separate probe for closed #2620, on this build: `exp`, `sqrt`, `sin`, `log`, and `abs` of a named `bignumber` passed into `create(all, { precision: 20 })` kept the input constructor and matched the mathjs digit strings.

## Per-file full-tree table

| File                                                                   | Status            | Passing | Pending | Failing | Internal |
| ---------------------------------------------------------------------- | ----------------- | ------: | ------: | ------: | -------: |
| `test/unit-tests/approx.test.js`                                       | ran               |       7 |       0 |       0 |        0 |
| `test/unit-tests/constants.test.js`                                    | ran               |      29 |       0 |       0 |        0 |
| `test/unit-tests/core/config.test.js`                                  | ran               |       3 |       0 |       0 |        0 |
| `test/unit-tests/core/import.test.js`                                  | ran               |      30 |       5 |       0 |        0 |
| `test/unit-tests/core/index.test.js`                                   | ran               |       0 |       0 |       0 |        0 |
| `test/unit-tests/core/typed.test.js`                                   | ran               |      47 |       0 |       0 |        0 |
| `test/unit-tests/error/ArgumentsError.test.js`                         | ran               |       3 |       0 |       0 |        0 |
| `test/unit-tests/error/DimensionError.test.js`                         | ran               |       5 |       0 |       0 |        0 |
| `test/unit-tests/error/IndexError.test.js`                             | ran               |       6 |       0 |       0 |        0 |
| `test/unit-tests/expression/Help.test.js`                              | ran               |      12 |       0 |       0 |        0 |
| `test/unit-tests/expression/Parser.test.js`                            | ran               |      15 |       0 |       0 |        0 |
| `test/unit-tests/expression/function/compile.test.js`                  | ran               |       5 |       0 |       0 |        0 |
| `test/unit-tests/expression/function/evaluate.test.js`                 | ran               |      25 |       0 |       0 |        0 |
| `test/unit-tests/expression/function/help.test.js`                     | ran               |    1243 |       0 |       0 |        0 |
| `test/unit-tests/expression/function/parse.test.js`                    | ran               |       5 |       0 |       0 |        0 |
| `test/unit-tests/expression/function/parser.test.js`                   | ran               |       2 |       0 |       0 |        0 |
| `test/unit-tests/expression/keywords.test.js`                          | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/expression/node/AccessorNode.test.js`                 | ran               |      44 |       0 |       0 |        0 |
| `test/unit-tests/expression/node/ArrayNode.test.js`                    | ran               |      25 |       0 |       0 |        0 |
| `test/unit-tests/expression/node/AssignmentNode.test.js`               | ran               |      35 |       0 |       0 |        0 |
| `test/unit-tests/expression/node/BlockNode.test.js`                    | ran               |      21 |       0 |       0 |        0 |
| `test/unit-tests/expression/node/ConditionalNode.test.js`              | ran               |      31 |       0 |       0 |        0 |
| `test/unit-tests/expression/node/ConstantNode.test.js`                 | ran               |      23 |       0 |       0 |        0 |
| `test/unit-tests/expression/node/FunctionAssignmentNode.test.js`       | ran               |      34 |       0 |       0 |        0 |
| `test/unit-tests/expression/node/FunctionNode.test.js`                 | ran               |      44 |       0 |       0 |        0 |
| `test/unit-tests/expression/node/IndexNode.test.js`                    | ran               |      23 |       0 |       0 |        0 |
| `test/unit-tests/expression/node/Node.test.js`                         | ran               |      20 |       0 |       0 |        0 |
| `test/unit-tests/expression/node/ObjectNode.test.js`                   | ran               |      21 |       0 |       0 |        0 |
| `test/unit-tests/expression/node/OperatorNode.test.js`                 | ran               |      52 |       0 |       0 |        0 |
| `test/unit-tests/expression/node/ParenthesisNode.test.js`              | ran               |      19 |       0 |       0 |        0 |
| `test/unit-tests/expression/node/RangeNode.test.js`                    | ran               |      28 |       0 |       0 |        0 |
| `test/unit-tests/expression/node/RelationalNode.test.js`               | ran               |      22 |       0 |       0 |        0 |
| `test/unit-tests/expression/node/SymbolNode.test.js`                   | ran               |      19 |       0 |       0 |        0 |
| `test/unit-tests/expression/operators.test.js`                         | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/expression/parse.test.js`                             | ran               |     324 |       0 |       0 |        0 |
| `test/unit-tests/expression/security.test.js`                          | ran               |      55 |       0 |       0 |        0 |
| `test/unit-tests/expression/transform/cumsum.transform.test.js`        | ran               |       3 |       0 |       0 |        0 |
| `test/unit-tests/expression/transform/diff.transform.test.js`          | ran               |       5 |       0 |       0 |        0 |
| `test/unit-tests/expression/transform/mapSlices.transform.test.js`     | ran               |       5 |       0 |       0 |        0 |
| `test/unit-tests/expression/transform/std.transform.test.js`           | ran               |       9 |       0 |       0 |        0 |
| `test/unit-tests/expression/transform/utils/lastDimToZeroBase.test.js` | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/expression/transform/variance.transform.test.js`      | ran               |       9 |       0 |       0 |        0 |
| `test/unit-tests/expression/transforms.test.js`                        | ran               |      24 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/decomposition/lup.test.js`           | ran               |      13 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/decomposition/qr.test.js`            | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/decomposition/schur.test.js`         | ran               |       2 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/decomposition/slu.test.js`           | ran               |       4 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/derivative.test.js`                  | ran               |      23 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/leafCount.test.js`                   | ran               |       3 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/lyap.test.js`                        | ran               |       2 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/polynomialRoot.test.js`              | ran               |       6 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/rationalize.test.js`                 | ran               |      14 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/resolve.test.js`                     | ran               |      69 |       1 |       0 |        0 |
| `test/unit-tests/function/algebra/simplify.test.js`                    | ran               |      63 |       1 |       0 |        0 |
| `test/unit-tests/function/algebra/simplifyConstant.test.js`            | ran               |       5 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/simplifyCore.test.js`                | ran               |      12 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/solver/lsolve.test.js`               | ran               |       7 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/solver/lsolveAll.test.js`            | ran               |       9 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/solver/lusolve.test.js`              | ran               |      21 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/solver/usolve.test.js`               | ran               |       7 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/solver/usolveAll.test.js`            | ran               |       9 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/sparse/csLu.test.js`                 | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/sylvester.test.js`                   | ran               |       3 |       0 |       0 |        0 |
| `test/unit-tests/function/algebra/symbolicEqual.test.js`               | ran               |       4 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/abs.test.js`                      | ran               |      16 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/add.test.js`                      | ran               |      25 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/addScalar.test.js`                | ran               |      30 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/cbrt.test.js`                     | ran               |      15 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/ceil.test.js`                     | ran               |      32 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/createHypot.test.js`              | ran               |       8 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/cube.test.js`                     | ran               |      12 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/divide.test.js`                   | ran               |      29 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/dotDivide.test.js`                | ran               |      29 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/dotMultiply.test.js`              | ran               |      25 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/dotPow.test.js`                   | ran               |      25 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/exp.test.js`                      | ran               |      10 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/expm1.test.js`                    | ran               |       9 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/fix.test.js`                      | ran               |      26 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/floor.test.js`                    | ran               |      32 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/gcd.test.js`                      | ran               |      34 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/invmod.test.js`                   | ran               |      16 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/lcm.test.js`                      | ran               |      27 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/log.test.js`                      | ran               |      20 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/log10.test.js`                    | ran               |      16 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/log1p.test.js`                    | ran               |      14 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/log2.test.js`                     | ran               |      15 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/mod.test.js`                      | ran               |      35 |       1 |       0 |        0 |
| `test/unit-tests/function/arithmetic/multiply.test.js`                 | ran               |      70 |       2 |       0 |        0 |
| `test/unit-tests/function/arithmetic/norm.test.js`                     | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/nthRoot.test.js`                  | ran               |      36 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/nthRoots.test.js`                 | ran               |       6 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/pow.test.js`                      | ran               |      33 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/round.test.js`                    | ran               |      27 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/sign.test.js`                     | ran               |      18 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/sqrt.test.js`                     | ran               |      16 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/square.test.js`                   | ran               |      12 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/subtract.test.js`                 | ran               |      34 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/subtractScalar.test.js`           | ran               |      25 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/unaryMinus.test.js`               | ran               |      11 |       1 |       0 |        0 |
| `test/unit-tests/function/arithmetic/unaryPlus.test.js`                | ran               |      16 |       0 |       0 |        0 |
| `test/unit-tests/function/arithmetic/xgcd.test.js`                     | ran               |      18 |       0 |       0 |        0 |
| `test/unit-tests/function/bitwise/bitAnd.test.js`                      | ran               |      22 |       0 |       0 |        0 |
| `test/unit-tests/function/bitwise/bitNot.test.js`                      | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/bitwise/bitOr.test.js`                       | ran               |      22 |       0 |       0 |        0 |
| `test/unit-tests/function/bitwise/bitXor.test.js`                      | ran               |      26 |       0 |       0 |        0 |
| `test/unit-tests/function/bitwise/leftShift.test.js`                   | ran               |      27 |       0 |       0 |        0 |
| `test/unit-tests/function/bitwise/rightArithShift.test.js`             | ran               |      26 |       0 |       0 |        0 |
| `test/unit-tests/function/bitwise/rightLogShift.test.js`               | ran               |      23 |       0 |       0 |        0 |
| `test/unit-tests/function/combinatorics/bellNumbers.test.js`           | ran               |       7 |       0 |       0 |        0 |
| `test/unit-tests/function/combinatorics/catalan.test.js`               | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/combinatorics/composition.test.js`           | ran               |       4 |       0 |       0 |        0 |
| `test/unit-tests/function/combinatorics/stirlingS2.test.js`            | ran               |       6 |       0 |       0 |        0 |
| `test/unit-tests/function/complex/arg.test.js`                         | ran               |      10 |       0 |       0 |        0 |
| `test/unit-tests/function/complex/conj.test.js`                        | ran               |       9 |       0 |       0 |        0 |
| `test/unit-tests/function/complex/im.test.js`                          | ran               |       9 |       0 |       0 |        0 |
| `test/unit-tests/function/complex/re.test.js`                          | ran               |       8 |       0 |       0 |        0 |
| `test/unit-tests/function/fraction/den.test.js`                        | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/fraction/num.test.js`                        | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/geometry/distance.test.js`                   | ran               |      14 |       0 |       0 |        0 |
| `test/unit-tests/function/geometry/intersect.test.js`                  | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/logical/and.test.js`                         | ran               |      26 |       0 |       0 |        0 |
| `test/unit-tests/function/logical/not.test.js`                         | ran               |      12 |       0 |       0 |        0 |
| `test/unit-tests/function/logical/nullish.test.js`                     | ran               |      25 |       0 |       0 |        0 |
| `test/unit-tests/function/logical/or.test.js`                          | ran               |      28 |       0 |       0 |        0 |
| `test/unit-tests/function/logical/xor.test.js`                         | ran               |      27 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/column.test.js`                       | ran               |      14 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/concat.test.js`                       | ran               |       8 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/count.test.js`                        | ran               |       6 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/cross.test.js`                        | ran               |       9 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/ctranspose.test.js`                   | ran               |      13 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/det.test.js`                          | ran               |      13 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/diag.test.js`                         | ran               |      17 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/diff.test.js`                         | ran               |      15 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/dot.test.js`                          | ran               |      24 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/eigs.test.js`                         | ran               |      16 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/expm.test.js`                         | ran               |       4 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/fft.test.js`                          | ran               |       4 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/filter.test.js`                       | ran               |      14 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/flatten.test.js`                      | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/forEach.test.js`                      | ran               |      12 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/identity.test.js`                     | ran               |       8 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/ifft.test.js`                         | ran               |       2 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/inv.test.js`                          | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/kron.test.js`                         | ran               |      14 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/map.test.js`                          | ran               |      34 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/mapSlices.test.js`                    | ran               |       8 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/matrixFrom.test.js`                   | ran               |       3 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/ones.test.js`                         | ran               |       9 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/partitionSelect.test.js`              | ran               |      12 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/pinv.test.js`                         | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/range.test.js`                        | ran               |      34 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/reshape.test.js`                      | ran               |      17 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/resize.test.js`                       | ran               |      15 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/rotate.test.js`                       | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/rotationMatrix.test.js`               | ran               |      17 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/row.test.js`                          | ran               |      14 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/size.test.js`                         | ran               |      10 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/sort.test.js`                         | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/sqrtm.test.js`                        | ran               |       8 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/squeeze.test.js`                      | ran               |       4 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/subset.test.js`                       | ran               |      37 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/trace.test.js`                        | ran               |      18 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/transpose.test.js`                    | ran               |      10 |       0 |       0 |        0 |
| `test/unit-tests/function/matrix/zeros.test.js`                        | ran               |       9 |       0 |       0 |        0 |
| `test/unit-tests/function/numeric/solveODE.test.js`                    | ran               |      24 |       0 |       0 |        0 |
| `test/unit-tests/function/probability/bernoulli.test.js`               | ran               |       4 |       0 |       0 |        0 |
| `test/unit-tests/function/probability/combinations.test.js`            | ran               |       5 |       0 |       0 |        0 |
| `test/unit-tests/function/probability/combinationsWithRep.test.js`     | ran               |       6 |       0 |       0 |        0 |
| `test/unit-tests/function/probability/factorial.test.js`               | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/probability/gamma.test.js`                   | ran               |      14 |       0 |       0 |        0 |
| `test/unit-tests/function/probability/kldivergence.test.js`            | ran               |       6 |       0 |       0 |        0 |
| `test/unit-tests/function/probability/lgamma.test.js`                  | ran               |       9 |       0 |       0 |        0 |
| `test/unit-tests/function/probability/multinomial.test.js`             | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/probability/permutations.test.js`            | ran               |       9 |       0 |       0 |        0 |
| `test/unit-tests/function/probability/pickRandom.test.js`              | ran               |      19 |       0 |       0 |        0 |
| `test/unit-tests/function/probability/random.test.js`                  | ran               |      10 |       0 |       0 |        0 |
| `test/unit-tests/function/probability/randomInt.test.js`               | ran               |       8 |       0 |       0 |        0 |
| `test/unit-tests/function/probability/seededrandom.test.js`            | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/relational/compare.test.js`                  | ran               |      37 |       0 |       0 |        0 |
| `test/unit-tests/function/relational/compareNatural.test.js`           | ran               |      18 |       0 |       0 |        0 |
| `test/unit-tests/function/relational/compareText.test.js`              | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/relational/deepEqual.test.js`                | ran               |       7 |       0 |       0 |        0 |
| `test/unit-tests/function/relational/equal.test.js`                    | ran               |      37 |       0 |       0 |        0 |
| `test/unit-tests/function/relational/equalText.test.js`                | ran               |      10 |       0 |       0 |        0 |
| `test/unit-tests/function/relational/larger.test.js`                   | ran               |      39 |       0 |       0 |        0 |
| `test/unit-tests/function/relational/largerEq.test.js`                 | ran               |      37 |       0 |       0 |        0 |
| `test/unit-tests/function/relational/smaller.test.js`                  | ran               |      39 |       0 |       0 |        0 |
| `test/unit-tests/function/relational/smallerEq.test.js`                | ran               |      37 |       0 |       0 |        0 |
| `test/unit-tests/function/relational/unequal.test.js`                  | ran               |      38 |       0 |       0 |        0 |
| `test/unit-tests/function/set/setCartesian.test.js`                    | ran               |       5 |       0 |       0 |        0 |
| `test/unit-tests/function/set/setDifference.test.js`                   | ran               |       5 |       0 |       0 |        0 |
| `test/unit-tests/function/set/setDistinct.test.js`                     | ran               |       4 |       0 |       0 |        0 |
| `test/unit-tests/function/set/setIntersect.test.js`                    | ran               |       4 |       0 |       0 |        0 |
| `test/unit-tests/function/set/setIsSubset.test.js`                     | ran               |       4 |       0 |       0 |        0 |
| `test/unit-tests/function/set/setMultiplicity.test.js`                 | ran               |       5 |       0 |       0 |        0 |
| `test/unit-tests/function/set/setPowerset.test.js`                     | ran               |       4 |       0 |       0 |        0 |
| `test/unit-tests/function/set/setSize.test.js`                         | ran               |       5 |       0 |       0 |        0 |
| `test/unit-tests/function/set/setSymDifference.test.js`                | ran               |       4 |       0 |       0 |        0 |
| `test/unit-tests/function/set/setUnion.test.js`                        | ran               |       4 |       0 |       0 |        0 |
| `test/unit-tests/function/signal/freqz.test.js`                        | ran               |       8 |       0 |       0 |        0 |
| `test/unit-tests/function/signal/zpk2tf.test.js`                       | ran               |       6 |       0 |       0 |        0 |
| `test/unit-tests/function/special/erf.test.js`                         | ran               |      12 |       0 |       0 |        0 |
| `test/unit-tests/function/special/zeta.test.js`                        | ran               |       6 |       0 |       0 |        0 |
| `test/unit-tests/function/statistics/corr.test.js`                     | ran               |       9 |       0 |       0 |        0 |
| `test/unit-tests/function/statistics/cumsum.test.js`                   | ran               |      16 |       0 |       0 |        0 |
| `test/unit-tests/function/statistics/mad.test.js`                      | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/statistics/max.test.js`                      | ran               |      17 |       0 |       0 |        0 |
| `test/unit-tests/function/statistics/mean.test.js`                     | ran               |      20 |       0 |       0 |        0 |
| `test/unit-tests/function/statistics/median.test.js`                   | ran               |      21 |       0 |       0 |        0 |
| `test/unit-tests/function/statistics/min.test.js`                      | ran               |      18 |       0 |       0 |        0 |
| `test/unit-tests/function/statistics/mode.test.js`                     | ran               |      10 |       0 |       0 |        0 |
| `test/unit-tests/function/statistics/prod.test.js`                     | ran               |      15 |       2 |       0 |        0 |
| `test/unit-tests/function/statistics/quantileSeq.test.js`              | ran               |      23 |       1 |       0 |        0 |
| `test/unit-tests/function/statistics/std.test.js`                      | ran               |      22 |       0 |       0 |        0 |
| `test/unit-tests/function/statistics/sum.test.js`                      | ran               |      17 |       2 |       0 |        0 |
| `test/unit-tests/function/statistics/variance.test.js`                 | ran               |      24 |       0 |       0 |        0 |
| `test/unit-tests/function/string/format.test.js`                       | ran               |      56 |       0 |       0 |        0 |
| `test/unit-tests/function/string/print.test.js`                        | ran               |      21 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/acos.test.js`                   | ran               |      13 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/acosh.test.js`                  | ran               |      13 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/acot.test.js`                   | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/acoth.test.js`                  | ran               |      12 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/acsc.test.js`                   | ran               |      12 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/acsch.test.js`                  | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/asec.test.js`                   | ran               |      12 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/asech.test.js`                  | ran               |      12 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/asin.test.js`                   | ran               |      12 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/asinh.test.js`                  | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/atan.test.js`                   | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/atan2.test.js`                  | ran               |      28 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/atanh.test.js`                  | ran               |      12 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/cos.test.js`                    | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/cosh.test.js`                   | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/cot.test.js`                    | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/coth.test.js`                   | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/csc.test.js`                    | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/csch.test.js`                   | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/sec.test.js`                    | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/sech.test.js`                   | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/sin.test.js`                    | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/sinh.test.js`                   | ran               |      14 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/tan.test.js`                    | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/trigonometry/tanh.test.js`                   | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/unit/to.test.js`                             | ran               |      14 |       0 |       0 |        0 |
| `test/unit-tests/function/unit/toBest.test.js`                         | ran               |      17 |       0 |       0 |        0 |
| `test/unit-tests/function/utils/clone.test.js`                         | ran               |      14 |       0 |       0 |        0 |
| `test/unit-tests/function/utils/hasNumericValue.test.js`               | ran               |       4 |       0 |       0 |        0 |
| `test/unit-tests/function/utils/isBounded.test.js`                     | ran               |       2 |       0 |       0 |        0 |
| `test/unit-tests/function/utils/isFinite.test.js`                      | ran               |       2 |       0 |       0 |        0 |
| `test/unit-tests/function/utils/isInteger.test.js`                     | ran               |       9 |       0 |       0 |        0 |
| `test/unit-tests/function/utils/isNaN.test.js`                         | ran               |      12 |       0 |       0 |        0 |
| `test/unit-tests/function/utils/isNegative.test.js`                    | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/utils/isNumeric.test.js`                     | ran               |       4 |       0 |       0 |        0 |
| `test/unit-tests/function/utils/isPositive.test.js`                    | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/function/utils/isPrime.test.js`                       | ran               |       6 |       0 |       0 |        0 |
| `test/unit-tests/function/utils/isZero.test.js`                        | ran               |      12 |       0 |       0 |        0 |
| `test/unit-tests/function/utils/typeof.test.js`                        | ran               |      26 |       0 |       0 |        0 |
| `test/unit-tests/json/replacer.test.js`                                | ran               |      22 |       0 |       0 |        0 |
| `test/unit-tests/json/reviver.test.js`                                 | ran               |      22 |       0 |       0 |        0 |
| `test/unit-tests/plain/number/arithmetic.test.js`                      | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/type/bigint.test.js`                                  | ran               |      15 |       0 |       0 |        0 |
| `test/unit-tests/type/bignumber/BigNumber.test.js`                     | ran               |       5 |       0 |       0 |        0 |
| `test/unit-tests/type/bignumber/function/bignumber.test.js`            | ran               |      10 |       0 |       0 |        0 |
| `test/unit-tests/type/boolean.test.js`                                 | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/type/chain/Chain.test.js`                             | ran               |      15 |       0 |       0 |        0 |
| `test/unit-tests/type/chain/function/chain.test.js`                    | ran               |       2 |       0 |       0 |        0 |
| `test/unit-tests/type/complex/Complex.test.js`                         | ran               |      23 |       0 |       0 |        0 |
| `test/unit-tests/type/complex/function/complex.test.js`                | ran               |      17 |       0 |       0 |        0 |
| `test/unit-tests/type/fraction/Fraction.test.js`                       | ran               |       5 |       0 |       0 |        0 |
| `test/unit-tests/type/fraction/function/fraction.test.js`              | ran               |      13 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/DenseMatrix.test.js`                      | ran               |     103 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/FibonacciHeap.test.js`                    | ran               |      14 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/ImmutableDenseMatrix.test.js`             | ran               |      50 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/Index.test.js`                            | ran               |      27 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/Matrix.test.js`                           | ran               |      16 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/Range.test.js`                            | ran               |      26 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/Spa.test.js`                              | ran               |      15 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/SparseMatrix.test.js`                     | ran               |     143 |       2 |       0 |        0 |
| `test/unit-tests/type/matrix/collection.test.js`                       | ran               |       1 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/function/index.test.js`                   | ran               |       4 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/function/matrix.test.js`                  | ran               |      16 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/function/sparse.test.js`                  | ran               |       8 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/utils/broadcast.test.js`                  | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/utils/deepForEach.test.js`                | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/utils/deepMap.test.js`                    | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/utils/getMatrixDataType.test.js`          | ran               |      28 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/utils/isCollection.test.js`               | ran               |      13 |       0 |       0 |        0 |
| `test/unit-tests/type/matrix/utils/reduce.test.js`                     | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/type/number.test.js`                                  | ran               |      17 |       0 |       0 |        0 |
| `test/unit-tests/type/numeric.test.js`                                 | ran               |      16 |       0 |       0 |        0 |
| `test/unit-tests/type/resultset/ResultSet.test.js`                     | ran               |       9 |       0 |       0 |        0 |
| `test/unit-tests/type/string.test.js`                                  | ran               |      11 |       0 |       0 |        0 |
| `test/unit-tests/type/unit/Unit.test.js`                               | ran               |     132 |       1 |       0 |        0 |
| `test/unit-tests/type/unit/function/createUnit.test.js`                | ran               |       8 |       0 |       0 |        0 |
| `test/unit-tests/type/unit/function/splitUnit.test.js`                 | ran               |       1 |       0 |       0 |        0 |
| `test/unit-tests/type/unit/function/unit.test.js`                      | ran               |      17 |       0 |       0 |        0 |
| `test/unit-tests/type/unit/physicalConstants.test.js`                  | ran               |       2 |       0 |       0 |        0 |
| `test/unit-tests/utils/array.test.js`                                  | crashed-at-import |       0 |       0 |       0 |        0 |
| `test/unit-tests/utils/bignumber/constants.test.js`                    | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/utils/bignumber/formatter.test.js`                    | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/utils/bignumber/nearlyEqual.test.js`                  | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/utils/customs.test.js`                                | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/utils/factory.test.js`                                | ran               |       3 |       2 |       0 |        2 |
| `test/unit-tests/utils/function.test.js`                               | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/utils/is.test.js`                                     | ran               |       5 |       0 |       0 |        0 |
| `test/unit-tests/utils/latex.test.js`                                  | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/utils/map.test.js`                                    | ran               |      17 |       0 |       0 |        1 |
| `test/unit-tests/utils/number.test.js`                                 | crashed-at-import |       0 |       0 |       0 |        0 |
| `test/unit-tests/utils/object.test.js`                                 | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/utils/optimizeCallback.test.js`                       | not-applicable    |       0 |       0 |       0 |        0 |
| `test/unit-tests/utils/string.test.js`                                 | not-applicable    |       0 |       0 |       0 |        0 |
