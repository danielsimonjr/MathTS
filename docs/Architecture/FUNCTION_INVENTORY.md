<!-- repo-map:no-verification -->
<!-- GENERATED FILE -- do not edit by hand.
     Regenerate with `bun run docs:deps:full`. -->

# Function Inventory

Every name a user can reach, with the declaration the TypeScript checker resolves it to.
Surfaces: `functionsExport` (`@danielsimonjr/mathts-functions`), `expressionScope` (`sandboxedNamespace()`), `compatAll` (`create(all)`) and `packageRoot` (every public entry point docs/api/README.md lists).

Classification: **function** = a callable whose surface name is its own declaration name; **alias** = a re-export of a differently named declaration (e.g. `amax` → `max`); **helper** = a class, a constant, or a name the checker cannot tie to a declaration.

## Summary

| Surface | Names |
| --- | ---: |
| functionsExport | 7006 |
| expressionScope | 1441 |
| compatAll | 402 |
| packageRoot | 8411 |
| **records** | **9166** |

## Counts by classification

| Classification | Records |
| --- | ---: |
| function | 7676 |
| alias | 461 |
| helper | 1029 |

## Counts by kind

| Kind | Records |
| --- | ---: |
| function | 7924 |
| class | 337 |
| constant | 782 |
| type-guard | 123 |

## Counts by package and category

| Package | Category | function | alias | helper | Total |
| --- | --- | ---: | ---: | ---: | ---: |
| (unresolved) | (unresolved) | 13 | 0 | 14 | 27 |
| algebra | (root) | 35 | 0 | 1 | 36 |
| arithmetic | arith-dispatch | 55 | 3 | 1 | 59 |
| arithmetic | arith-factories | 29 | 0 | 0 | 29 |
| arithmetic | factory-scope | 0 | 3 | 0 | 3 |
| arithmetic | ufuncs | 73 | 0 | 8 | 81 |
| assembly | (root) | 6 | 0 | 0 | 6 |
| assembly | array-kernels | 57 | 0 | 0 | 57 |
| assembly | matrix-kernels | 5 | 0 | 0 | 5 |
| assembly | ops | 255 | 0 | 10 | 265 |
| assembly | types | 2 | 0 | 0 | 2 |
| autograd | (root) | 7 | 0 | 1 | 8 |
| autograd | tape | 0 | 0 | 2 | 2 |
| cas | domain | 420 | 8 | 17 | 445 |
| compat | (root) | 2 | 5 | 0 | 7 |
| compat | complex | 0 | 1 | 0 | 1 |
| compat | dispatch | 0 | 4 | 0 | 4 |
| compat | errors | 0 | 8 | 0 | 8 |
| compat | expression | 0 | 8 | 0 | 8 |
| compat | factories | 27 | 213 | 402 | 642 |
| compat | fraction | 1 | 2 | 0 | 3 |
| compat | geometry | 0 | 2 | 0 | 2 |
| compat | help | 1 | 0 | 0 | 1 |
| compat | instance | 1 | 20 | 5 | 26 |
| compat | linear-algebra | 23 | 0 | 0 | 23 |
| compat | matrix | 0 | 4 | 0 | 4 |
| compat | parity | 0 | 10 | 0 | 10 |
| compat | serialization | 1 | 0 | 0 | 1 |
| compat | units | 0 | 52 | 0 | 52 |
| core | (root) | 4 | 0 | 3 | 7 |
| core | collections | 1 | 0 | 2 | 3 |
| core | config | 2 | 0 | 0 | 2 |
| core | decimal | 1 | 0 | 0 | 1 |
| core | error | 4 | 0 | 8 | 12 |
| core | factory-substrate | 8 | 2 | 0 | 10 |
| core | function-registry | 1 | 0 | 4 | 5 |
| core | numeric | 32 | 4 | 22 | 58 |
| core | scalar-arithmetic | 11 | 0 | 0 | 11 |
| core | special-functions | 1 | 0 | 0 | 1 |
| core | type-guards | 32 | 1 | 0 | 33 |
| core | types | 97 | 1 | 105 | 203 |
| expression | compiler | 1 | 0 | 0 | 1 |
| expression | embeddedDocs | 0 | 1 | 1 | 2 |
| expression | evaluator | 7 | 0 | 2 | 9 |
| expression | node | 12 | 0 | 17 | 29 |
| expression | parsing | 0 | 0 | 2 | 2 |
| expression | sandbox | 0 | 0 | 1 | 1 |
| expression | scalar-tree | 25 | 0 | 10 | 35 |
| expression | worksheet | 1 | 0 | 4 | 5 |
| functions | combinatorics | 128 | 0 | 0 | 128 |
| functions | composite | 17 | 1 | 0 | 18 |
| functions | control | 181 | 1 | 11 | 193 |
| functions | factories | 120 | 6 | 56 | 182 |
| functions | finance | 28 | 0 | 0 | 28 |
| functions | gpu-kernels | 3 | 0 | 0 | 3 |
| functions | graph | 291 | 0 | 2 | 293 |
| functions | matrix-functions | 6 | 0 | 0 | 6 |
| functions | ml | 5 | 0 | 0 | 5 |
| functions | numbertheory | 144 | 0 | 2 | 146 |
| functions | numeric | 401 | 9 | 80 | 490 |
| functions | pde | 114 | 1 | 13 | 128 |
| functions | relational | 2 | 0 | 0 | 2 |
| functions | scalar | 81 | 1 | 30 | 112 |
| functions | shared | 2 | 0 | 0 | 2 |
| functions | special | 375 | 2 | 3 | 380 |
| functions | support | 24 | 2 | 4 | 30 |
| functions | typed | 727 | 70 | 38 | 835 |
| functions | wasm | 2 | 0 | 1 | 3 |
| fusion | (root) | 19 | 0 | 0 | 19 |
| geometry | (root) | 25 | 0 | 0 | 25 |
| geometry | hulls-tessellation | 9 | 0 | 0 | 9 |
| geometry | intersections | 8 | 0 | 0 | 8 |
| geometry | polygons-predicates | 19 | 0 | 1 | 20 |
| geometry | polyshape | 38 | 0 | 1 | 39 |
| geometry | regions | 225 | 0 | 0 | 225 |
| geometry | shapes | 38 | 0 | 0 | 38 |
| geometry | spatial | 8 | 0 | 5 | 13 |
| geometry | transforms | 36 | 0 | 4 | 40 |
| geometry | triangulation | 20 | 0 | 3 | 23 |
| gpu | (root) | 21 | 0 | 4 | 25 |
| gpu | dispatch | 3 | 0 | 2 | 5 |
| image | img-core | 8 | 0 | 0 | 8 |
| image | img-deconv | 5 | 0 | 0 | 5 |
| image | img-enhance | 29 | 0 | 0 | 29 |
| image | img-features | 9 | 0 | 0 | 9 |
| image | img-geom | 16 | 0 | 0 | 16 |
| image | img-kernels | 9 | 0 | 0 | 9 |
| image | img-label | 9 | 0 | 0 | 9 |
| image | img-mathcad | 35 | 0 | 0 | 35 |
| image | img-mathimage | 25 | 0 | 1 | 26 |
| image | img-morph | 45 | 0 | 0 | 45 |
| image | img-ndimage | 31 | 0 | 0 | 31 |
| image | img-objects | 63 | 0 | 0 | 63 |
| image | img-rank | 16 | 1 | 0 | 17 |
| image | img-regions | 29 | 0 | 0 | 29 |
| image | img-spatial | 15 | 0 | 0 | 15 |
| image | img-transform | 19 | 0 | 0 | 19 |
| image | img-wolfram | 7 | 0 | 0 | 7 |
| knots | (root) | 38 | 0 | 1 | 39 |
| lie | (root) | 13 | 0 | 0 | 13 |
| matrix | (root) | 71 | 0 | 1 | 72 |
| matrix | backends | 14 | 0 | 18 | 32 |
| matrix | bridge | 8 | 3 | 0 | 11 |
| matrix | operations | 326 | 2 | 6 | 334 |
| matrix | types | 14 | 0 | 11 | 25 |
| parallel | (root) | 1 | 0 | 5 | 6 |
| parallel | operations | 47 | 0 | 0 | 47 |
| parallel | strategies | 10 | 1 | 3 | 14 |
| parallel | workerpool | 26 | 0 | 5 | 31 |
| plot | (root) | 0 | 0 | 1 | 1 |
| plot | charts | 20 | 0 | 0 | 20 |
| plot | render | 1 | 0 | 0 | 1 |
| plot | three | 3 | 0 | 0 | 3 |
| signal | (root) | 2 | 0 | 0 | 2 |
| signal | image | 3 | 0 | 0 | 3 |
| signal | numeric | 20 | 0 | 4 | 24 |
| signal | signal | 590 | 0 | 4 | 594 |
| signal | special | 15 | 0 | 0 | 15 |
| signal | typed | 40 | 2 | 1 | 43 |
| statistics | (root) | 28 | 0 | 1 | 29 |
| statistics | api-bindings | 25 | 7 | 1 | 33 |
| statistics | copulas | 7 | 0 | 0 | 7 |
| statistics | correlation-measures | 48 | 0 | 0 | 48 |
| statistics | counting | 11 | 0 | 0 | 11 |
| statistics | descriptive-measures | 154 | 0 | 0 | 154 |
| statistics | distribution-api | 45 | 0 | 4 | 49 |
| statistics | distribution-functions | 120 | 0 | 7 | 127 |
| statistics | experimental-design | 44 | 0 | 0 | 44 |
| statistics | families | 241 | 0 | 1 | 242 |
| statistics | learned-distributions | 1 | 0 | 0 | 1 |
| statistics | likelihood-estimation | 5 | 0 | 0 | 5 |
| statistics | matlab-fitting | 25 | 0 | 0 | 25 |
| statistics | matlab-inference | 8 | 0 | 0 | 8 |
| statistics | matlab-procedures | 15 | 0 | 1 | 16 |
| statistics | matlab-simulation | 6 | 0 | 0 | 6 |
| statistics | matlab-two-sample | 3 | 0 | 0 | 3 |
| statistics | named-distributions | 56 | 0 | 0 | 56 |
| statistics | parallel-summaries | 27 | 0 | 1 | 28 |
| statistics | probability-laws | 18 | 0 | 0 | 18 |
| statistics | process-distributions | 3 | 0 | 0 | 3 |
| statistics | quality-control | 7 | 0 | 0 | 7 |
| statistics | random-generators | 13 | 0 | 10 | 23 |
| statistics | random-objects | 11 | 0 | 0 | 11 |
| statistics | random-variables | 4 | 0 | 1 | 5 |
| statistics | smoothed-densities | 2 | 0 | 0 | 2 |
| statistics | spatial-clustering | 61 | 0 | 4 | 65 |
| statistics | spatial-statistics | 6 | 0 | 1 | 7 |
| statistics | statistical-inference | 68 | 0 | 0 | 68 |
| statistics | statistical-models | 170 | 0 | 1 | 171 |
| statistics | stochastic-processes | 103 | 0 | 0 | 103 |
| statistics | survival-analysis | 10 | 0 | 3 | 13 |
| statistics | tests-of-significance | 30 | 0 | 0 | 30 |
| tensor | (root) | 46 | 0 | 2 | 48 |
| tensor | operations | 65 | 0 | 5 | 70 |
| topology | (root) | 35 | 0 | 0 | 35 |
| trigonometry | trig-dispatch | 46 | 0 | 1 | 47 |
| trigonometry | trig-factories | 19 | 0 | 0 | 19 |
| typed-function | (root) | 40 | 0 | 4 | 44 |
| workbook | (root) | 1 | 0 | 1 | 2 |
| workbook | cli | 1 | 0 | 0 | 1 |
| workbook | document | 24 | 0 | 4 | 28 |
| workbook | execution | 14 | 0 | 13 | 27 |
| workbook | render | 5 | 0 | 0 | 5 |

