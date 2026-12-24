<!-- repo-map:no-verification -->
<!-- GENERATED FILE -- do not edit by hand.
     Regenerate with `bun run docs:deps:full`. -->

# Function Inventory

Every name a user can reach, with the declaration the TypeScript checker resolves it to.
Surfaces: `functionsExport` (`@danielsimonjr/mathts-functions`), `expressionScope` (`sandboxedNamespace()`) and `compatAll` (`create(all)`).

Classification: **function** = a callable whose surface name is its own declaration name; **alias** = a re-export of a differently named declaration (e.g. `amax` → `max`); **helper** = a class, a constant, or a name the checker cannot tie to a declaration.

## Summary

| Surface | Names |
| --- | ---: |
| functionsExport | 6998 |
| expressionScope | 1441 |
| compatAll | 402 |
| **records** | **7472** |

## Counts by classification

| Classification | Records |
| --- | ---: |
| function | 6580 |
| alias | 431 |
| helper | 461 |

## Counts by kind

| Kind | Records |
| --- | ---: |
| function | 6856 |
| class | 254 |
| constant | 279 |
| type-guard | 83 |

## Counts by package and category

| Package | Category | function | alias | helper | Total |
| --- | --- | ---: | ---: | ---: | ---: |
| (unresolved) | (unresolved) | 9 | 0 | 12 | 21 |
| arithmetic | arith-dispatch | 55 | 3 | 1 | 59 |
| arithmetic | arith-factories | 29 | 0 | 0 | 29 |
| arithmetic | factory-scope | 0 | 3 | 0 | 3 |
| arithmetic | ufuncs | 73 | 0 | 8 | 81 |
| compat | (root) | 2 | 5 | 0 | 7 |
| compat | complex | 0 | 1 | 0 | 1 |
| compat | dispatch | 0 | 4 | 0 | 4 |
| compat | errors | 0 | 8 | 0 | 8 |
| compat | expression | 0 | 8 | 0 | 8 |
| compat | factories | 17 | 194 | 28 | 239 |
| compat | fraction | 0 | 1 | 0 | 1 |
| compat | geometry | 0 | 2 | 0 | 2 |
| compat | help | 1 | 0 | 0 | 1 |
| compat | instance | 1 | 20 | 3 | 24 |
| compat | linear-algebra | 23 | 0 | 0 | 23 |
| compat | matrix | 0 | 4 | 0 | 4 |
| compat | parity | 0 | 10 | 0 | 10 |
| compat | serialization | 1 | 0 | 0 | 1 |
| compat | units | 0 | 52 | 0 | 52 |
| core | collections | 1 | 0 | 0 | 1 |
| core | decimal | 1 | 0 | 0 | 1 |
| core | error | 0 | 0 | 1 | 1 |
| core | factory-substrate | 7 | 2 | 0 | 9 |
| core | numeric | 10 | 1 | 15 | 26 |
| core | special-functions | 1 | 0 | 0 | 1 |
| core | type-guards | 32 | 0 | 0 | 32 |
| core | typed-function | 1 | 0 | 0 | 1 |
| core | types | 58 | 1 | 61 | 120 |
| expression | scalar-tree | 11 | 0 | 0 | 11 |
| functions | cas | 418 | 8 | 17 | 443 |
| functions | combinatorics | 128 | 0 | 0 | 128 |
| functions | composite | 17 | 1 | 0 | 18 |
| functions | control | 181 | 1 | 11 | 193 |
| functions | factories | 120 | 6 | 56 | 182 |
| functions | finance | 28 | 0 | 0 | 28 |
| functions | gpu-kernels | 6 | 0 | 2 | 8 |
| functions | graph | 291 | 0 | 2 | 293 |
| functions | image | 368 | 1 | 1 | 370 |
| functions | matrix-functions | 6 | 0 | 0 | 6 |
| functions | ml | 5 | 0 | 0 | 5 |
| functions | numbertheory | 144 | 0 | 2 | 146 |
| functions | numeric | 420 | 9 | 84 | 513 |
| functions | pde | 114 | 1 | 13 | 128 |
| functions | relational | 2 | 0 | 0 | 2 |
| functions | scalar | 81 | 1 | 30 | 112 |
| functions | shared | 2 | 0 | 0 | 2 |
| functions | signal | 590 | 0 | 4 | 594 |
| functions | special | 390 | 2 | 3 | 395 |
| functions | statistics | 2 | 0 | 0 | 2 |
| functions | support | 24 | 2 | 4 | 30 |
| functions | typed | 767 | 70 | 39 | 876 |
| functions | wasm | 2 | 0 | 1 | 3 |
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
| gpu | (root) | 3 | 0 | 1 | 4 |
| matrix | (root) | 1 | 0 | 0 | 1 |
| matrix | bridge | 8 | 3 | 0 | 11 |
| matrix | operations | 286 | 0 | 5 | 291 |
| matrix | types | 9 | 0 | 7 | 16 |
| statistics | (root) | 6 | 0 | 0 | 6 |
| statistics | api-bindings | 24 | 7 | 1 | 32 |
| statistics | copulas | 7 | 0 | 0 | 7 |
| statistics | correlation-measures | 46 | 0 | 0 | 46 |
| statistics | counting | 11 | 0 | 0 | 11 |
| statistics | descriptive-measures | 148 | 0 | 0 | 148 |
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
| statistics | statistical-models | 169 | 0 | 1 | 170 |
| statistics | stochastic-processes | 103 | 0 | 0 | 103 |
| statistics | survival-analysis | 10 | 0 | 3 | 13 |
| statistics | tests-of-significance | 30 | 0 | 0 | 30 |
| trigonometry | trig-dispatch | 46 | 0 | 1 | 47 |
| trigonometry | trig-factories | 19 | 0 | 0 | 19 |