## Alias table

| Name | Alias of | Package | Category | Surfaces |
| --- | --- | --- | --- | --- |
| `ArgumentsError` | `CompatArgumentsError` | compat | errors | compatAll |
| `ArgumentsError` | `compatArgumentsError` | compat | factories | packageRoot |
| `BigNumber` | `CompatBigNumber` | compat | instance | compatAll |
| `BigNumber` | `compatBigNumber` | compat | factories | packageRoot |
| `Chain` | `defaultChainConstructor` | compat | factories | compatAll, packageRoot |
| `Complex` | `CompatComplex` | compat | instance | compatAll |
| `Complex` | `compatComplex` | compat | factories | packageRoot |
| `ConicOptimization` | `conicOptimization` | functions | numeric | functionsExport, packageRoot |
| `ConvexOptimization` | `convexOptimization` | functions | numeric | functionsExport, packageRoot |
| `DenseMatrix` | `BridgeDenseMatrix` | matrix | bridge | expressionScope |
| `DenseMatrix` | `CompatDenseMatrix` | compat | (root) | compatAll, packageRoot |
| `DimensionError` | `CompatDimensionError` | compat | errors | compatAll |
| `DimensionError` | `compatDimensionError` | compat | factories | packageRoot |
| `FibonacciHeap` | `_FibonacciHeap` | functions | factories | functionsExport, expressionScope, packageRoot |
| `FibonacciHeap` | `compatFibonacciHeap` | compat | factories | compatAll, packageRoot |
| `Fraction` | `compatFractionClass` | compat | fraction | compatAll, packageRoot |
| `GeometricOptimization` | `geometricOptimization` | functions | numeric | functionsExport, packageRoot |
| `Help` | `namedHelpClass` | compat | factories | packageRoot |
| `HurwitzLerchPhi` | `lerchPhi` | functions | special | functionsExport, packageRoot |
| `ImmutableDenseMatrix` | `_ImmutableDenseMatrix` | functions | factories | functionsExport, expressionScope, packageRoot |
| `ImmutableDenseMatrix` | `compatImmutableDenseMatrix` | compat | factories | compatAll, packageRoot |
| `Index` | `compatIndex` | compat | factories | packageRoot |
| `IndexError` | `CompatIndexError` | compat | errors | compatAll |
| `IndexError` | `compatIndexError` | compat | factories | packageRoot |
| `IsNaN` | `isNaN` | functions | factories | functionsExport, packageRoot |
| `LinearFractionalOptimization` | `linearFractionalOptimization` | functions | numeric | functionsExport, packageRoot |
| `ParametricConvexOptimization` | `parametricConvexOptimization` | functions | numeric | functionsExport, packageRoot |
| `Range` | `compatRange` | compat | factories | packageRoot |
| `ResultSet` | `CompatResultSet` | compat | instance | compatAll |
| `ResultSet` | `compatResultSet` | compat | factories | packageRoot |
| `RobustConvexOptimization` | `robustConvexOptimization` | functions | numeric | functionsExport, packageRoot |
| `SecondOrderConeOptimization` | `secondOrderConeOptimization` | functions | numeric | functionsExport, packageRoot |
| `SemidefiniteOptimization` | `semidefiniteOptimization` | functions | numeric | functionsExport, packageRoot |
| `Spa` | `CompatSpa` | compat | instance | compatAll |
| `Spa` | `_Spa` | functions | factories | functionsExport, expressionScope, packageRoot |
| `Spa` | `compatSpa` | compat | factories | packageRoot |
| `SparseMatrix` | `BridgeSparseMatrix` | matrix | bridge | expressionScope |
| `SparseMatrix` | `CompatSparseMatrix` | compat | (root) | compatAll, packageRoot |
| `Unit` | `compatUnit` | compat | factories | compatAll, packageRoot |
| `ZerosPolesGain` | `ZerosPolesGainModel` | functions | control | functionsExport, packageRoot |
| `_Infinity` | `Infinity_` | compat | factories | packageRoot |
| `_NaN` | `NaN_` | compat | factories | packageRoot |
| `_false` | `compatFalse` | compat | factories | packageRoot |
| `_null` | `compatNull` | compat | factories | packageRoot |
| `_true` | `compatTrue` | compat | factories | packageRoot |
| `abs` | `forwardedAbs` | compat | factories | compatAll, packageRoot |
| `acos` | `namedAcos` | compat | factories | compatAll, packageRoot |
| `acosh` | `namedAcosh` | compat | factories | compatAll, packageRoot |
| `acot` | `namedAcot` | compat | factories | compatAll, packageRoot |
| `acoth` | `namedAcoth` | compat | factories | compatAll, packageRoot |
| `acsc` | `namedAcsc` | compat | factories | compatAll, packageRoot |
| `acsch` | `namedAcsch` | compat | factories | compatAll, packageRoot |
| `add` | `forwardedAdd` | compat | factories | compatAll, packageRoot |
| `addCell` | `addGeometryCell` | functions | pde | functionsExport, packageRoot |
| `addScalar` | `forwardedAddScalar` | compat | factories | compatAll, packageRoot |
| `addVertex` | `unifiedAddVertex` | functions | composite | functionsExport, packageRoot |
| `amax` | `max` | arithmetic | arith-dispatch | functionsExport, expressionScope, packageRoot |
| `amin` | `min` | arithmetic | arith-dispatch | functionsExport, expressionScope, packageRoot |
| `and` | `namedAnd` | compat | factories | compatAll, packageRoot |
| `append` | `unifiedAppend` | functions | typed | functionsExport, packageRoot |
| `apply` | `mapSlices` | functions | factories | functionsExport, expressionScope, packageRoot |
| `apply` | `namedApply` | compat | factories | compatAll, packageRoot |
| `arg` | `compatArgDefault` | compat | instance | compatAll, packageRoot |
| `argpartition` | `argpartitionArray` | functions | typed | functionsExport, packageRoot |
| `argsort` | `argsortArray` | functions | typed | functionsExport, packageRoot |
| `arrayCat` | `cat` | functions | typed | functionsExport, packageRoot |
| `arrayHorzcat` | `horzcat` | functions | typed | functionsExport, packageRoot |
| `asec` | `namedAsec` | compat | factories | compatAll, packageRoot |
| `asech` | `namedAsech` | compat | factories | compatAll, packageRoot |
| `asin` | `namedAsin` | compat | factories | compatAll, packageRoot |
| `asinh` | `namedAsinh` | compat | factories | compatAll, packageRoot |
| `atan` | `namedAtan` | compat | factories | compatAll, packageRoot |
| `atan2` | `namedAtan2` | compat | factories | compatAll, packageRoot |
| `atanh` | `namedAtanh` | compat | factories | compatAll, packageRoot |
| `atomicMass` | `compatAtomicMass` | compat | units | compatAll, packageRoot |
| `avogadro` | `compatAvogadro` | compat | units | compatAll, packageRoot |
| `bellNumbers` | `namedBellNumbers` | compat | factories | compatAll, packageRoot |
| `bernoulli` | `namedBernoulli` | compat | factories | compatAll, packageRoot |
| `bigint` | `namedBigint` | compat | factories | compatAll, packageRoot |
| `bignumber` | `bignumberFn` | arithmetic | factory-scope | expressionScope |
| `bin` | `namedBin` | compat | instance | compatAll, packageRoot |
| `bitAnd` | `forwardedBitAnd` | compat | factories | compatAll, packageRoot |
| `bitNot` | `forwardedBitNot` | compat | factories | compatAll, packageRoot |
| `bitOr` | `forwardedBitOr` | compat | factories | compatAll, packageRoot |
| `bitXor` | `forwardedBitXor` | compat | factories | compatAll, packageRoot |
| `bohrMagneton` | `compatBohrMagneton` | compat | units | compatAll, packageRoot |
| `bohrRadius` | `compatBohrRadius` | compat | units | compatAll, packageRoot |
| `boltzmann` | `compatBoltzmann` | compat | units | compatAll, packageRoot |
| `boolean` | `namedBoolean` | compat | factories | compatAll, packageRoot |
| `cat` | `unifiedCat` | cas | domain | functionsExport, packageRoot |
| `catalan` | `namedCatalan` | compat | factories | compatAll, packageRoot |
| `cbrt` | `forwardedCbrt` | compat | factories | compatAll, packageRoot |
| `ceil` | `forwardedCeil` | compat | factories | compatAll, packageRoot |
| `chain` | `defaultChain` | compat | factories | compatAll, packageRoot |
| `chain` | `publicChain` | functions | support | functionsExport, packageRoot |
| `chiSquareTest` | `expressionChiSquareTest` | functions | typed | expressionScope |
| `chirpZTransform` | `chirpZExpression` | functions | typed | expressionScope |
| `chol` | `unifiedChol` | cas | domain | functionsExport, packageRoot |
| `classicalElectronRadius` | `compatClassicalElectronRadius` | compat | units | compatAll, packageRoot |
| `clone` | `namedClone` | compat | factories | compatAll, packageRoot |
| `column` | `columnBoundary` | compat | errors | compatAll, packageRoot |
| `combinations` | `namedCombinations` | compat | instance | compatAll, packageRoot |
| `combinationsWithRep` | `namedCombinationsWithRep` | compat | instance | compatAll, packageRoot |
| `compare` | `forwardedCompare` | compat | factories | compatAll, packageRoot |
| `compareNatural` | `namedCompareNatural` | compat | factories | compatAll, packageRoot |
| `compareText` | `namedCompareText` | compat | instance | compatAll, packageRoot |
| `compile` | `compileExpr` | functions | support | functionsExport, packageRoot |
| `compileExpr` | `namedCompileExpr` | compat | factories | packageRoot |
| `complex` | `complexFn` | arithmetic | factory-scope | expressionScope |
| `composition` | `namedComposition` | compat | factories | compatAll, packageRoot |
| `concat` | `namedConcat` | compat | factories | compatAll, packageRoot |
| `conductanceQuantum` | `compatConductanceQuantum` | compat | units | compatAll, packageRoot |
| `config` | `configView` | core | factory-substrate | expressionScope |
| `config` | `defaultConfigReader` | compat | factories | compatAll, packageRoot |
| `copy` | `copyArray` | functions | typed | functionsExport, packageRoot |
| `corr` | `forwardedCorr` | compat | factories | compatAll, packageRoot |
| `corrcoef` | `correlationMatrixExpression` | functions | typed | expressionScope |
| `cos` | `namedCos` | compat | factories | compatAll, packageRoot |
| `cosh` | `namedCosh` | compat | factories | compatAll, packageRoot |
| `cot` | `namedCot` | compat | factories | compatAll, packageRoot |
| `coth` | `namedCoth` | compat | factories | compatAll, packageRoot |
| `coulomb` | `compatCoulomb` | compat | units | compatAll, packageRoot |
| `coulombConstant` | `compatCoulombConstant` | compat | units | compatAll, packageRoot |
| `count` | `namedCount` | compat | factories | compatAll, packageRoot |
| `cov` | `covarianceExpression` | functions | typed | expressionScope |
| `createUnit` | `namedCreateUnit` | compat | factories | compatAll |
| `csc` | `namedCsc` | compat | factories | compatAll, packageRoot |
| `csch` | `namedCsch` | compat | factories | compatAll, packageRoot |
| `cube` | `forwardedCube` | compat | factories | compatAll, packageRoot |
| `cummax` | `cumulativeMax` | statistics | api-bindings | functionsExport, expressionScope, packageRoot |
| `cummin` | `cumulativeMin` | statistics | api-bindings | functionsExport, expressionScope, packageRoot |
| `cumprod` | `cumulativeProduct` | statistics | api-bindings | functionsExport, expressionScope, packageRoot |
| `cumsum` | `namedCumsum` | compat | factories | compatAll, packageRoot |
| `cumtrapz` | `cumulativeIntegral` | statistics | api-bindings | functionsExport, expressionScope, packageRoot |
| `deepEqual` | `forwardedDeepEqual` | compat | factories | compatAll, packageRoot |
| `degree` | `degreeExpression` | functions | typed | expressionScope |
| `deleteElements` | `unifiedDeleteElements` | functions | typed | functionsExport, packageRoot |
| `den` | `forwardedDen` | compat | factories | compatAll, packageRoot |
| `derivative` | `namedDerivative` | compat | expression | compatAll, packageRoot |
| `descartesSignChanges` | `descartesSignChangesExpression` | functions | typed | expressionScope |
| `describe` | `describeExpression` | functions | typed | expressionScope |
| `deuteronMass` | `compatDeuteronMass` | compat | units | compatAll, packageRoot |
| `diag` | `namedDiag` | compat | factories | compatAll, packageRoot |
| `diff` | `namedDiff` | compat | factories | compatAll, packageRoot |
| `dirichletSample` | `dirichletSampleExpression` | functions | typed | expressionScope |
| `discriminant` | `discriminantExpression` | functions | typed | expressionScope |
| `distance` | `namedDistance` | compat | geometry | compatAll, packageRoot |
| `divide` | `forwardedDivide` | compat | factories | compatAll, packageRoot |
| `divideScalar` | `forwardedDivideScalar` | compat | factories | compatAll, packageRoot |
| `docs` | `embeddedDocs` | expression | embeddedDocs | packageRoot |
| `dotDivide` | `forwardedDotDivide` | compat | factories | compatAll, packageRoot |
| `dotMultiply` | `forwardedDotMultiply` | compat | factories | compatAll, packageRoot |
| `dotPow` | `forwardedDotPow` | compat | factories | compatAll, packageRoot |
| `e` | `E` | core | numeric | packageRoot |
| `ecdf` | `ecdfExpression` | functions | typed | expressionScope |
| `efimovFactor` | `compatEfimovFactor` | compat | units | compatAll, packageRoot |
| `eig` | `unifiedEig` | cas | domain | functionsExport, packageRoot |
| `electricConstant` | `compatElectricConstant` | compat | units | compatAll, packageRoot |
| `electronMass` | `compatElectronMass` | compat | units | compatAll, packageRoot |
| `elementaryCharge` | `compatElementaryCharge` | compat | units | compatAll, packageRoot |
| `elementwise` | `listElementwise` | functions | typed | functionsExport, packageRoot |
| `energyDistance` | `energyDistanceExpression` | functions | typed | expressionScope |
| `equal` | `forwardedEqual` | compat | factories | compatAll, packageRoot |
| `equalScalar` | `forwardedEqualScalar` | compat | factories | compatAll, packageRoot |
| `equalText` | `namedEqualText` | compat | instance | compatAll, packageRoot |
| `erf` | `namedErf` | compat | factories | compatAll, packageRoot |
| `exp` | `forwardedExp` | compat | factories | compatAll, packageRoot |
| `expm` | `matrixExpm` | functions | typed | functionsExport, expressionScope, packageRoot |
| `expm1` | `forwardedExpm1` | compat | factories | compatAll, packageRoot |
| `eye` | `eyeMatrix` | functions | typed | functionsExport, packageRoot |
| `fTest` | `fTestExpression` | functions | typed | expressionScope |
| `factorial` | `factorialBoundary` | compat | errors | compatAll, packageRoot |
| `factory` | `compatFactory` | compat | factories | packageRoot |
| `faraday` | `compatFaraday` | compat | units | compatAll, packageRoot |
| `fermiCoupling` | `compatFermiCoupling` | compat | units | compatAll, packageRoot |
| `fft` | `forwardedFft` | compat | factories | compatAll, packageRoot |
| `fft` | `parallelFFT` | signal | typed | packageRoot |
| `filter` | `namedFilter` | compat | factories | compatAll, packageRoot |
| `find` | `unifiedFind` | functions | numeric | functionsExport, packageRoot |
| `fineStructure` | `compatFineStructure` | compat | units | compatAll, packageRoot |
| `firstRadiation` | `compatFirstRadiation` | compat | units | compatAll, packageRoot |
| `fix` | `forwardedFix` | compat | factories | compatAll, packageRoot |
| `flatten` | `compatFlatten` | compat | matrix | compatAll, packageRoot |
| `floor` | `forwardedFloor` | compat | factories | compatAll, packageRoot |
| `fold` | `unifiedFold` | cas | domain | functionsExport, packageRoot |
| `forEach` | `namedForEach` | compat | factories | compatAll, packageRoot |
| `format` | `namedFormat` | compat | factories | compatAll, packageRoot |
| `fraction` | `fractionFn` | arithmetic | factory-scope | expressionScope |
| `freqz` | `namedFreqz` | compat | factories | compatAll, packageRoot |
| `gamma` | `gammaBoundary` | compat | errors | compatAll, packageRoot |
| `gasConstant` | `compatGasConstant` | compat | units | compatAll, packageRoot |
| `gather` | `listGather` | functions | typed | functionsExport, packageRoot |
| `gcd` | `forwardedGcd` | compat | factories | compatAll, packageRoot |
| `getMatrixDataType` | `namedGetMatrixDataType` | compat | factories | compatAll, packageRoot |
| `glm` | `glmExpression` | functions | typed | expressionScope |
| `gmean` | `gmeanExpression` | functions | typed | expressionScope |
| `gradient` | `gradientOfSamples` | functions | typed | functionsExport, expressionScope, packageRoot |
| `gradientAt` | `gradientAtExpression` | functions | scalar | expressionScope |
| `gravitationConstant` | `compatGravitationConstant` | compat | units | compatAll, packageRoot |
| `gravity` | `compatGravity` | compat | units | compatAll, packageRoot |
| `gstd` | `gstdExpression` | functions | typed | expressionScope |
| `gzscore` | `gzscoreExpression` | functions | typed | expressionScope |
| `hartreeEnergy` | `compatHartreeEnergy` | compat | units | compatAll, packageRoot |
| `hasNumericValue` | `namedHasNumericValue` | compat | dispatch | compatAll, packageRoot |
| `hessian` | `hessianAtPoint` | functions | typed | expressionScope |
| `hex` | `namedHex` | compat | instance | compatAll, packageRoot |
| `histogram` | `histogramExpression` | functions | typed | expressionScope |
| `hmean` | `hmeanExpression` | functions | typed | expressionScope |
| `horzcat` | `unifiedHorzcat` | cas | domain | functionsExport, packageRoot |
| `hyperu` | `HypergeometricU` | functions | special | functionsExport, packageRoot |
| `hypot` | `forwardedHypot` | compat | factories | compatAll, packageRoot |
| `i` | `I` | core | types | expressionScope, packageRoot |
| `identity` | `namedIdentity` | compat | factories | compatAll, packageRoot |
| `ifft` | `forwardedIfft` | compat | factories | compatAll, packageRoot |
| `ifft` | `parallelIFFT` | signal | typed | packageRoot |
| `importFactory` | `publicImportFactory` | core | factory-substrate | functionsExport, packageRoot |
| `index` | `compatIndex` | compat | instance | compatAll, packageRoot |
| `index` | `indexFn` | functions | factories | functionsExport, expressionScope, packageRoot |
| `insert` | `unifiedInsert` | functions | typed | functionsExport, packageRoot |
| `intersect` | `namedIntersect` | compat | geometry | compatAll, packageRoot |
| `inverseConductanceQuantum` | `compatInverseConductanceQuantum` | compat | units | compatAll, packageRoot |
| `invmod` | `forwardedInvmod` | compat | factories | compatAll, packageRoot |
| `isAccessorNode` | `compatIsAccessorNode` | compat | factories | compatAll, packageRoot |
| `isArray` | `compatIsArray` | compat | factories | compatAll, packageRoot |
| `isArrayNode` | `compatIsArrayNode` | compat | factories | compatAll, packageRoot |
| `isAssignmentNode` | `compatIsAssignmentNode` | compat | factories | compatAll, packageRoot |
| `isBigInt` | `compatIsBigInt` | compat | factories | compatAll, packageRoot |
| `isBlockNode` | `compatIsBlockNode` | compat | factories | compatAll, packageRoot |
| `isBoolean` | `compatIsBoolean` | compat | factories | compatAll, packageRoot |
| `isBounded` | `namedIsBounded` | compat | dispatch | compatAll, packageRoot |
| `isChain` | `compatIsChain` | compat | factories | compatAll, packageRoot |
| `isCollection` | `compatIsCollection` | compat | factories | compatAll, packageRoot |
| `isComplex` | `isComplex_` | compat | factories | compatAll, packageRoot |
| `isConditionalNode` | `compatIsConditionalNode` | compat | factories | compatAll, packageRoot |
| `isConstantNode` | `compatIsConstantNode` | compat | factories | compatAll, packageRoot |
| `isDate` | `compatIsDate` | compat | factories | compatAll, packageRoot |
| `isDenseMatrix` | `compatIsDenseMatrix` | compat | factories | compatAll, packageRoot |
| `isFinite` | `namedIsFinite` | compat | dispatch | compatAll, packageRoot |
| `isFunction` | `compatIsFunction` | compat | factories | compatAll, packageRoot |
| `isFunctionAssignmentNode` | `compatIsFunctionAssignmentNode` | compat | factories | compatAll, packageRoot |
| `isFunctionNode` | `compatIsFunctionNode` | compat | factories | compatAll, packageRoot |
| `isHelp` | `compatIsHelp` | compat | factories | compatAll, packageRoot |
| `isIndex` | `compatIsIndex` | compat | factories | compatAll, packageRoot |
| `isIndexNode` | `compatIsIndexNode` | compat | factories | compatAll, packageRoot |
| `isMap` | `compatIsMap` | compat | factories | compatAll, packageRoot |
| `isMathjsFraction` | `isCompatFractionValue` | compat | fraction | packageRoot |
| `isMatlabMatrix` | `ismatrix` | functions | typed | functionsExport, packageRoot |
| `isNaN` | `namedIsNaN` | compat | factories | compatAll, packageRoot |
| `isNode` | `compatIsNode` | compat | factories | compatAll, packageRoot |
| `isNull` | `compatIsNull` | compat | factories | compatAll, packageRoot |
| `isNumeric` | `namedIsNumeric` | compat | dispatch | compatAll, packageRoot |
| `isObject` | `compatIsObject` | compat | factories | compatAll, packageRoot |
| `isObjectNode` | `compatIsObjectNode` | compat | factories | compatAll, packageRoot |
| `isObjectWrappingMap` | `compatIsObjectWrappingMap` | compat | factories | packageRoot |
| `isOperatorNode` | `compatIsOperatorNode` | compat | factories | compatAll, packageRoot |
| `isParenthesisNode` | `compatIsParenthesisNode` | compat | factories | compatAll, packageRoot |
| `isPartitionedMap` | `compatIsPartitionedMap` | compat | factories | compatAll, packageRoot |
| `isRange` | `compatIsRange` | compat | factories | compatAll, packageRoot |
| `isRangeNode` | `compatIsRangeNode` | compat | factories | compatAll, packageRoot |
| `isRegExp` | `compatIsRegExp` | compat | factories | compatAll, packageRoot |
| `isRelationalNode` | `compatIsRelationalNode` | compat | factories | compatAll, packageRoot |
| `isResultSet` | `compatIsResultSet` | compat | factories | compatAll, packageRoot |
| `isSparseMatrix` | `compatIsSparseMatrix` | compat | factories | compatAll, packageRoot |
| `isString` | `compatIsString` | compat | factories | compatAll, packageRoot |
| `isSymbolNode` | `compatIsSymbolNode` | compat | factories | compatAll, packageRoot |
| `isUndefined` | `compatIsUndefined` | compat | factories | compatAll, packageRoot |
| `isUnit` | `compatIsUnit` | compat | factories | compatAll, packageRoot |
| `isUnitValue` | `isUnit` | core | type-guards | packageRoot |
| `isolateRealRoots` | `isolateRealRootsExpression` | functions | typed | expressionScope |
| `jarqueBera` | `jarqueBeraExpression` | functions | typed | expressionScope |
| `kldivergence` | `namedKldivergence` | compat | factories | compatAll, packageRoot |
| `klitzing` | `compatKlitzing` | compat | units | compatAll, packageRoot |
| `kruskalWallis` | `kruskalWallisExpression` | functions | typed | expressionScope |
| `kurtosis` | `kurtosisExpression` | functions | typed | expressionScope |
| `larger` | `forwardedLarger` | compat | factories | compatAll, packageRoot |
| `largerEq` | `forwardedLargerEq` | compat | factories | compatAll, packageRoot |
| `last` | `listLast` | functions | typed | functionsExport, packageRoot |
| `lcm` | `forwardedLcm` | compat | factories | compatAll, packageRoot |
| `leafCount` | `namedLeafCount` | compat | expression | compatAll, packageRoot |
| `leftShift` | `forwardedLeftShift` | compat | factories | compatAll, packageRoot |
| `length` | `listLength` | functions | typed | functionsExport, packageRoot |
| `lgamma` | `namedLgamma` | compat | instance | compatAll, packageRoot |
| `listFold` | `fold` | functions | typed | functionsExport, packageRoot |
| `log` | `forwardedLog` | compat | factories | compatAll, packageRoot |
| `log` | `publicLog` | arithmetic | arith-dispatch | functionsExport, expressionScope, packageRoot |
| `log10` | `forwardedLog10` | compat | factories | compatAll, packageRoot |
| `log1p` | `forwardedLog1p` | compat | factories | compatAll, packageRoot |
| `log2` | `forwardedLog2` | compat | factories | compatAll, packageRoot |
| `log_softmax` | `logNormalizedExponential` | statistics | api-bindings | functionsExport, expressionScope, packageRoot |
| `logsumexp` | `logSumExp` | statistics | api-bindings | functionsExport, expressionScope, packageRoot |
| `loschmidt` | `compatLoschmidt` | compat | units | compatAll, packageRoot |
| `lyap` | `namedLyap` | compat | factories | compatAll, packageRoot |
| `mad` | `forwardedMad` | compat | factories | compatAll, packageRoot |
| `magneticConstant` | `compatMagneticConstant` | compat | units | compatAll, packageRoot |
| `magneticFluxQuantum` | `compatMagneticFluxQuantum` | compat | units | compatAll, packageRoot |
| `map` | `namedMap` | compat | factories | compatAll, packageRoot |
| `mapSlices` | `namedMapSlices` | compat | factories | compatAll, packageRoot |
| `matlabLength` | `arrayLength` | functions | typed | functionsExport, packageRoot |
| `matrix` | `factoryMatrix` | matrix | bridge | expressionScope |
| `matrix` | `namedMatrix` | compat | (root) | compatAll, packageRoot |
| `matrixFromColumns` | `namedCompatMatrixFromColumns` | compat | matrix | compatAll, packageRoot |
| `matrixFromFunction` | `namedMatrixFromFunction` | compat | factories | compatAll, packageRoot |
| `matrixFromRows` | `namedCompatMatrixFromRows` | compat | matrix | compatAll, packageRoot |
| `matrixPinv` | `pinv` | matrix | operations | packageRoot |
| `max` | `namedMax` | compat | factories | compatAll, packageRoot |
| `mean` | `namedMean` | compat | factories | compatAll, packageRoot |
| `median` | `namedMedian` | compat | factories | compatAll, packageRoot |
| `min` | `namedMin` | compat | factories | compatAll, packageRoot |
| `mldivide` | `unifiedMldivide` | cas | domain | functionsExport, packageRoot |
| `mod` | `forwardedMod` | compat | factories | compatAll, packageRoot |
| `mode` | `namedMode` | compat | factories | compatAll, packageRoot |
| `molarMass` | `compatMolarMass` | compat | units | compatAll, packageRoot |
| `molarMassC12` | `compatMolarMassC12` | compat | units | compatAll, packageRoot |
| `molarPlanckConstant` | `compatMolarPlanckConstant` | compat | units | compatAll, packageRoot |
| `molarVolume` | `compatMolarVolume` | compat | units | compatAll, packageRoot |
| `moment` | `momentExpression` | functions | typed | expressionScope |
| `mpower` | `unifiedMpower` | cas | domain | functionsExport, packageRoot |
| `mrdivide` | `unifiedMrdivide` | cas | domain | functionsExport, packageRoot |
| `multinomial` | `namedMultinomial` | compat | factories | compatAll, packageRoot |
| `multiply` | `forwardedMultiply` | compat | factories | compatAll, packageRoot |
| `multiplyScalar` | `forwardedMultiplyScalar` | compat | factories | compatAll, packageRoot |
| `mvnSample` | `normalSampleExpression` | functions | typed | expressionScope |
| `neutronMass` | `compatNeutronMass` | compat | units | compatAll, packageRoot |
| `norm` | `forwardedNorm` | compat | factories | compatAll, packageRoot |
| `not` | `namedNot` | compat | factories | compatAll, packageRoot |
| `nthRoot` | `forwardedNthRoot` | compat | factories | compatAll, packageRoot |
| `nthRoots` | `namedCompatNthRoots` | compat | complex | compatAll, packageRoot |
| `nuclearMagneton` | `compatNuclearMagneton` | compat | units | compatAll, packageRoot |
| `nullish` | `namedNullish` | compat | factories | compatAll, packageRoot |
| `num` | `forwardedNum` | compat | factories | compatAll, packageRoot |
| `number` | `namedNumber` | compat | factories | compatAll, packageRoot |
| `numeric` | `namedNumeric` | compat | factories | compatAll, packageRoot |
| `numericJacobian` | `jacobianAtPoint` | functions | typed | functionsExport, expressionScope, packageRoot |
| `oct` | `namedOct` | compat | instance | compatAll, packageRoot |
| `ones` | `namedOnes` | compat | factories | compatAll, packageRoot |
| `or` | `namedOr` | compat | factories | compatAll, packageRoot |
| `padeApproximant` | `padeApproximantExpression` | functions | typed | expressionScope |
| `parse` | `defaultParse` | compat | factories | compatAll, packageRoot |
| `partialCorrelation` | `partialCorrelationExpression` | functions | typed | expressionScope |
| `partialFractions` | `exactPartialFractions` | functions | typed | functionsExport, packageRoot |
| `partition` | `unifiedPartition` | functions | typed | functionsExport, packageRoot |
| `partitionSelect` | `compatPartitionSelect` | compat | matrix | compatAll, packageRoot |
| `permutations` | `namedPermutations` | compat | instance | compatAll, packageRoot |
| `permute` | `unifiedPermute` | functions | typed | functionsExport, packageRoot |
| `phi` | `PHI` | core | numeric | expressionScope, packageRoot |
| `pi` | `PI` | core | numeric | packageRoot |
| `pickRandom` | `defaultPickRandom` | compat | factories | compatAll, packageRoot |
| `pinv` | `namedPinv` | compat | factories | compatAll, packageRoot |
| `planckCharge` | `compatPlanckCharge` | compat | units | compatAll, packageRoot |
| `planckConstant` | `compatPlanckConstant` | compat | units | compatAll, packageRoot |
| `planckLength` | `compatPlanckLength` | compat | units | compatAll, packageRoot |
| `planckMass` | `compatPlanckMass` | compat | units | compatAll, packageRoot |
| `planckTemperature` | `compatPlanckTemperature` | compat | units | compatAll, packageRoot |
| `planckTime` | `compatPlanckTime` | compat | units | compatAll, packageRoot |
| `pmean` | `pmeanExpression` | functions | typed | expressionScope |
| `polynomialRoot` | `namedPolynomialRoot` | compat | factories | compatAll, packageRoot |
| `polyval` | `polyvalExpression` | functions | typed | expressionScope |
| `pow` | `forwardedPow` | compat | factories | compatAll, packageRoot |
| `print` | `namedPrint` | compat | instance | compatAll, packageRoot |
| `prod` | `namedProd` | compat | factories | compatAll, packageRoot |
| `protonMass` | `compatProtonMass` | compat | units | compatAll, packageRoot |
| `ptp` | `ptpExpression` | functions | typed | expressionScope |
| `quantileSeq` | `namedQuantileSeq` | compat | factories | compatAll, packageRoot |
| `quantumOfCirculation` | `compatQuantumOfCirculation` | compat | units | compatAll, packageRoot |
| `random` | `defaultRandom` | compat | factories | compatAll, packageRoot |
| `randomInt` | `defaultRandomInt` | compat | factories | compatAll, packageRoot |
| `range` | `namedRange` | compat | factories | compatAll, packageRoot |
| `rationalize` | `namedRationalize` | compat | expression | compatAll, packageRoot |
| `realRoots` | `realRootsExpression` | functions | typed | expressionScope |
| `reducedPlanckConstant` | `compatReducedPlanckConstant` | compat | units | compatAll, packageRoot |
| `reshape` | `namedReshape` | compat | factories | compatAll, packageRoot |
| `residue` | `residueExpression` | functions | typed | expressionScope |
| `resize` | `forwardedResize` | compat | factories | compatAll, packageRoot |
| `resolve` | `namedResolve` | compat | expression | compatAll, packageRoot |
| `resultant` | `resultantExpression` | functions | typed | expressionScope |
| `rightArithShift` | `forwardedRightArithShift` | compat | factories | compatAll, packageRoot |
| `rightLogShift` | `forwardedRightLogShift` | compat | factories | compatAll, packageRoot |
| `round` | `forwardedRound` | compat | factories | compatAll, packageRoot |
| `row` | `rowBoundary` | compat | errors | compatAll, packageRoot |
| `rydberg` | `compatRydberg` | compat | units | compatAll, packageRoot |
| `sackurTetrode` | `compatSackurTetrode` | compat | units | compatAll, packageRoot |
| `searchsorted` | `searchsortedArray` | functions | typed | functionsExport, packageRoot |
| `sec` | `namedSec` | compat | factories | compatAll, packageRoot |
| `sech` | `namedSech` | compat | factories | compatAll, packageRoot |
| `secondRadiation` | `compatSecondRadiation` | compat | units | compatAll, packageRoot |
| `sem` | `semExpression` | functions | typed | expressionScope |
| `setCartesian` | `namedSetCartesian` | compat | parity | compatAll, packageRoot |
| `setDifference` | `namedSetDifference` | compat | parity | compatAll, packageRoot |
| `setDistinct` | `namedSetDistinct` | compat | parity | compatAll, packageRoot |
| `setIntersect` | `namedSetIntersect` | compat | parity | compatAll, packageRoot |
| `setIsSubset` | `namedSetIsSubset` | compat | parity | compatAll, packageRoot |
| `setMultiplicity` | `namedSetMultiplicity` | compat | parity | compatAll, packageRoot |
| `setPowerset` | `namedSetPowerset` | compat | parity | compatAll, packageRoot |
| `setSize` | `namedSetSize` | compat | parity | compatAll, packageRoot |
| `setSymDifference` | `namedSetSymDifference` | compat | parity | compatAll, packageRoot |
| `setUnion` | `namedSetUnion` | compat | parity | compatAll, packageRoot |
| `shouldChunkParallelize` | `shouldParallelize` | parallel | strategies | packageRoot |
| `siegelSlopes` | `siegelSlopesExpression` | functions | typed | expressionScope |
| `sign` | `forwardedSign` | compat | factories | compatAll, packageRoot |
| `simplify` | `namedSimplify` | compat | expression | compatAll, packageRoot |
| `simplifyConstant` | `namedSimplifyConstant` | compat | expression | compatAll, packageRoot |
| `simplifyCore` | `namedSimplifyCore` | compat | expression | compatAll, packageRoot |
| `simpsons` | `simpson` | functions | typed | functionsExport, expressionScope, packageRoot |
| `sin` | `namedSin` | compat | factories | compatAll, packageRoot |
| `sinh` | `namedSinh` | compat | factories | compatAll, packageRoot |
| `skewness` | `skewnessExpression` | functions | typed | expressionScope |
| `smaller` | `forwardedSmaller` | compat | factories | compatAll, packageRoot |
| `smallerEq` | `forwardedSmallerEq` | compat | factories | compatAll, packageRoot |
| `softmax` | `normalizedExponential` | statistics | api-bindings | functionsExport, expressionScope, packageRoot |
| `solveODE` | `namedSolveODE` | compat | (root) | compatAll, packageRoot |
| `sort` | `namedSort` | compat | factories | compatAll, packageRoot |
| `sparse` | `namedSparse` | compat | (root) | compatAll, packageRoot |
| `speedOfLight` | `compatSpeedOfLight` | compat | units | compatAll, packageRoot |
| `split` | `unifiedSplit` | functions | typed | functionsExport, packageRoot |
| `splitUnit` | `namedSplitUnit` | compat | factories | compatAll, packageRoot |
| `sqrt` | `forwardedSqrt` | compat | factories | compatAll, packageRoot |
| `square` | `forwardedSquare` | compat | factories | compatAll, packageRoot |
| `squeeze` | `namedSqueeze` | compat | factories | compatAll, packageRoot |
| `std` | `namedStd` | compat | factories | compatAll, packageRoot |
| `stefanBoltzmann` | `compatStefanBoltzmann` | compat | units | compatAll, packageRoot |
| `stirlingS2` | `namedStirlingS2` | compat | factories | compatAll, packageRoot |
| `strSearch` | `search` | functions | typed | functionsExport, packageRoot |
| `string` | `namedCompatString` | compat | instance | compatAll, packageRoot |
| `sturmRootCount` | `sturmRootCountExpression` | functions | typed | expressionScope |
| `sturmSequence` | `sturmSequenceExpression` | functions | typed | expressionScope |
| `subset` | `subsetBoundary` | compat | errors | compatAll, packageRoot |
| `subtract` | `forwardedSubtract` | compat | factories | compatAll, packageRoot |
| `subtractScalar` | `forwardedSubtractScalar` | compat | factories | compatAll, packageRoot |
| `sum` | `namedSum` | compat | factories | compatAll, packageRoot |
| `symbolicEqual` | `namedSymbolicEqual` | compat | expression | compatAll, packageRoot |
| `tan` | `namedTan` | compat | factories | compatAll, packageRoot |
| `tanh` | `namedTanh` | compat | factories | compatAll, packageRoot |
| `tau` | `TAU` | core | numeric | packageRoot |
| `theilSen` | `theilSenExpression` | functions | typed | expressionScope |
| `thomsonCrossSection` | `compatThomsonCrossSection` | compat | units | compatAll, packageRoot |
| `to` | `compatTo` | compat | units | compatAll, packageRoot |
| `toBest` | `namedToBest` | compat | instance | compatAll, packageRoot |
| `transposeNestedArray` | `transpose` | matrix | operations | packageRoot |
| `trimmedMean` | `trimmedMeanExpression` | functions | typed | expressionScope |
| `typeOf` | `namedTypeOf` | compat | factories | compatAll, packageRoot |
| `typed` | `defaultTyped` | compat | factories | compatAll, packageRoot |
| `unaryMinus` | `forwardedUnaryMinus` | compat | factories | compatAll, packageRoot |
| `unaryPlus` | `forwardedUnaryPlus` | compat | factories | compatAll, packageRoot |
| `unequal` | `forwardedUnequal` | compat | factories | compatAll, packageRoot |
| `unit` | `namedUnit` | compat | factories | compatAll, packageRoot |
| `vacuumImpedance` | `compatVacuumImpedance` | compat | units | compatAll, packageRoot |
| `variance` | `namedVariance` | compat | factories | compatAll, packageRoot |
| `variation` | `variationExpression` | functions | typed | expressionScope |
| `version` | `COMPAT_PARITY_VERSION` | compat | instance | compatAll |
| `version` | `compatVersionExport` | compat | factories | packageRoot |
| `wassersteinDistance` | `wassersteinDistanceExpression` | functions | typed | expressionScope |
| `weakMixingAngle` | `compatWeakMixingAngle` | compat | units | compatAll, packageRoot |
| `wienDisplacement` | `compatWienDisplacement` | compat | units | compatAll, packageRoot |
| `wiener2d` | `wiener2` | image | img-rank | functionsExport, packageRoot |
| `wilcoxon` | `wilcoxonExpression` | functions | typed | expressionScope |
| `wishartSample` | `wishartSampleExpression` | functions | typed | expressionScope |
| `xgcd` | `forwardedXgcd` | compat | factories | compatAll, packageRoot |
| `xor` | `namedXor` | compat | factories | compatAll, packageRoot |
| `zeros` | `namedZeros` | compat | factories | compatAll, packageRoot |
| `zeta` | `namedZeta` | compat | instance | compatAll, packageRoot |
| `zpk2tf` | `namedZpk2tf` | compat | factories | compatAll, packageRoot |

## Gaps

### Names in the expression scope or compat that are not functions exports

| Name | Surfaces |
| --- | --- |
| `AccessorNode` | compatAll |
| `ArrayNode` | compatAll |
| `AssignmentNode` | compatAll |
| `BigNumber` | expressionScope, compatAll |
| `BlockNode` | compatAll |
| `Complex` | expressionScope, compatAll |
| `ConditionalNode` | compatAll |
| `ConstantNode` | compatAll |
| `DenseMatrix` | expressionScope, compatAll |
| `DimensionError` | compatAll |
| `E` | compatAll |
| `Fraction` | expressionScope, compatAll |
| `FunctionAssignmentNode` | compatAll |
| `FunctionNode` | compatAll |
| `Index` | expressionScope, compatAll |
| `IndexError` | compatAll |
| `IndexNode` | compatAll |
| `Infinity` | expressionScope, compatAll |
| `LN10` | expressionScope, compatAll |
| `LN2` | expressionScope, compatAll |
| `LOG10E` | expressionScope, compatAll |
| `LOG2E` | expressionScope, compatAll |
| `Matrix` | compatAll |
| `NaN` | expressionScope, compatAll |
| `Node` | compatAll |
| `ObjectNode` | compatAll |
| `OperatorNode` | compatAll |
| `PI` | compatAll |
| `ParenthesisNode` | compatAll |
| `Range` | compatAll |
| `RangeNode` | compatAll |
| `RelationalNode` | compatAll |
| `ResultSet` | expressionScope, compatAll |
| `SQRT1_2` | expressionScope, compatAll |
| `SQRT2` | expressionScope, compatAll |
| `SparseMatrix` | expressionScope, compatAll |
| `SymbolNode` | compatAll |
| `Unit` | expressionScope, compatAll |
| `create` | compatAll |
| `createDenseMatrix` | expressionScope |
| `createSparseMatrix` | expressionScope |
| `e` | expressionScope, compatAll |
| `emit` | compatAll |
| `expression` | compatAll |
| `factory` | compatAll |
| `false` | expressionScope, compatAll |
| `i` | expressionScope, compatAll |
| `import` | compatAll |
| `null` | expressionScope, compatAll |
| `off` | compatAll |
| `on` | compatAll |
| `once` | compatAll |
| `phi` | expressionScope, compatAll |
| `pi` | expressionScope, compatAll |
| `tau` | expressionScope, compatAll |
| `true` | expressionScope, compatAll |
| `typed` | compatAll |
| `version` | compatAll |
| `π` | expressionScope |

### Functions exports missing from docs/reference/functions.md

_None._