## Alias table

| Name | Alias of | Package | Category | Surfaces |
| --- | --- | --- | --- | --- |
| `ArgumentsError` | `CompatArgumentsError` | compat | errors | compatAll |
| `BigNumber` | `CompatBigNumber` | compat | instance | compatAll |
| `Chain` | `defaultChainConstructor` | compat | factories | compatAll |
| `Complex` | `CompatComplex` | compat | instance | compatAll |
| `ConicOptimization` | `conicOptimization` | functions | numeric | functionsExport |
| `ConvexOptimization` | `convexOptimization` | functions | numeric | functionsExport |
| `DenseMatrix` | `BridgeDenseMatrix` | matrix | bridge | expressionScope |
| `DenseMatrix` | `CompatDenseMatrix` | compat | (root) | compatAll |
| `DimensionError` | `CompatDimensionError` | compat | errors | compatAll |
| `FibonacciHeap` | `_FibonacciHeap` | functions | factories | functionsExport, expressionScope |
| `FibonacciHeap` | `compatFibonacciHeap` | compat | factories | compatAll |
| `Fraction` | `compatFractionClass` | compat | fraction | compatAll |
| `GeometricOptimization` | `geometricOptimization` | functions | numeric | functionsExport |
| `HurwitzLerchPhi` | `lerchPhi` | functions | special | functionsExport |
| `ImmutableDenseMatrix` | `_ImmutableDenseMatrix` | functions | factories | functionsExport, expressionScope |
| `ImmutableDenseMatrix` | `compatImmutableDenseMatrix` | compat | factories | compatAll |
| `IndexError` | `CompatIndexError` | compat | errors | compatAll |
| `IsNaN` | `isNaN` | functions | factories | functionsExport |
| `LinearFractionalOptimization` | `linearFractionalOptimization` | functions | numeric | functionsExport |
| `ParametricConvexOptimization` | `parametricConvexOptimization` | functions | numeric | functionsExport |
| `ResultSet` | `CompatResultSet` | compat | instance | compatAll |
| `RobustConvexOptimization` | `robustConvexOptimization` | functions | numeric | functionsExport |
| `SecondOrderConeOptimization` | `secondOrderConeOptimization` | functions | numeric | functionsExport |
| `SemidefiniteOptimization` | `semidefiniteOptimization` | functions | numeric | functionsExport |
| `Spa` | `CompatSpa` | compat | instance | compatAll |
| `Spa` | `_Spa` | functions | factories | functionsExport, expressionScope |
| `SparseMatrix` | `BridgeSparseMatrix` | matrix | bridge | expressionScope |
| `SparseMatrix` | `CompatSparseMatrix` | compat | (root) | compatAll |
| `Unit` | `compatUnit` | compat | factories | compatAll |
| `ZerosPolesGain` | `ZerosPolesGainModel` | functions | control | functionsExport |
| `abs` | `forwardedAbs` | compat | factories | compatAll |
| `acos` | `namedAcos` | compat | factories | compatAll |
| `acosh` | `namedAcosh` | compat | factories | compatAll |
| `acot` | `namedAcot` | compat | factories | compatAll |
| `acoth` | `namedAcoth` | compat | factories | compatAll |
| `acsc` | `namedAcsc` | compat | factories | compatAll |
| `acsch` | `namedAcsch` | compat | factories | compatAll |
| `add` | `forwardedAdd` | compat | factories | compatAll |
| `addCell` | `addGeometryCell` | functions | pde | functionsExport |
| `addScalar` | `forwardedAddScalar` | compat | factories | compatAll |
| `addVertex` | `unifiedAddVertex` | functions | composite | functionsExport |
| `amax` | `max` | arithmetic | arith-dispatch | functionsExport, expressionScope |
| `amin` | `min` | arithmetic | arith-dispatch | functionsExport, expressionScope |
| `and` | `namedAnd` | compat | factories | compatAll |
| `append` | `unifiedAppend` | functions | typed | functionsExport |
| `apply` | `mapSlices` | functions | factories | functionsExport, expressionScope |
| `apply` | `namedApply` | compat | factories | compatAll |
| `arg` | `compatArgDefault` | compat | instance | compatAll |
| `argpartition` | `argpartitionArray` | functions | typed | functionsExport |
| `argsort` | `argsortArray` | functions | typed | functionsExport |
| `arrayCat` | `cat` | functions | typed | functionsExport |
| `arrayHorzcat` | `horzcat` | functions | typed | functionsExport |
| `asec` | `namedAsec` | compat | factories | compatAll |
| `asech` | `namedAsech` | compat | factories | compatAll |
| `asin` | `namedAsin` | compat | factories | compatAll |
| `asinh` | `namedAsinh` | compat | factories | compatAll |
| `atan` | `namedAtan` | compat | factories | compatAll |
| `atan2` | `namedAtan2` | compat | factories | compatAll |
| `atanh` | `namedAtanh` | compat | factories | compatAll |
| `atomicMass` | `compatAtomicMass` | compat | units | compatAll |
| `avogadro` | `compatAvogadro` | compat | units | compatAll |
| `bellNumbers` | `namedBellNumbers` | compat | factories | compatAll |
| `bernoulli` | `namedBernoulli` | compat | factories | compatAll |
| `bigint` | `namedBigint` | compat | factories | compatAll |
| `bignumber` | `bignumberFn` | arithmetic | factory-scope | expressionScope |
| `bin` | `namedBin` | compat | instance | compatAll |
| `bitAnd` | `forwardedBitAnd` | compat | factories | compatAll |
| `bitNot` | `forwardedBitNot` | compat | factories | compatAll |
| `bitOr` | `forwardedBitOr` | compat | factories | compatAll |
| `bitXor` | `forwardedBitXor` | compat | factories | compatAll |
| `bohrMagneton` | `compatBohrMagneton` | compat | units | compatAll |
| `bohrRadius` | `compatBohrRadius` | compat | units | compatAll |
| `boltzmann` | `compatBoltzmann` | compat | units | compatAll |
| `boolean` | `namedBoolean` | compat | factories | compatAll |
| `cat` | `unifiedCat` | functions | cas | functionsExport |
| `catalan` | `namedCatalan` | compat | factories | compatAll |
| `cbrt` | `forwardedCbrt` | compat | factories | compatAll |
| `ceil` | `forwardedCeil` | compat | factories | compatAll |
| `chain` | `defaultChain` | compat | factories | compatAll |
| `chain` | `publicChain` | functions | support | functionsExport |
| `chiSquareTest` | `expressionChiSquareTest` | functions | typed | expressionScope |
| `chirpZTransform` | `chirpZExpression` | functions | typed | expressionScope |
| `chol` | `unifiedChol` | functions | cas | functionsExport |
| `classicalElectronRadius` | `compatClassicalElectronRadius` | compat | units | compatAll |
| `clone` | `namedClone` | compat | factories | compatAll |
| `column` | `columnBoundary` | compat | errors | compatAll |
| `combinations` | `namedCombinations` | compat | instance | compatAll |
| `combinationsWithRep` | `namedCombinationsWithRep` | compat | instance | compatAll |
| `compare` | `forwardedCompare` | compat | factories | compatAll |
| `compareNatural` | `namedCompareNatural` | compat | factories | compatAll |
| `compareText` | `namedCompareText` | compat | instance | compatAll |
| `compile` | `compileExpr` | functions | support | functionsExport |
| `complex` | `complexFn` | arithmetic | factory-scope | expressionScope |
| `composition` | `namedComposition` | compat | factories | compatAll |
| `concat` | `namedConcat` | compat | factories | compatAll |
| `conductanceQuantum` | `compatConductanceQuantum` | compat | units | compatAll |
| `config` | `configView` | core | factory-substrate | expressionScope |
| `config` | `defaultConfigReader` | compat | factories | compatAll |
| `copy` | `copyArray` | functions | typed | functionsExport |
| `corr` | `forwardedCorr` | compat | factories | compatAll |
| `corrcoef` | `correlationMatrixExpression` | functions | typed | expressionScope |
| `cos` | `namedCos` | compat | factories | compatAll |
| `cosh` | `namedCosh` | compat | factories | compatAll |
| `cot` | `namedCot` | compat | factories | compatAll |
| `coth` | `namedCoth` | compat | factories | compatAll |
| `coulomb` | `compatCoulomb` | compat | units | compatAll |
| `coulombConstant` | `compatCoulombConstant` | compat | units | compatAll |
| `count` | `namedCount` | compat | factories | compatAll |
| `cov` | `covarianceExpression` | functions | typed | expressionScope |
| `createUnit` | `namedCreateUnit` | compat | factories | compatAll |
| `csc` | `namedCsc` | compat | factories | compatAll |
| `csch` | `namedCsch` | compat | factories | compatAll |
| `cube` | `forwardedCube` | compat | factories | compatAll |
| `cummax` | `cumulativeMax` | statistics | api-bindings | functionsExport, expressionScope |
| `cummin` | `cumulativeMin` | statistics | api-bindings | functionsExport, expressionScope |
| `cumprod` | `cumulativeProduct` | statistics | api-bindings | functionsExport, expressionScope |
| `cumsum` | `namedCumsum` | compat | factories | compatAll |
| `cumtrapz` | `cumulativeIntegral` | statistics | api-bindings | functionsExport, expressionScope |
| `deepEqual` | `forwardedDeepEqual` | compat | factories | compatAll |
| `degree` | `degreeExpression` | functions | typed | expressionScope |
| `deleteElements` | `unifiedDeleteElements` | functions | typed | functionsExport |
| `den` | `forwardedDen` | compat | factories | compatAll |
| `derivative` | `namedDerivative` | compat | expression | compatAll |
| `descartesSignChanges` | `descartesSignChangesExpression` | functions | typed | expressionScope |
| `describe` | `describeExpression` | functions | typed | expressionScope |
| `deuteronMass` | `compatDeuteronMass` | compat | units | compatAll |
| `diag` | `namedDiag` | compat | factories | compatAll |
| `diff` | `namedDiff` | compat | factories | compatAll |
| `dirichletSample` | `dirichletSampleExpression` | functions | typed | expressionScope |
| `discriminant` | `discriminantExpression` | functions | typed | expressionScope |
| `distance` | `namedDistance` | compat | geometry | compatAll |
| `divide` | `forwardedDivide` | compat | factories | compatAll |
| `divideScalar` | `forwardedDivideScalar` | compat | factories | compatAll |
| `dotDivide` | `forwardedDotDivide` | compat | factories | compatAll |
| `dotMultiply` | `forwardedDotMultiply` | compat | factories | compatAll |
| `dotPow` | `forwardedDotPow` | compat | factories | compatAll |
| `ecdf` | `ecdfExpression` | functions | typed | expressionScope |
| `efimovFactor` | `compatEfimovFactor` | compat | units | compatAll |
| `eig` | `unifiedEig` | functions | cas | functionsExport |
| `electricConstant` | `compatElectricConstant` | compat | units | compatAll |
| `electronMass` | `compatElectronMass` | compat | units | compatAll |
| `elementaryCharge` | `compatElementaryCharge` | compat | units | compatAll |
| `elementwise` | `listElementwise` | functions | typed | functionsExport |
| `energyDistance` | `energyDistanceExpression` | functions | typed | expressionScope |
| `equal` | `forwardedEqual` | compat | factories | compatAll |
| `equalScalar` | `forwardedEqualScalar` | compat | factories | compatAll |
| `equalText` | `namedEqualText` | compat | instance | compatAll |
| `erf` | `namedErf` | compat | factories | compatAll |
| `exp` | `forwardedExp` | compat | factories | compatAll |
| `expm` | `matrixExpm` | functions | typed | functionsExport, expressionScope |
| `expm1` | `forwardedExpm1` | compat | factories | compatAll |
| `eye` | `eyeMatrix` | functions | typed | functionsExport |
| `fTest` | `fTestExpression` | functions | typed | expressionScope |
| `factorial` | `factorialBoundary` | compat | errors | compatAll |
| `faraday` | `compatFaraday` | compat | units | compatAll |
| `fermiCoupling` | `compatFermiCoupling` | compat | units | compatAll |
| `fft` | `forwardedFft` | compat | factories | compatAll |
| `filter` | `namedFilter` | compat | factories | compatAll |
| `find` | `unifiedFind` | functions | numeric | functionsExport |
| `fineStructure` | `compatFineStructure` | compat | units | compatAll |
| `firstRadiation` | `compatFirstRadiation` | compat | units | compatAll |
| `fix` | `forwardedFix` | compat | factories | compatAll |
| `flatten` | `compatFlatten` | compat | matrix | compatAll |
| `floor` | `forwardedFloor` | compat | factories | compatAll |
| `fold` | `unifiedFold` | functions | cas | functionsExport |
| `forEach` | `namedForEach` | compat | factories | compatAll |
| `format` | `namedFormat` | compat | factories | compatAll |
| `fraction` | `fractionFn` | arithmetic | factory-scope | expressionScope |
| `freqz` | `namedFreqz` | compat | factories | compatAll |
| `gamma` | `gammaBoundary` | compat | errors | compatAll |
| `gasConstant` | `compatGasConstant` | compat | units | compatAll |
| `gather` | `listGather` | functions | typed | functionsExport |
| `gcd` | `forwardedGcd` | compat | factories | compatAll |
| `getMatrixDataType` | `namedGetMatrixDataType` | compat | factories | compatAll |
| `glm` | `glmExpression` | functions | typed | expressionScope |
| `gmean` | `gmeanExpression` | functions | typed | expressionScope |
| `gradient` | `gradientOfSamples` | functions | typed | functionsExport, expressionScope |
| `gradientAt` | `gradientAtExpression` | functions | scalar | expressionScope |
| `gravitationConstant` | `compatGravitationConstant` | compat | units | compatAll |
| `gravity` | `compatGravity` | compat | units | compatAll |
| `gstd` | `gstdExpression` | functions | typed | expressionScope |
| `gzscore` | `gzscoreExpression` | functions | typed | expressionScope |
| `hartreeEnergy` | `compatHartreeEnergy` | compat | units | compatAll |
| `hasNumericValue` | `namedHasNumericValue` | compat | dispatch | compatAll |
| `hessian` | `hessianAtPoint` | functions | typed | expressionScope |
| `hex` | `namedHex` | compat | instance | compatAll |
| `histogram` | `histogramExpression` | functions | typed | expressionScope |
| `hmean` | `hmeanExpression` | functions | typed | expressionScope |
| `horzcat` | `unifiedHorzcat` | functions | cas | functionsExport |
| `hyperu` | `HypergeometricU` | functions | special | functionsExport |
| `hypot` | `forwardedHypot` | compat | factories | compatAll |
| `i` | `I` | core | types | expressionScope |
| `identity` | `namedIdentity` | compat | factories | compatAll |
| `ifft` | `forwardedIfft` | compat | factories | compatAll |
| `importFactory` | `publicImportFactory` | core | factory-substrate | functionsExport |
| `index` | `compatIndex` | compat | instance | compatAll |
| `index` | `indexFn` | functions | factories | functionsExport, expressionScope |
| `insert` | `unifiedInsert` | functions | typed | functionsExport |
| `intersect` | `namedIntersect` | compat | geometry | compatAll |
| `inverseConductanceQuantum` | `compatInverseConductanceQuantum` | compat | units | compatAll |
| `invmod` | `forwardedInvmod` | compat | factories | compatAll |
| `isAccessorNode` | `compatIsAccessorNode` | compat | factories | compatAll |
| `isArray` | `compatIsArray` | compat | factories | compatAll |
| `isArrayNode` | `compatIsArrayNode` | compat | factories | compatAll |
| `isAssignmentNode` | `compatIsAssignmentNode` | compat | factories | compatAll |
| `isBigInt` | `compatIsBigInt` | compat | factories | compatAll |
| `isBlockNode` | `compatIsBlockNode` | compat | factories | compatAll |
| `isBoolean` | `compatIsBoolean` | compat | factories | compatAll |
| `isBounded` | `namedIsBounded` | compat | dispatch | compatAll |
| `isChain` | `compatIsChain` | compat | factories | compatAll |
| `isCollection` | `compatIsCollection` | compat | factories | compatAll |
| `isComplex` | `isComplex_` | compat | factories | compatAll |
| `isConditionalNode` | `compatIsConditionalNode` | compat | factories | compatAll |
| `isConstantNode` | `compatIsConstantNode` | compat | factories | compatAll |
| `isDate` | `compatIsDate` | compat | factories | compatAll |
| `isDenseMatrix` | `compatIsDenseMatrix` | compat | factories | compatAll |
| `isFinite` | `namedIsFinite` | compat | dispatch | compatAll |
| `isFunction` | `compatIsFunction` | compat | factories | compatAll |
| `isFunctionAssignmentNode` | `compatIsFunctionAssignmentNode` | compat | factories | compatAll |
| `isFunctionNode` | `compatIsFunctionNode` | compat | factories | compatAll |
| `isHelp` | `compatIsHelp` | compat | factories | compatAll |
| `isIndex` | `compatIsIndex` | compat | factories | compatAll |
| `isIndexNode` | `compatIsIndexNode` | compat | factories | compatAll |
| `isMap` | `compatIsMap` | compat | factories | compatAll |
| `isMatlabMatrix` | `ismatrix` | functions | typed | functionsExport |
| `isNaN` | `namedIsNaN` | compat | factories | compatAll |
| `isNode` | `compatIsNode` | compat | factories | compatAll |
| `isNull` | `compatIsNull` | compat | factories | compatAll |
| `isNumeric` | `namedIsNumeric` | compat | dispatch | compatAll |
| `isObject` | `compatIsObject` | compat | factories | compatAll |
| `isObjectNode` | `compatIsObjectNode` | compat | factories | compatAll |
| `isOperatorNode` | `compatIsOperatorNode` | compat | factories | compatAll |
| `isParenthesisNode` | `compatIsParenthesisNode` | compat | factories | compatAll |
| `isPartitionedMap` | `compatIsPartitionedMap` | compat | factories | compatAll |
| `isRange` | `compatIsRange` | compat | factories | compatAll |
| `isRangeNode` | `compatIsRangeNode` | compat | factories | compatAll |
| `isRegExp` | `compatIsRegExp` | compat | factories | compatAll |
| `isRelationalNode` | `compatIsRelationalNode` | compat | factories | compatAll |
| `isResultSet` | `compatIsResultSet` | compat | factories | compatAll |
| `isSparseMatrix` | `compatIsSparseMatrix` | compat | factories | compatAll |
| `isString` | `compatIsString` | compat | factories | compatAll |
| `isSymbolNode` | `compatIsSymbolNode` | compat | factories | compatAll |
| `isUndefined` | `compatIsUndefined` | compat | factories | compatAll |
| `isUnit` | `compatIsUnit` | compat | factories | compatAll |
| `isolateRealRoots` | `isolateRealRootsExpression` | functions | typed | expressionScope |
| `jarqueBera` | `jarqueBeraExpression` | functions | typed | expressionScope |
| `kldivergence` | `namedKldivergence` | compat | factories | compatAll |
| `klitzing` | `compatKlitzing` | compat | units | compatAll |
| `kruskalWallis` | `kruskalWallisExpression` | functions | typed | expressionScope |
| `kurtosis` | `kurtosisExpression` | functions | typed | expressionScope |
| `larger` | `forwardedLarger` | compat | factories | compatAll |
| `largerEq` | `forwardedLargerEq` | compat | factories | compatAll |
| `last` | `listLast` | functions | typed | functionsExport |
| `lcm` | `forwardedLcm` | compat | factories | compatAll |
| `leafCount` | `namedLeafCount` | compat | expression | compatAll |
| `leftShift` | `forwardedLeftShift` | compat | factories | compatAll |
| `length` | `listLength` | functions | typed | functionsExport |
| `lgamma` | `namedLgamma` | compat | instance | compatAll |
| `listFold` | `fold` | functions | typed | functionsExport |
| `log` | `forwardedLog` | compat | factories | compatAll |
| `log` | `publicLog` | arithmetic | arith-dispatch | functionsExport, expressionScope |
| `log10` | `forwardedLog10` | compat | factories | compatAll |
| `log1p` | `forwardedLog1p` | compat | factories | compatAll |
| `log2` | `forwardedLog2` | compat | factories | compatAll |
| `log_softmax` | `logNormalizedExponential` | statistics | api-bindings | functionsExport, expressionScope |
| `logsumexp` | `logSumExp` | statistics | api-bindings | functionsExport, expressionScope |
| `loschmidt` | `compatLoschmidt` | compat | units | compatAll |
| `lyap` | `namedLyap` | compat | factories | compatAll |
| `mad` | `forwardedMad` | compat | factories | compatAll |
| `magneticConstant` | `compatMagneticConstant` | compat | units | compatAll |
| `magneticFluxQuantum` | `compatMagneticFluxQuantum` | compat | units | compatAll |
| `map` | `namedMap` | compat | factories | compatAll |
| `mapSlices` | `namedMapSlices` | compat | factories | compatAll |
| `matlabLength` | `arrayLength` | functions | typed | functionsExport |
| `matrix` | `factoryMatrix` | matrix | bridge | expressionScope |
| `matrix` | `namedMatrix` | compat | (root) | compatAll |
| `matrixFromColumns` | `namedCompatMatrixFromColumns` | compat | matrix | compatAll |
| `matrixFromFunction` | `namedMatrixFromFunction` | compat | factories | compatAll |
| `matrixFromRows` | `namedCompatMatrixFromRows` | compat | matrix | compatAll |
| `max` | `namedMax` | compat | factories | compatAll |
| `mean` | `namedMean` | compat | factories | compatAll |
| `median` | `namedMedian` | compat | factories | compatAll |
| `min` | `namedMin` | compat | factories | compatAll |
| `mldivide` | `unifiedMldivide` | functions | cas | functionsExport |
| `mod` | `forwardedMod` | compat | factories | compatAll |
| `mode` | `namedMode` | compat | factories | compatAll |
| `molarMass` | `compatMolarMass` | compat | units | compatAll |
| `molarMassC12` | `compatMolarMassC12` | compat | units | compatAll |
| `molarPlanckConstant` | `compatMolarPlanckConstant` | compat | units | compatAll |
| `molarVolume` | `compatMolarVolume` | compat | units | compatAll |
| `moment` | `momentExpression` | functions | typed | expressionScope |
| `mpower` | `unifiedMpower` | functions | cas | functionsExport |
| `mrdivide` | `unifiedMrdivide` | functions | cas | functionsExport |
| `multinomial` | `namedMultinomial` | compat | factories | compatAll |
| `multiply` | `forwardedMultiply` | compat | factories | compatAll |
| `multiplyScalar` | `forwardedMultiplyScalar` | compat | factories | compatAll |
| `mvnSample` | `normalSampleExpression` | functions | typed | expressionScope |
| `neutronMass` | `compatNeutronMass` | compat | units | compatAll |
| `norm` | `forwardedNorm` | compat | factories | compatAll |
| `not` | `namedNot` | compat | factories | compatAll |
| `nthRoot` | `forwardedNthRoot` | compat | factories | compatAll |
| `nthRoots` | `namedCompatNthRoots` | compat | complex | compatAll |
| `nuclearMagneton` | `compatNuclearMagneton` | compat | units | compatAll |
| `nullish` | `namedNullish` | compat | factories | compatAll |
| `num` | `forwardedNum` | compat | factories | compatAll |
| `number` | `namedNumber` | compat | factories | compatAll |
| `numeric` | `namedNumeric` | compat | factories | compatAll |
| `numericJacobian` | `jacobianAtPoint` | functions | typed | functionsExport, expressionScope |
| `oct` | `namedOct` | compat | instance | compatAll |
| `ones` | `namedOnes` | compat | factories | compatAll |
| `or` | `namedOr` | compat | factories | compatAll |
| `padeApproximant` | `padeApproximantExpression` | functions | typed | expressionScope |
| `parse` | `defaultParse` | compat | factories | compatAll |
| `partialCorrelation` | `partialCorrelationExpression` | functions | typed | expressionScope |
| `partialFractions` | `exactPartialFractions` | functions | typed | functionsExport |
| `partition` | `unifiedPartition` | functions | typed | functionsExport |
| `partitionSelect` | `compatPartitionSelect` | compat | matrix | compatAll |
| `permutations` | `namedPermutations` | compat | instance | compatAll |
| `permute` | `unifiedPermute` | functions | typed | functionsExport |
| `phi` | `PHI` | core | numeric | expressionScope |
| `pickRandom` | `defaultPickRandom` | compat | factories | compatAll |
| `pinv` | `namedPinv` | compat | factories | compatAll |
| `planckCharge` | `compatPlanckCharge` | compat | units | compatAll |
| `planckConstant` | `compatPlanckConstant` | compat | units | compatAll |
| `planckLength` | `compatPlanckLength` | compat | units | compatAll |
| `planckMass` | `compatPlanckMass` | compat | units | compatAll |
| `planckTemperature` | `compatPlanckTemperature` | compat | units | compatAll |
| `planckTime` | `compatPlanckTime` | compat | units | compatAll |
| `pmean` | `pmeanExpression` | functions | typed | expressionScope |
| `polynomialRoot` | `namedPolynomialRoot` | compat | factories | compatAll |
| `polyval` | `polyvalExpression` | functions | typed | expressionScope |
| `pow` | `forwardedPow` | compat | factories | compatAll |
| `print` | `namedPrint` | compat | instance | compatAll |
| `prod` | `namedProd` | compat | factories | compatAll |
| `protonMass` | `compatProtonMass` | compat | units | compatAll |
| `ptp` | `ptpExpression` | functions | typed | expressionScope |
| `quantileSeq` | `namedQuantileSeq` | compat | factories | compatAll |
| `quantumOfCirculation` | `compatQuantumOfCirculation` | compat | units | compatAll |
| `random` | `defaultRandom` | compat | factories | compatAll |
| `randomInt` | `defaultRandomInt` | compat | factories | compatAll |
| `range` | `namedRange` | compat | factories | compatAll |
| `rationalize` | `namedRationalize` | compat | expression | compatAll |
| `realRoots` | `realRootsExpression` | functions | typed | expressionScope |
| `reducedPlanckConstant` | `compatReducedPlanckConstant` | compat | units | compatAll |
| `reshape` | `namedReshape` | compat | factories | compatAll |
| `residue` | `residueExpression` | functions | typed | expressionScope |
| `resize` | `forwardedResize` | compat | factories | compatAll |
| `resolve` | `namedResolve` | compat | expression | compatAll |
| `resultant` | `resultantExpression` | functions | typed | expressionScope |
| `rightArithShift` | `forwardedRightArithShift` | compat | factories | compatAll |
| `rightLogShift` | `forwardedRightLogShift` | compat | factories | compatAll |
| `round` | `forwardedRound` | compat | factories | compatAll |
| `row` | `rowBoundary` | compat | errors | compatAll |
| `rydberg` | `compatRydberg` | compat | units | compatAll |
| `sackurTetrode` | `compatSackurTetrode` | compat | units | compatAll |
| `searchsorted` | `searchsortedArray` | functions | typed | functionsExport |
| `sec` | `namedSec` | compat | factories | compatAll |
| `sech` | `namedSech` | compat | factories | compatAll |
| `secondRadiation` | `compatSecondRadiation` | compat | units | compatAll |
| `sem` | `semExpression` | functions | typed | expressionScope |
| `setCartesian` | `namedSetCartesian` | compat | parity | compatAll |
| `setDifference` | `namedSetDifference` | compat | parity | compatAll |
| `setDistinct` | `namedSetDistinct` | compat | parity | compatAll |
| `setIntersect` | `namedSetIntersect` | compat | parity | compatAll |
| `setIsSubset` | `namedSetIsSubset` | compat | parity | compatAll |
| `setMultiplicity` | `namedSetMultiplicity` | compat | parity | compatAll |
| `setPowerset` | `namedSetPowerset` | compat | parity | compatAll |
| `setSize` | `namedSetSize` | compat | parity | compatAll |
| `setSymDifference` | `namedSetSymDifference` | compat | parity | compatAll |
| `setUnion` | `namedSetUnion` | compat | parity | compatAll |
| `siegelSlopes` | `siegelSlopesExpression` | functions | typed | expressionScope |
| `sign` | `forwardedSign` | compat | factories | compatAll |
| `simplify` | `namedSimplify` | compat | expression | compatAll |
| `simplifyConstant` | `namedSimplifyConstant` | compat | expression | compatAll |
| `simplifyCore` | `namedSimplifyCore` | compat | expression | compatAll |
| `simpsons` | `simpson` | functions | typed | functionsExport, expressionScope |
| `sin` | `namedSin` | compat | factories | compatAll |
| `sinh` | `namedSinh` | compat | factories | compatAll |
| `skewness` | `skewnessExpression` | functions | typed | expressionScope |
| `smaller` | `forwardedSmaller` | compat | factories | compatAll |
| `smallerEq` | `forwardedSmallerEq` | compat | factories | compatAll |
| `softmax` | `normalizedExponential` | statistics | api-bindings | functionsExport, expressionScope |
| `solveODE` | `namedSolveODE` | compat | (root) | compatAll |
| `sort` | `namedSort` | compat | factories | compatAll |
| `sparse` | `namedSparse` | compat | (root) | compatAll |
| `speedOfLight` | `compatSpeedOfLight` | compat | units | compatAll |
| `split` | `unifiedSplit` | functions | typed | functionsExport |
| `splitUnit` | `namedSplitUnit` | compat | factories | compatAll |
| `sqrt` | `forwardedSqrt` | compat | factories | compatAll |
| `square` | `forwardedSquare` | compat | factories | compatAll |
| `squeeze` | `namedSqueeze` | compat | factories | compatAll |
| `std` | `namedStd` | compat | factories | compatAll |
| `stefanBoltzmann` | `compatStefanBoltzmann` | compat | units | compatAll |
| `stirlingS2` | `namedStirlingS2` | compat | factories | compatAll |
| `strSearch` | `search` | functions | typed | functionsExport |
| `string` | `namedCompatString` | compat | instance | compatAll |
| `sturmRootCount` | `sturmRootCountExpression` | functions | typed | expressionScope |
| `sturmSequence` | `sturmSequenceExpression` | functions | typed | expressionScope |
| `subset` | `subsetBoundary` | compat | errors | compatAll |
| `subtract` | `forwardedSubtract` | compat | factories | compatAll |
| `subtractScalar` | `forwardedSubtractScalar` | compat | factories | compatAll |
| `sum` | `namedSum` | compat | factories | compatAll |
| `symbolicEqual` | `namedSymbolicEqual` | compat | expression | compatAll |
| `tan` | `namedTan` | compat | factories | compatAll |
| `tanh` | `namedTanh` | compat | factories | compatAll |
| `theilSen` | `theilSenExpression` | functions | typed | expressionScope |
| `thomsonCrossSection` | `compatThomsonCrossSection` | compat | units | compatAll |
| `to` | `compatTo` | compat | units | compatAll |
| `toBest` | `namedToBest` | compat | instance | compatAll |
| `trimmedMean` | `trimmedMeanExpression` | functions | typed | expressionScope |
| `typeOf` | `namedTypeOf` | compat | factories | compatAll |
| `typed` | `defaultTyped` | compat | factories | compatAll |
| `unaryMinus` | `forwardedUnaryMinus` | compat | factories | compatAll |
| `unaryPlus` | `forwardedUnaryPlus` | compat | factories | compatAll |
| `unequal` | `forwardedUnequal` | compat | factories | compatAll |
| `unit` | `namedUnit` | compat | factories | compatAll |
| `vacuumImpedance` | `compatVacuumImpedance` | compat | units | compatAll |
| `variance` | `namedVariance` | compat | factories | compatAll |
| `variation` | `variationExpression` | functions | typed | expressionScope |
| `version` | `COMPAT_PARITY_VERSION` | compat | instance | compatAll |
| `wassersteinDistance` | `wassersteinDistanceExpression` | functions | typed | expressionScope |
| `weakMixingAngle` | `compatWeakMixingAngle` | compat | units | compatAll |
| `wienDisplacement` | `compatWienDisplacement` | compat | units | compatAll |
| `wiener2d` | `wiener2` | functions | image | functionsExport |
| `wilcoxon` | `wilcoxonExpression` | functions | typed | expressionScope |
| `wishartSample` | `wishartSampleExpression` | functions | typed | expressionScope |
| `xgcd` | `forwardedXgcd` | compat | factories | compatAll |
| `xor` | `namedXor` | compat | factories | compatAll |
| `zeros` | `namedZeros` | compat | factories | compatAll |
| `zeta` | `namedZeta` | compat | instance | compatAll |
| `zpk2tf` | `namedZpk2tf` | compat | factories | compatAll |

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
