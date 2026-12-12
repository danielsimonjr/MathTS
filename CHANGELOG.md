# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- `functions`: `nelderMead`, `gradientDescent` and `levenbergMarquardt` now live in `native/numeric/` instead of `composite/`. `levenbergMarquardt` solves its damped normal equations with the pivoted elimination of `linsolve` (moved to `native/numeric/solve-pivoted.ts`) instead of the factory `inv`, so no native module imports the factory layer for it. Public exports are unchanged (#2682). One visible difference: an infinite entry of JᵀJ used to make the step NaN (through `inv`); the elimination now returns a finite step for such a matrix.

### Changed

- `functions`: `moment`, `skewness`, `kurtosis` and `rankdata` now live in `native/stats/moments.ts`, so the native hypothesis tests no longer import the composite layer; the public exports are unchanged (Refs #2682).

### Changed

- `functions`: `cov` and `corrcoef` move from `composite/descriptive-stats.ts` to the new `native/stats/covariance.ts` and are re-exported from the `native/` barrel, because neither calls a factory-built function. `typed/covariance-expressions.ts` now reads them from `native/`, which removes one `layerImportsComposite` edge from the layer baseline (#2682). The public export surface is unchanged.

### Changed

- `functions`: `decimate` now lives in the composite layer beside `filtfilt` (`composite/signal-filter-extra.ts`), because its anti-alias filter reaches the factory `inv`. The native signal modules no longer import `composite/`; the public export is unchanged.

### Changed

- compat: `multiply` of two dense number matrices (or arrays) now runs on the native `backendManager.multiply` of `@danielsimonjr/mathts-matrix`. The native digits equal mathjs 15.3.0; the one difference, a `-0` entry whose every product is `-0`, is restored in the adapter. Other inputs keep the mathjs port (Refs #2669, Refs #1855).

### Changed

- compat: measured native `distance` against mathjs 15.3.0 and pinned the result in `compat/tests/distance-oracle-2669.test.ts`; the compat `distance` port stays because native differs by design (scaled sum of squares, `hypot` rule, `identifier` label) (#2669).

### Fixed

- compat: `sqrt`, `exp`, `log`, `abs` and `sign` of a Complex (instance functions and `Complex.prototype` methods) now follow complex.js 2.4.2 like mathjs 15.3.0 (signed zeros, `hypot` underflow); the native core kernels differ by design. Pinned by `compat/tests/complex-oracle-2669.test.ts`.
- compat: the trig, hyperbolic and inverse prototype methods of a Complex, plus `inverse`, `isInfinite`, `expm1` and `cbrt` (also `cbrt(z, true)`), now match complex.js 2.4.2 / mathjs 15.3.0 (0 diffs over 225 edge pairs). Pinned by `compat/tests/complex-oracle-2669-challenge.test.ts`.

### Fixed

- compat: `fraction(numerator: string, denominator: number)`, `rationalize` (a node, or the detailed record when `detailed` is `true`) and `splitUnit` (an array of units) are typed with the results that mathjs 15.3.0 declares and both runtimes return, so the matching chain methods hold a typed value instead of `unknown` (Refs #2484, Refs #1855).

### Fixed

- compat: `nthRoots` (instance member, named export and chain method) declares the `Complex[]` that both mathjs 15.3.0 and compat return instead of `unknown` (Refs #2484, Refs #1855).

### Fixed

- compat: the chain methods `numeric(outputType)` and `index()` hold the declared result (`bigint`, `BigNumber`, `Fraction`, `number`, `Index`) instead of a wide union or the open chain, as mathjs 15.3.0 declares and both runtimes return (Refs #2484, Refs #1855).

### Changed

- `@danielsimonjr/mathts-functions`: the non-mathematical public exports (`config`/`runWithConfig`, `chain`, `MatrixIndex`, `importFactory`, `ArgumentsError`, `loadWasm`/`isWasmLoaded`, the `is*` predicates, `isObjectWrappingMap`, `frontToJson`/`frontToLatexTable`, `codataUncertainty`, `help`/`Help`) are now re-exported through the declared `src/support/index.ts` barrel instead of one by one from `src/index.ts` (#2682 step PR 12). The public surface is unchanged; the export lock and every value export's identity are the same.

### Changed

- `functions`: the scalar-search modules (`scalar-*`, `pareto-front`, `numeric-equivalence`, `fit-scalar`, `grad-forward`) move into `src/native/scalar/` and are re-exported through the `native/` barrel; `sample-reductions`, `sample-gradient` and `numeric-derivatives` are re-exported through the `typed/` barrel (#2682). The public export surface and the dist worker paths are unchanged.
- `functions`: `native/scalar/scalar-search.ts` no longer imports `factories/`; `factories/index.ts` injects `simplifyScalar` through `setScalarSimplifier` (`native/scalar/scalar-simplifier.ts`), so the `nativeImportsFactories` layer baseline is empty (#2682).

### Changed

- `functions`: the expression namespaces and evaluators of `evaluate`, `compile`, `Parser` and the instance evaluator are built on first use instead of at module load (Refs #2682, Refs #1855).

### Changed

- `@danielsimonjr/mathts-functions`: `src/index.ts` now re-exports only the declared barrels and the `to`/`toBest` tie-break. Ten former direct re-exports call factory-made functions (descriptive statistics, linalg extras, optimizers, clustering, filter design, numpy.fft-style helpers); they moved to a new `src/composite/` layer with its own barrel. `propagateUncertainty` moved to the CAS layer. The expression entry points (`evaluate`, `parse`, `compile`, `parser`, ...) and `SimplifyOptions` moved into `support/index.ts`. The public export set and each export's implementation are unchanged. The layer checker (`tools/test/functions-layers.mjs`) adds two rules: `barrelReexportsOutsideLayer`, which rejects a layer barrel that re-exports a module outside its own directory, and `layerImportsComposite`, which reports imports into `composite/` (Refs #2682).

### Changed

- `functions`: the `fractionPart` builder behind `num`/`den` moved from `typed/fraction-parts.ts` to `shared/fraction-part.ts`, so `factories/index.ts` no longer imports `typed/` for it (one `factoriesImportsTyped` baseline edge removed). No public export changes (Refs #2682, Refs #1855).

### Changed

- `functions`: the digital filter design kernels (`firwin`, `butter`, `lfilter`, `sinc` and the IIR design plumbing) moved from `composite/signal-filter-extra.ts` to `native/signal/filter-design.ts`, so the native signal modules no longer import the composite layer. `lfilterZi` and `filtfilt`, which solve with the factory `inv`, stay in `composite/`. The public surface is unchanged (#2682).

### Changed

- `functions`: `factories/index.ts` and `factories/evaluate.ts` read the `BridgeMatrix` and `Public*` call-signature types from the declaration files in `functions/types/` instead of through `typed/public-type-exports.ts`, removing two `factories/` → `typed/` layer edges (`factoriesImportsTyped` 9 → 7). No runtime or public-surface change (#2682).

### Changed

- functions: the public `expm` alias of `matrixExpm` is now re-exported by the `typed/` barrel, and `typed/matrix-ops.ts` registers it on the factory scope; `factories/index.ts` no longer imports `typed/matrix-ops.ts`, removing one `factoriesImportsTyped` edge from the layer baseline. No behaviour or export change (Refs #2682).

### Removed

- `functions`: the ten matrix decompositions (`svd`, `qrPivoted`, `lq`, `rq`, `ql`, `condest`, `eigvals`, `powerIteration`, `matrixPinv`, `lstsq`) and their option/result types are no longer re-exported from `@danielsimonjr/mathts-functions`; import them from `@danielsimonjr/mathts-matrix` or `@danielsimonjr/mathts-linalg` (#2682). `orth` still uses `svd` internally. The compat surface is unchanged.

### Changed

- `functions`: removed the unused `setUnion` member of the internal `factory_compatBridge` and its `compatSetUnion` variant in `typed/set.ts`; compat's `setUnion` is the mathjs factory port. `factories/index.ts` no longer imports `typed/set.ts`, so the `factoriesImportsTyped` layer baseline drops to 4 (Refs #2682, Refs #1855).

### Changed

- `@danielsimonjr/mathts-functions`: the polynomial helpers `render-polynomial`, `polynomial-limits`, `polynomial-canonical`, `exact-identity` and `real-roots` moved from `src/cas/` to `src/typed/`, so no module outside `cas/` imports the CAS layer and the `layerImportsCas` baseline of `tools/test/functions-layers.mjs` is empty. `realRoots`, `isolateRealRoots`, `sturmSequence`, `sturmRootCount` and `descartesSignChanges` are now re-exported from `typed/index.ts`; the public export surface is unchanged (Refs #2682).

### Changed

- compat: measured the native `lsolve`, `usolve`, `lsolveAll`, `usolveAll` and `lusolve` against mathjs 15.3.0 and pinned the result; the mathjs solver port stays because native treats a 1e-300 pivot as singular, returns -0 from `lusolve`, rejects NaN, refuses a singular system with a zero right side and words its errors differently (#2669).

### Changed

- compat: measured `solveODE` against the native `solveODE` (#2669 part 1). Native step control, `maxIter` counting and method list differ by design, so the mathjs port stays; its header records the cause and `compat/tests/solveode-oracle-2669.test.ts` pins compat to mathjs 15.3.0 over 302 cases.
- compat: `solveODE` with a Unit time span now throws `Parameter x contains a unit with undefined value` like mathjs 15.3.0 instead of returning a result; the port now multiplies and divides with the mathjs linear-algebra scope rather than the native ops.

### Changed

- compat: pin `slu` as differs-by-design versus native `slu` (singular/rectangular error classes, Fraction entries) with a mathjs 15.3.0 oracle test over 104 calls (Refs #2669, Refs #1855).

### Fixed

- `@danielsimonjr/mathts-compat`: `ceil`, `fix`, `floor` and `round` declare the mathjs 15.3.0 overloads for a numeric array or matrix of number, BigNumber, Fraction or Complex (result keeps the storage and element type) and for a Unit rounded in a valueless unit (`round(unit('5.2cm'), 2, unit('cm'))`); a one-argument Unit call is rejected (both runtimes throw), so chains such as `chain([1]).ceil()` and `chain(unit('5.2cm')).floor(unit('cm'))` carry the result type (Refs #2484, Refs #1855).

### Fixed

- `@danielsimonjr/mathts-compat`: `count`, `isBounded` and `isFinite` of a `create(all)` instance declare their mathjs 15.3.0 results instead of `unknown` (`count` a number, `isBounded` one boolean, `isFinite` a boolean for a scalar and a boolean array or matrix for a collection), so `chain([1, 2]).count()` and `chain(7).isBounded()` carry the result type (Refs #2484, Refs #1855).

### Changed

- compat: record the Complex^Complex port (`mathjs-compat-pow.ts`) as "differs by design" against core `Complex#pow` (12,610 of 194,481 sweep results differ at zero, infinite or NaN operands) and pin it to mathjs 15.3.0 with an oracle test (Refs #2669).

### Changed

- compat: pin `partitionSelect` against mathjs 15.3.0 (result, in-place partition and RNG draws); the mathjs port stays because the native selector does not partition the caller's array (#2669 part 1).

### Changed

- compat: `lup` and `qr` are pinned against mathjs 15.3.0 and the native `functions` versions; native differs on 37 of 96 measured calls, so the compat ports stay and their headers record why (Refs #2669).

### Changed

- compat: `lsolve`, `usolve` and `lusolve` of a compat instance now declare the container they return instead of `unknown`: a matrix system gives a `Matrix`, an array system an array, and a `lup` decomposition passed to `lusolve` a `Matrix`, as mathjs 15.3.0 declares and both runtimes return, so chains such as `chain(A).lsolve(b)` stay typed (Refs #2484, Refs #1855).

### Changed

- compat: pin `kron` and `dot` against mathjs 15.3.0 over every operand pair in Array, DenseMatrix and SparseMatrix form; both already run on native kernels (#2669 part 1).

### Changed

- compat: measured native `intersect` against mathjs 15.3.0 and pinned the result; the mathjs port stays because native differs for a line parallel to a plane, Fraction and SparseMatrix arguments and the `identifier` error label (#2669).

### Changed

- compat: `gcd` and `hypot` of one list, `lcm`, and the variadic and Fraction forms of `gcd`/`lcm` now declare the results that mathjs 15.3.0 returns, so chains such as `chain([3, 4]).hypot()` and `chain(4).lcm(6)` keep their value type (Refs #2484, Refs #1855).

### Fixed

- compat `gamma` now matches mathjs 15.3.0 for real numbers below 0.5 (reflection with `Math.sin` of the rounded product, e.g. `gamma(-3.3)`), for BigNumber integers (the mathjs factorial product at a raised precision, and `n - 1` rounded to the precision, e.g. `gamma(bignumber(100))` and low precisions) and for Complex values (a Complex with im = 0 returns the real gamma as a number; otherwise the mathjs Lanczos runs on the compat Complex). The native kernels answer every other input (#2669 part 1, gamma row).
- compat's typed-function 4.2.1 signature comparator is shared between the dispatch-order emulation and the typed-error emulation instead of being kept twice.

### Changed

- compat: `cube` and `cbrt` of a BigNumber now declare compat's `BigNumber`, and `cube` of a Fraction or Unit and `cbrt` of a Unit keep that type instead of `unknown`, as mathjs 15.3.0 returns, so chains such as `chain(fraction(1, 2)).cube()` stay typed (Refs #2484, Refs #1855).
- compat: `cbrt` of a Fraction or a collection, `cube` of a collection, `cbrt(unit, true)` and a chained `cbrt` of a Fraction are now type errors, as in mathjs 15.3.0 (both runtimes throw) (Refs #2484, Refs #1855).

### Fixed

- compat: instance and named `createUnit` are declared to return a `Unit` for a name, a name with a definition, or a record of definitions, as in mathjs 15.3.0 (was `unknown`). Refs #2484.

### Fixed

- `@danielsimonjr/mathts-compat`: `chain(x).clone()` keeps the held type (`MathJsChain<BigNumber>` for a BigNumber chain), and `boolean(array)` is typed `boolean[]` (the array overload was declared after the catch-all scalar one and could never be selected). Declarations only (Refs #2484, Refs #1855).

### Changed

- compat: `bignumber`, `bigint` and `complex` of an array now declare an array of BigNumber, bigint or Complex values instead of `unknown`, as mathjs 15.3.0 returns, so chains such as `chain([12, 13]).bignumber()` keep a collection type (Refs #2484, Refs #1855).
- compat: `bignumber`, `bigint` and `complex` of a Matrix or SparseMatrix now declare a matrix of BigNumber, bigint or Complex values, as mathjs 15.3.0 declares `Matrix` (Refs #2484, Refs #1855).

### Fixed

- compat: `divide`, `dotDivide`, `dotMultiply` and `dotPow` (instance members, named exports and chain methods) declare the results that both mathjs 15.3.0 and compat return instead of `unknown` (Refs #2484, Refs #1855).

### Changed

- compat: record the decision to keep the 15 mathjs node `*Ctor` type aliases unexported (no mathjs 15.3.0 consumer import found) and classify the 172 remaining strict-fixture diagnostics in the #2484 declaration audit (Refs #2484, Refs #1855).

### Changed

- compat: `MathJsChain<T>` and typed `chain()` results type every instance method from the first instance overload that accepts the held value and the call arguments, so `chain(12).bigint()`, `chain('12').number()`, `chain(12).unit()`, `chain(matrix).lup()` and similar calls keep their result type through `done()` (strict mathjs 15.3.0 fixture: 172 -> 133 diagnostics) (Refs #2484, Refs #1855).
- compat: `abs` of a Fraction or BigNumber, `round` of a BigNumber, `multiply` of two matrices, `typeOf`, `matrix(number[][])` and `chain(matrix)` keep their result types; `sqrt` of a BigNumber is `BigNumber | Complex` (strict fixture 133 -> 126) (Refs #2484, Refs #1855).

### Changed

- Removed the remaining `decimal.js` fallback (`NEEDS_REFERENCE`) from `sumDecimal` in `@danielsimonjr/mathts-functions` by natively handling radix literals (with `external` per-step rounding semantics), wide coefficients, extreme exponents, and foreign `Decimal` inputs, and removed the `decimal.js` import from `compat/src/bignumber.ts` (Refs #2416, Refs #1855).

### Changed

- Move 19 plain statistical modules (`stats/*`, `distribution-functions`, `hypothesis-extra`, `regression-extra`, `timeseries-extra`) into `functions/src/native/stats/` and re-export them from `functions/src/native/index.ts`, lowering the `functions-layers` direct-export baseline by 19 (Refs #2682, Refs #1855).

### Changed

- **functions**: move plain special-function modules (12 modules under `special/`) into `src/native/special/` and re-export them through `src/native/index.ts` (Refs #2682, Refs #1855).

### Changed

- Move 17 plain signal modules (`signal/{conv,dtw,fft-core-f64,fft,fir-smoothing,freqz,iir-design,lomb-scargle,remez-exchange,spectral-peaks,spectral-segments,system-response,waveforms,wavelet-filters,wavelets,windows-extra,zpk2tf}.ts`) into `functions/src/native/signal/` and re-export their public symbols from `functions/src/native/index.ts`, lowering the `functions-layers` direct-export baseline by 13 (Refs #2682, Refs #1855).

### Changed

- **functions**: Moved 36 plain numeric modules (`functions/src/numeric/*`, excluding `propagate-uncertainty.ts` which imports from `factories/`), `numeric-extra.ts`, and `calculus-extra.ts` into the declared `functions/src/native/` barrel (`functions/src/native/numeric/`), re-exported through `functions/src/native/index.ts`, and updated `docs/Architecture/functions-layers-baseline.json` (-26 `directIndexExports` violations; public surface unchanged) (Refs #2682, Refs #1855).

- **functions**: Move plain `ml/`, `graph/`, and `numbertheory/` modules into `functions/src/native/` and re-export them via the `native/` barrel (Refs #2682, Refs #1855).

### Changed

- **functions**: move plain geometry modules (`geometry-extra.ts` and 18 modules under `geometry/`) into `src/native/` and re-export them through `src/native/index.ts` (Refs #2682, Refs #1855).

### Changed

- `functions`: the CAS modules (`typed/cas.ts`, `cas-integration.ts`) move to `src/cas/` behind a new `cas/index.ts` barrel, its own layer above the expression evaluator. `src/index.ts` re-exports the barrel instead of three direct modules; the public export surface is unchanged. The layer checker gains a `layerImportsCas` rule with the nine pre-existing leaf imports baselined (#2682).

### Changed

- Removed remaining `decimal.js` imports from `@danielsimonjr/mathts-functions` (`acot`, `acsc`, `acsch`, `asec`, `asech`, `BigNumber`, `physicalConstants`) and dropped `decimal.js` from `functions/package.json` dependencies. (Refs #2416, Refs #1855)

### Fixed

- compat: `FunctionNode`, `RelationalNode`, `Help` and `ResultSet` are now usable as types as well as values, as in mathjs 15.3.0. `new FunctionNode(...)` and `new RelationalNode(...)` return typed nodes, and `isFunctionNode`, `isRelationalNode` and `isHelp` narrow to them (Refs #2484, Refs #1855).

### Changed

- compat: `MathJsChain<TValue>` is generic like mathjs 15.3.0; `done()` returns `TValue`, and `MathJsChain` with no argument stays the open `Chain`. The strict mathjs `testTypes.ts` fixture drops from 187 to 178 diagnostics (Refs #2484, Refs #1855).
- `MathJsChain<T>` now keeps `T` through `format` and number-preserving methods (`add`, `sqrt`, `round`, ...).

# Export 7 non-Ctor mathjs 15.3.0 public TypeScript types (Refs #2484, Refs #1855)

- Exported `FactoryDependencies`, `MathJsFactory`, `ObjectWrappingMap`, `ParseFunction`, `PartitionedMap`, `Simplify`, and `SimplifyContext` from `@danielsimonjr/mathts-compat`.
- Extended the packed-consumer type-scan guard (`compat/tests/public-type-scan-consumer.mts`) from 69 to 76 capitalized mathjs 15.3.0 public type names and added consumer-shaped tests in `compat/tests/wp2-consumer-type-names.test.ts`.

### Added

- Recorded the 2026-12-10 `#2484` declaration-surface and strict `testTypes.ts` baseline audit (`compat/docs/baseline/issue-2484-declaration-audit-2026-12-10.md` and `compat/docs/baseline/audit-declarations-2484.mjs`) and added a packed-consumer `import type` guard (`compat/tests/public-type-scan-consumer.mts`) to `tools/test/consumer-typecheck.mjs` (Refs #2484, Refs #1855).

### Added

- **Named-export key walk and signature-key classification (Refs #1855):** compat tests walk every public named export against the default instance and mathjs 15.3.0, and split the 215 unwitnessed signature keys into mocha-covered (111), uncovered (66), and seeded `random*` (38). Each uncovered form has a mathjs 15.3.0 value witness, and each `random*` key is witnessed under a shared `randomSeed`. The walk fails if mathjs has an enumerable export the compat surface omitted. Keys with a value witness: 1,937 / 2,048. The walk and the witnesses narrow each library surface with a runtime method check instead of a cast.

### Fixed

- **Compat matrix and numeric reflection (Refs #1855, Refs #2432):** `DenseMatrix.prototype` and `SparseMatrix.prototype` now inherit the same factory's `Matrix.prototype` on the named export, the default instance, and `create(all)`, with the mathjs method order. A matrix from one `create(all)` is not an instance of another factory's `Matrix`. Sparse construction still accepts those dense matrices. The published BigNumber constructor is a function named `Decimal` whose `[[Prototype]]` is `Function.prototype` and whose own statics, including `atan2`, match mathjs 15.3.0. Native helpers such as `fromNumber` stay on the implementation class, off that chain. Assigning `precision`, `rounding`, or the exponent limits updates that constructor only. Fraction.prototype's parent is Object.prototype, and `numerator` is absent, matching mathjs. Callers read `s`, `n`, and `d` or call `mul`, `sub`, and `div`. Named and `create(all)` dense and sparse constructors own the mathjs static list only (`diagonal`, `fromJSON`, `_swapRows`, and sparse `_forEachRow`), with a writable `prototype`. Subclassed BigNumber instances keep `constructor === Decimal`, matching decimal.js. A `Decimal.clone` keeps its own `new.target`, so clone settings and string `toJSON` match mathjs, while `new` of the published constructor still constructs the implementation class. `bignumber` on a string constructs that value directly, so the compat string syntax stays on the constructor.

### Fixed

- **Constructor reflection matches mathjs 15.3.0 (Refs #1855, Refs #2432):** named `DenseMatrix` and `SparseMatrix` instances use that constructor's `.prototype`, including after clone, arithmetic, and JSON. `new DenseMatrix(2, 2)` throws `Invalid datatype`, and a subclass instance keeps the subclass prototype. Sparse own keys follow mathjs assignment order (array construction versus CSC, clone, and JSON). `Object.getOwnPropertyNames(unit('5 cm'))` omits `cycles` and `_exactSI`.

### Added

- **compat public type names (Refs #1855, Refs #2484):** the 23 type names mathjs 15.3.0 exports and compat omitted are importable from `@danielsimonjr/mathts-compat`. `MathJsChain` is the chain type `chain()` returns, so `chain(1).add(2).done()` type-checks. `FormatOptions`, `CreateUnitOptions`, `UnitComponent`, `MathJSON`, `FractionDefinition`, `Distribution`, `FactoryFunction`, and `FactoryFunctionMap` match the mathjs 15.3.0 consumer shapes (with `unknown` where mathjs writes `any`). `MatrixCtor` is the named compat `Matrix` constructor. Native core and functions types those packages already use are unchanged. `MathJsInstance` stays an interface. `MathJsStatic` is that interface.

### Performance

- **functions**: Computed never-returned cells in rounded `stirlingS2` (`fillCompactBig`) directly on base-10^7 words in `CompactBigNumberTable` without allocating transient `BigNumber` instances, reducing `S(599, 499)` at precision 64 from ~5.9 s / +533 MB RSS to ~124 ms / +22 MB RSS while preserving MathJS object identity and `.d` mutation semantics (Refs #2641, Refs #1855).

### Documented

- **Challenge the mathjs 15.3.0 baseline and #1855 plan (#1855, #2686):** recorded the four-term identity that reconciles 6,502 pinned-manifest passes with 6,489 full-tree passes, the stale WP3 reflection claims, and the shim ports missing from the WP7 table, with repro scripts under `compat/docs/baseline/challenge/`.

### Documented

- **MathJS 15.3.0 baseline and #1855 plan:** recorded the pinned oracle, the full unit-test tree, parity suites, and the ordered work packages under `compat/docs/baseline/`. No runtime behavior change.

- **`@danielsimonjr/mathts-functions` shared infrastructure layer (Refs #2682, Refs #1855):** moved the five shared infrastructure modules (`scope`, `matrix-bridge`, `sparse-adapter`, `typed-bridge`, and `config`) into `functions/src/shared/` with pure `git mv` and import path rewrites, lowering `typedImportsFactories` violations from 25 to 2 and `factoriesImportsTyped` from 10 to 9 with zero `sharedImportsLayer` violations.

- Added `functions/ARCHITECTURE.md` recording the accepted layer model (`typed/`, `factories/`, `native/`, `support/`, `shared/`) and boundary rules for `@danielsimonjr/mathts-functions` (Refs #2682, Refs #1855).
- Added `tools/test/functions-layers.mjs`, its `node:test` suite (`tools/test/functions-layers.test.mjs`), and the committed baseline (`docs/Architecture/functions-layers-baseline.json`) in baseline mode.

- Move `factory_*` functions and `factory_compatBridge` from the `@danielsimonjr/mathts-functions` root barrel to the `@danielsimonjr/mathts-functions/internal/factories` subpath and update `@danielsimonjr/mathts-compat` and test imports accordingly. (Refs #2682, Refs #1855)

- compat: route non-default exponent bounds and large integer exponents near 1 in `compatDecimalPow` through native `nativeRationalPower` and `nativeDecimalPow` instead of falling back to `Decimal.prototype.pow` (Refs #2416, Refs #1855).

- Route compat BigNumber inverse trig (`asinh`, `acosh`, `acot`, `asec`, `acsc`, `acoth`, `asech`, `acsch`) through the native inverse trig kernel (`nativeInverseTrig`) with pinned `mathjs` 15.3.0 parity (Refs #2416, Refs #1855).

- `compat`: evaluate finite BigNumber `sinh`, `cosh`, `tanh`, `coth`, `sech`, and `csch` through native MathTS BigNumber hyperbolic kernels inside proven precision and margin bounds (Refs #2416, Refs #1855).

### Changed

- **compat: finite BigNumber `sin`, `cos`, `tan`, `cot`, `sec`, and `csc` run natively (#2416):** `compat/src/native-decimal-trig.ts` adds `nativeForwardCircularTrig` using `NativeBigNumber` at `pr + 25 + max(0, order)` working digits with boundary-margin checking (`1e-4` ulp), and `compat/src/compat-bignumber-trig.ts` routes `sin`, `cos`, `tan` and their instance-owned reciprocals `cot`, `sec`, `csc` through the native path under default exponent bounds while preserving decimal.js fallback near rounding boundaries, poles/zeros, or above the pi-table precision limit (`max(0, order) + pr <= 980`).

### Fixed

- `@danielsimonjr/mathts-compat`: Matched mathjs 15.3.0 behavior across BigNumber methods (`toNumber`, `toFixed`, `toExponential`, `toPrecision`, `abs`, `neg`, `mod`, `toDP`, `toSD`, `toNearest`, `dividedToIntegerBy`, `sqrt`, `cmp`/`eq`/`lt`/`lte`/`gt`/`gte`, `isZero`, `exp`, `ln`, `log`, `pow`, `toFraction`, and their aliases) when the leading coefficient word is deleted (`delete x.d[0]`), while keeping valid arithmetic on native kernels (Refs #2410, Refs #1855).

### Changed

- **Claude Code project settings:** `.claude/settings.json` sets the `Terse` output style (`.claude/output-styles/terse.md`) as the repo default; `.gitignore` now ignores `.claude/*` except those two files.

### Changed

- **CI non-code track:** a pull request that changes only Markdown or inert repository metadata (`.claude/`, `.vscode/`, `.gitignore`, `.gitattributes`, `.editorconfig`, `.dropboxignore`, `LICENSE*`, `CODEOWNERS`) skips the build, typecheck, test, coverage, browser and benchmark steps (Detect changes output `non_code`, which replaces `docs_only` in every gate). The documentation gates run on Test (22.x) only when a test-read Markdown file changed (`docs_gates`); a changelog fragment or changeset alone no longer triggers them.

### Documented

- **The whole mathjs 15.3.0 unit suite runs against compat (test tooling, no product change):** `compat/scripts/run-mathjs-unit-suite.mjs` runs every `test/unit-tests/**/*.test.js` file of a mathjs v15.3.0 checkout against the built compat, one mocha process per file with a per-file time limit, and writes per file the tally, every failure, a crash at import with its reason, or a timeout. `mathjs-unit-oracle-loader.mjs` now redirects every public mathjs `src/` module that those tests import, gives a mathjs-internal helper a stand-in (or a function that throws a "not applicable" mark, so that the rest of the file still runs), and refuses the modules with no public export; a test file that imports one of those is recorded as not applicable, with the import. A stand-in module exports only the listed names.

### Changed

- `@danielsimonjr/mathts-compat`: the native BigNumber power path for exponent ±0.5 now covers every terminating-decimal exponent M/D in lowest terms with root degree D ≤ 25 (degree 100 measured slower than Decimal.js) (for example 0.25, 1.5, -0.75, 0.2, 3.125). It rounds the exact integer D-th root, at default exponent bounds and precision up to 991, whenever the five rounding digits are at least ten units from a rounding boundary. Exact roots, near-boundary cases and inputs past the size limits keep the Decimal.js path (#2416).

### Changed

- **compat: finite BigNumber `atan`, `asin`, `acos` and `atanh` run natively (#2416):** `compat/src/native-decimal-trig.ts` repeats the decimal.js chain of each function with exact bigint steps (every truncated `times`, `minus`, `sqrt`, `plus` and `div`) and computes only `atan` and `ln` with the native BigNumber, 25 digits beyond the step. A step that rounds such a value is taken only when its discarded digits are at least 1e-4 ulp from every rounding boundary; otherwise, and for custom exponent bounds, operand precision outside the measured band (atan 21-1000, asin/acos 1-1000, atanh 100-900), more than 2000 argument digits or |exponent| above 1000, decimal.js still runs. Results equal mathjs 15.3.0 in all nine rounding modes, with the operand constructor's precision and rounding. Per call against mathjs, asin/acos take 0.6-0.95x the time at precision 16 and 0.03-0.4x from 64 to 1000; atan 0.1-0.3x at 64 and 0.004-0.04x at 1000; atanh 0.65x at 200 and 0.3-0.4x at 500.
- **compat: BigNumber `asin` of a tiny argument no longer takes the `x ± ulp` shortcut**, which differed from mathjs in directed rounding modes (found by the random oracle at precision 66, ROUND_FLOOR): decimal.js doubles an arctangent truncated at precision + 6 digits. The native chain above repeats it.

### Changed

- `@danielsimonjr/mathts-compat`: inexact BigNumber powers with exponent 0.5 or -0.5 (default exponent bounds, precision up to 991) now round the exact native integer root instead of calling Decimal.js `exp(y·ln x)`, whenever the five rounding digits are at least ten units from a rounding boundary. Exact roots and near-boundary cases keep the previous path (#2416).

### Changed

- **Native BigNumber powers with decimal exponents in compat (#2416):** `pow` of a positive BigNumber base and a non-integer exponent that the exact-root path does not take (reduced denominator above 25, such as `0.37`, `-0.01` or `-13.123457`) now evaluates `exp(y ln x)` natively in BigInt fixed point to at least precision + 19 digits, through precision 991 and the default exponent bounds. It declines, and keeps the Decimal.js path, when the five rounding digits lie within ten units of a rounding boundary or the result order exceeds 1e15 decades, so every result equals mathjs 15.3.0 (0 mismatches in 22,000 random cases over precisions 1-991 and rounding modes 0-8). Measured about 2x faster than Decimal's `pow` per call at precision 1, 12x at 64 and over 100x from precision 600 to 991.

### Changed

- **compat `BigNumber.sum` computes wide alignments natively (#2416):** `sumDecimal` now reproduces the alignment of decimal.js `P.plus` / `P.minus` with exact bigint coefficients: when the base-1e7 word exponents differ by more than `max(ceil(precision / 7), L) + 1` (`+ 2` for opposite signs), the smaller operand keeps only its leading word. Sums with such gaps, with decimal literals beyond custom `minE`/`maxE`, with zero literals of any form, and with exponents up to 9e15 no longer call decimal.js. Results are unchanged against mathjs 15.3.0 (240,000 random sums, 0 mismatches), and the sum measured 1.1 to 25 times faster than before.
- **compat `BigNumber.sum` matches mathjs for radix literals (#2416):** a nonzero `0x`/`0b`/`0o` literal after the first term makes decimal.js round every later step (`parseOther` resets its `external` flag), and a first radix literal takes no exponent bounds. Such sums now go to decimal.js; before, `BigNumber.clone({ precision: 1, rounding: 4 }).sum(1, '0x4', '0.5', '0.5')` gave `6` where mathjs gives `7`.
- Sums whose aligned coefficient is wider than 700 digits, decimal literals with an exponent beyond 9e15, and objects that are not MathTS BigNumbers still use decimal.js: past 700 digits decimal.js was faster.

---
'@danielsimonjr/mathts-compat': patch
---

Add 101 positive pinned overload witnesses for matrix operations and geometry functions (`rotationMatrix`, `rotate`, `kron`, `cross`, `dot`, `trace`, `det`, `inv`, `pinv`, `norm`, `distance`, `intersect`, `diff`, `cumsum`) in `named-instance-pool.test.ts`.

### Tests

- Add 83 positive pinned overload witnesses for the statistics family (`quantileSeq`, `std`, `variance`, `median`, `prod`, `mean`, `max`, `min`, `sum`, `mad`, `mode`, `corr`, `count`, `kldivergence`) in `compat/tests/parity/named-statistics-overload-witnesses.json` (Refs #1855).

### Tests

- Added 114 positive pinned overload witnesses for predicates, complex/fraction parts, `nullish`, `typeOf`, and `clone` in `compat/tests/parity/named-predicates-complex-overload-witnesses.json` (Refs #1855).

### Changed

- Use native BigNumber arithmetic for tiny finite `sin`, `tanh`, `asin`, `atan`, and `asinh` inputs in the proven interval across all rounding modes (#2416).

### Fixed

- Fixed `createCompatDiag` in `@danielsimonjr/mathts-compat` to inspect only the input vector/matrix (`args[0]`) rather than the diagonal offset `k` when deciding whether to promote structural zeros to `BigNumber`.

### Tests

- Added 129 positive pinned overload witnesses for matrix construction and manipulation functions (`range`, `identity`, `diag`, `matrix`, `sparse`, `ones`, `zeros`, `size`, `subset`, `reshape`, `squeeze`, `flatten`, `concat`, `transpose`, `ctranspose`, `matrixFromFunction`, `matrixFromColumns`, `matrixFromRows`, `getMatrixDataType`) in `compat/tests/parity/named-matrix-construct-overload-witnesses.json` (Refs #1855).

### Added

- Added parity tests for 147 MathJS logical and trigonometric (`and`, `or`, `xor`, `not`, `atan2`, trig, inverse trig, hyperbolic, and inverse hyperbolic) overloads through the named and default MathTS compat bindings (#1855).

### Fixed

- **`@danielsimonjr/mathts-compat` `log1p` BigNumber precision and ownership (#2620):** Added `log1p` to `DECIMAL_JS_OPERAND_NAMES` so cross-instance `BigNumber` calls (`log1p(x)` and `log1p(x, base)`) preserve operand constructor precision and ownership, and guarded `x.log1p()` in `functions/src/arithmetic/log1p.ts` with `x.plus(1).ln()` for `decimal.js` `Decimal` operands that do not define `.log1p()`.

### Compatibility

- Fix `lup(DenseMatrix)` and `lup(SparseMatrix)` to expose a `toString` method named `toString` (matching MathJS 15.3.0), and add 64 positive pinned overload witnesses across `lusolve`, `lsolve`, `lsolveAll`, `usolve`, `usolveAll`, `sylvester`, `lyap`, `eigs`, `lup`, `qr`, `slu`, `schur`, `sqrtm`, and `expm`.

### Fixed

- Match MathJS BigNumber arithmetic for multiword leading coefficient holes with scalar, non-finite, and out-of-range cross-clone operands, and add exhaustive signed-zero parity coverage across precisions 1-64 and all rounding modes.

- fix(compat): preserve permanent lazy accessor descriptors on `create(all)` instances and keep V8 fast-mode properties across `math.import(...)` (#2497)

### Fixed

- Matched pinned MathJS 15.3.0 own-property descriptors on configured `create(all)` instances and the default export for all 43 `is*` type-check predicates (writable data properties) and `E`, `PI`, and the 51 physical constants (permanent lazy accessors) (#2497).

### Fixed

- Infer matrix storage for `min` and `max` on a positive literal axis, and add multi-dimensional array and `MathCollection` overloads while preserving scalar/undefined possibilities for axis zero and dynamic axes (#2484).

### Added

- Added parity tests for 129 MathJS conversion, unit, formatting, and radix (`number`, `fraction`, `bigint`, `bignumber`, `complex`, `boolean`, `string`, `unit`, `createUnit`, `splitUnit`, `to`, `toBest`, `format`, `print`, `hex`, `oct`, `bin`) overloads through the named and default MathTS compat bindings (#1855).

- compat: add 44 pinned positive overload witnesses for combinatorics and special functions (`factorial`, `gamma`, `lgamma`, `erf`, `zeta`, `bernoulli`, `stirlingS2`, `bellNumbers`, `catalan`, `composition`, `multinomial`, `permutations`, `setMultiplicity`) comparing named exports, `compat.default`, and MathJS 15.3.0.

### Added

- Added parity tests for 130 MathJS binary arithmetic, scalar arithmetic, `equalScalar`, and `hypot` overloads through the named and default MathTS compat bindings (#1855).

### Changed

- Replace the outer `as CompatVariance` and `as CompatStd` type assertions in `compat/src/shims.ts` with overload-typed wrapper factories (`createCompatVariance`, `createCompatStd`) in `compat/src/compat-dispersion-types.ts` that preserve typed-function metadata (#2484).

### Changed

- Remove all remaining `as X` / `as unknown as` type assertions in `compat/src/shims.ts` (complex, trig/inverse-trig, unary fraction predicates, complex projections, matrix helpers, `identity`/`zeros`/`ones`, `size`, and `isDecimalJsInstance`) using overload-typed wrappers, `withTypedSurface`, `Reflect.apply`, and runtime type guards (#2484).

### Changed

- Replace `fraction`, `matrix`, and `sparse` type assertions in `compat/src/shims.ts`, `compat/src/mathjs-compat-fraction.ts`, and `compat/src/compat-matrix-factory.ts` with overload-typed factories, `Reflect.apply`, and widened `unknown[]` sparse input sanitization (#2484).

### Changed

- Replace `as CompatExtremum`, `as CompatSum`, and redundant `as PublicMean` type assertions in `compat/src/shims.ts` with overload-typed wrapper factories that preserve typed-function metadata, and remove inner type assertions in `std` (#2484).

### Fixed

- Link the named `ImmutableDenseMatrix.prototype` to the named `DenseMatrix` owned boxed prototype so `ImmutableDenseMatrix.prototype.constructor === DenseMatrix`, `instanceof DenseMatrix` succeeds for named immutable matrices, `Index` dimensions, and revived values, and named `DenseMatrix` subclasses preserve boxed string-array storage alongside native numeric storage (#2432).

### Changed

- Extend native BigNumber integer-power saturation beyond powers of ten while preserving exact parity and receiver limits (#2416).

### Fixed

- Numeric vector callbacks in `map`, `filter`, and `forEach` now infer the element, index, and input array types.

### Fixed

- Preserve MathJS component lists when formatting and serializing products and quotients of compound units (#2478).

### Fixed

- TypeScript preserves vector, grid and matrix storage for `unit` conversions. Matrix entries account for the numeric zeros supplied by sparse storage.

### Fixed

The compatibility unit function now applies MathJS bigint conversion and safe integer limits to entries in arrays and matrices.

### Fixed

- Match MathJS's elementwise mapping hint when a compatibility function rejects a single Array or Matrix argument (#1850).

### Fixed

Unary logarithms of BigNumbers from another compatibility instance now use the operand's precision.

### Changed

- Resolve tiny finite BigNumber hyperbolic cosines in the receiver class for downward and nearest rounding modes (#2416).

### Fixed

- TypeScript consumers can evaluate a derivative directly and retain expression node types when substituting scoped symbols.

### Fixed

- TypeScript consumers can parse and resolve scalar and list expressions in fluent chains and retain their node types.

### Changed

- Accumulate BigNumber sums natively when the decimal word gap fits the constructor precision, including across cancellation (#2416).

### Fixed

- Expose the MathJS signature order for compatibility calls to `stirlingS2` and `toBest`.

### Fixed

- Assigning a new `simplify.rules` array changes the default rules on the named function and on individual instances (#2550).

### Changed

- Reuse native unscaled determinant arithmetic in the MathJS shim (#1855).

### Changed

- Share the native RK23 and RK45 coefficient tables with the MathJS shim (#1855).

### Changed

- Reuse native pairwise distance traversal in the MathJS shim (#1855).

### Changed

- Share the native permutation kernel with the MathJS-compatible LU solver (#1855).

### Changed

- Reuse the native rank-factorization fallback in the MathJS pseudoinverse shim (#1855).

### Fixed

- Match MathJS dense scalar multiplication and division of matrices with holes in their backing arrays by reusing native traversal (#1855).

### Changed

- Run the MathJS documentation parity configurations in separate CI test shards.

### Fixed

- Decimals created by a selected compatibility factory point back to that instance's BigNumber constructor. (#1852)

### Changed

- Run native base-versus-head benchmarks when a pull request can affect the native packages. Compatibility source changes still run the shim performance checks.

### Fixed

- TypeScript infers numeric `atan2` results, BigNumber `exp` results and the numeric type returned by `bernoulli` for each supported scalar input.

### Fixed

- TypeScript flags calls to `cbrt`, `cube`, `exp` and `expm1` on compatibility chains holding numeric arrays or matrices.

### Fixed

- Chained `ones` and `zeros` preserve numeric element types when a scalar supplies the dimension. TypeScript flags additional dimension arguments.

### Fixed

- TypeScript consumers can use numeric precision arrays and matrices with scalar rounding functions and retain the result container type.

### Fixed

- TypeScript flags calls to `ceil`, `floor`, `fix` and `round` that supply collections for both the values and their decimal counts.

### Fixed

- Preserve a BigNumber quotient that rounds up in magnitude to the minimum allowed exponent (#2530).

### Fixed

- TypeScript now checks rotation matrix axes and storage formats and infers array or matrix results when the call selects a storage type.

### Fixed

- TypeScript consumers can annotate range expressions and parenthesized expressions while preserving their child types through cloning.

### Fixed

- TypeScript consumers can pass a complex value's polar coordinates directly to the complex factory.

### CI

- Run Node 22 functions tests on a separate runner for changed-tier pull requests that touch native functions, while preserving the required aggregate check.

### Changed

- CI now checks Bundler and NodeNext declarations against the same packed npm installation and runs the shared consumer probes once.

### Changed

- Store related help references as catalog indexes while preserving the public help text and order.

### Changed

- Reduce the compatibility bundle size by storing each embedded help entry name once.

### Changed

- Store repeated MathJS help categories once in the compatibility bundle.

### Fixed

- TypeScript consumers can annotate operator expressions with their symbol, function name, and ordered child types.

### Fixed

- Preserve BigNumber operand precision and rounding in named and configured exp and sqrt calls (#1855).

### Fixed

- Numeric addition in compatibility chains preserves the number return type through repeated calls and requires at least one additional operand.

### Fixed

- TypeScript consumers retain `Matrix<number>` when adding or subtracting two number matrices.

### Fixed

- TypeScript consumers can use `diff` on number vectors, arrays, and matrices with an optional number or BigNumber dimension.

- Evaluate integer BigNumber powers of 1 and -1 natively, preserving the sign for large odd exponents.

### Changed

- BigNumber sin, cos, tan, asin, acosh and atanh now use native MathTS at signed zero and infinity, preserving the operand’s constructor and MathJS zero signs.

### Changed

- Use native BigNumber arithmetic to round tiny hyperbolic sine values in the verified interval.

### Changed

- Route tiny BigNumber hyperbolic cosine values with upward rounding through native MathTS.

### Changed

- Use native BigNumber arithmetic to round tiny inverse hyperbolic tangent values in the verified interval.

### Changed

Compatibility BigNumber sums use native addition for NaN and infinity while preserving MathJS input order and finite overflow behavior (#2416).

### Changed

- Move sparse elementwise evaluation into the native matrix package and reuse it for the MathJS-compatible `atan2` shim.

### Changed

- Use native BigNumber division for bounded cotangent, secant, cosecant and their hyperbolic counterparts while preserving the operand's trig precision (#2416).

### Changed

- Reuse native ordered numeric reductions in the compatibility statistics adapter.

### Changed

- Use native BigNumber division for the reciprocal in six inverse trig and hyperbolic functions when the receiving constructor's precision and exponent limits fit the native operation (#2416).

### Changed

- Route BigNumber inverse hyperbolic domain boundaries and endpoints to native MathTS.

- Use native BigNumber addition for finite terms under custom Decimal exponent bounds, including sums that cancel after crossing a bound.

### Changed

Compatibility BigNumber sums use native arithmetic for exact zero literals while retaining the existing handling of nonzero literals that underflow (#2416).

Reuse native arithmetic for two- and three-dimensional point-to-line distance in the MathJS shim and preserve native overflow recovery.

Share ordered point-to-point distance arithmetic across MathTS and the MathJS shim while preserving native scaled number and BigNumber paths.

Share line-plane intersection arithmetic while preserving each package's treatment of parallel and coplanar lines.

Reuse the native 3D line intersection algorithm from the MathJS compatibility shim.

Resolve exact BigNumber powers with exponent 0.5 for one-word decimal fractions using the native integer root within the verified range.

Use the native integer root kernel for exact BigNumber powers with exponent 0.25 in the verified precision and exponent range.

### Changed

- Use native decimal accumulation for aligned finite JavaScript number operands that cross a MathJS BigNumber sum constructor's exponent bounds (#2416).

### Changed

- Delegate finite BigNumber domain checks for inverse trigonometric and hyperbolic functions to native comparisons.

### Fixed

- The named `SymbolNode.onUndefinedSymbol` callback now resolves missing names in expressions compiled before or after replacement (#2607).

### Fixed

Named DenseMatrix and SparseMatrix constructors now distinguish their own boxed results from matrices created by other compatibility instances during instanceof checks.

### Changed

- Compatibility tests now compare 120 successful named and default API calls with pinned MathJS 15.3.0 documentation examples (#1855).

### Changed

- Extend MathJS oracle coverage for named intersection, aggregate, and set overloads.

### Fixed

- Preserve the named BigNumber constructor on arithmetic results from the lazy named runtime.

### Changed

- Compare successful named apply and kldivergence calls with the pinned MathJS oracle.

### Fixed

- TypeScript infers vector and grid results for numeric array multiplication and preserves matrix storage when a matrix multiplies a grid.

### Fixed

- TypeScript flags zero- and one-argument calls to `multiply` while preserving scalar, matrix and variadic overloads.

### Fixed

- TypeScript consumers can use unit and mixed numeric medians and infer the element type of modal values from array and variadic samples.

### Fixed

A subclass of the compatibility Matrix constructor now recognizes its own instances and descendants during instanceof checks.

### Fixed

- TypeScript consumers can retain matrix element types when extracting rows and columns, infer generated numeric array dimensions, and distinguish matrix-only assembly from mixed array and matrix assembly.

### Changed

- Run the pinned MathJS compatibility manifests on pull requests that change runtime or oracle inputs.

### Changed

- Exercise named MathJS compatibility exports in existing pinned arithmetic oracle cases.

### Added

- Export the MathType union for scalars, units, and numeric collections.

### Fixed

- Match MathJS BigNumber display and JSON for a deleted leading coefficient word with a valid remaining tail (partial #2410).

### Fixed

- Defer configured format factory replacements and use the current replacement in compiled expressions.

### Fixed

- Preserve the independent BigNumber coefficient copy when significant-digit rounding retains a missing leading word and its intact tail (partial #2410).

### Fixed

- TypeScript consumers can refer to declared compatibility instance members through MathJsFunctionName.

### Fixed

- TypeScript consumers can import `Index` as a type and assign results from named and configured `index()` calls.

### Fixed

- TypeScript consumers retain the result type of `gcd` for multiple BigNumbers, multiple number matrices in a list, or separate two-dimensional number arrays.

### Changed

- Store never-returned rounded `stirlingS2` BigNumber cache cells in compact typed arrays (`CompactBigNumberTable`) and materialize/retain live `BigNumber` instances only when returned to a caller, preserving MathJS object identity and `.d` mutation visibility while reducing `S(599, 499)` @ precision 64 `heapUsed` delta from +269 MB to +12 MB.

### Fixed

Fresh compatibility BigNumbers expose the same four own properties as MathJS, including on values created by cloned constructors (#1852).

### Changed

- Resolve out-of-range positive BigNumber fractional powers through native constructors when the reference takes its early exponent-bound branch (#2416).

### Fixed

- TypeScript consumers get bigint scalar, array, and matrix results from `num` and `den`.

### Fixed

Fraction JSON methods expose the same function names as MathJS 15.3.0.

### Fixed

- TypeScript consumers can annotate Fraction instances, build matrices of fractions, and infer the result of scalar fraction conversions.

### Changed

- Resolve extreme integer powers of exact powers of ten with native BigNumbers, preserving constructor bounds and signed overflow (#2416).

### Fixed

- TypeScript consumers retain scalar types through min and max and receive an array when reducing a two-dimensional array along an axis.

### Fixed

- TypeScript consumers can use ConstantNode and SymbolNode as instance annotations and retain the constant value type when cloning.

### Fixed

- TypeScript allows `onUndefinedSymbol` and `onUndefinedFunction` callbacks to return values used during evaluation.

### Fixed

- Named and configured `clone` calls retain expression node types, including the value type of a cloned constant.

### Changed

- Use native exact square roots and terminating reciprocal roots for positive single-word integer BigNumber squares at verified precisions through 64 digits (#2416).

### Fixed

- Keep BigNumber under classes in the generated API index when its methods are inherited.

### Fixed

The named typed registry now uses MathJS bigint conversion precedence when constructing a unit function with named dependencies.

### Fixed

Direct DenseMatrix and SparseMatrix compatibility factories now build their public prototypes with the injected Matrix constructor and expose the corresponding MathJS methods.

### Fixed

- TypeScript consumers can read LU, QR, and Schur factors and LU row permutations from named and configured calls.

### Changed

- Extend native BigNumber sum through the extra word that Decimal retains when subtracting magnitudes (#2416).

### Fixed

- Preserve writable MathJS dispatch metadata on configured random functions.

### Fixed

- TypeScript consumers can pass concatenated arrays to statistics functions and retain matrix results when mixing arrays with matrices.

### Fixed

- Access, assignment, block, conditional, function assignment, index and object expression constructors preserve child types. Their public predicates narrow unknown values to the corresponding node type.

### Fixed

Expose MathJS-compatible typed signatures on the named and instance zeta functions.

Allow assignment to the public signatures property on named and configured MathJS compatibility functions while preserving typed dispatch.

### Fixed

- Expose MathJS typed signatures for native-backed `matrixFromRows` and `matrixFromColumns` while preserving array and matrix result storage.

### Tests

- Compare variadic arithmetic, statistics, and concatenation across MathTS compatibility exports and MathJS.

### Fixed

- Match MathJS Unit own enumerable fields across construction, parsing, cloning, and conversion.

### Fixed

- Reflect the public Unit static properties in MathJS order and preserve validator overrides.

### Fixed

- Match the enumerable members and order of the MathJS Unit prototype.

### Fixed

- Preserve the named Unit constructor on constructed, computed, and revived values.

Allow the untagged Unit.fromJSON payload supported by the compatibility runtime in TypeScript.

### Changed

- Reuse the default-instance compatibility dispatcher for named unit construction and registration.

### Fixed

- Honor replacement callbacks on the named FunctionNode during evaluation and match MathJS default callback metadata.

### Fixed

- Match MathJS function arity for dispatchers built by compatibility typed registries and for direct Parser classes.

### Changed

- Reuse the MathJS type-registration order between symbolic and typed-function diagnostics.

### Fixed

- BigNumber atan2 preserves the direction of the small-angle correction near the positive x-axis at high precision (#2416, #1855).

### Fixed

- Expose MathJS text comparison signatures on complete compatibility instances.
- Expose the full instance's typed random signatures using its seeded random source.

### Fixed

- Export `SimplifyRule` and the deprecated `MathNodeCommon` alias. Declare `simplify.rules` as a required writable array (#2484).

### Fixed

- Compatibility `sum` declares scalar and array results for common homogeneous inputs, including BigNumber axis operands (#2484).

### Fixed

- Infer matrix storage for `sum`, `std`, and `variance` on a positive literal axis while preserving scalar/undefined possibilities for axis zero and dynamic axes (#2484).

### Fixed

- Match MathJS subset dimension and index errors across factory calls, direct signatures, and typed lookup.

### Fixed

- Include MathJS-compatible error data when the named `string` function receives extra arguments (#1850).

### Fixed

- Preserve per-instance `stirlingS2` BigNumber cache behavior above 10,000 cells (up to the 300,000-cell guard) across precision and `maxE` changes in `createRoundedStirlingS2` while keeping native exact `stirlingS2` unchanged.

### Fixed

- Expose the MathJS statistics signature tables for the named reductions and for instance quantile selection.

### Added

- Cover MathJS event, import, and transform behavior across compatibility default and full instances.

### Fixed

- Return numeric negative zero for a negative BigNumber that converts to binary64 negative zero in the MathJS-compatible square root (#2619).

### Fixed

- Match MathJS sparse variadic map results and empty-result JSON while keeping native sparse storage valid (#2358).

### Fixed

- Match MathJS sparse construction for inputs containing array-valued cells (#2479).

### Fixed

- Match MathJS sparse matrix datatype validation, Fraction and Complex entries, and nested JSON revival.

### Fixed

- Match MathJS Spa constructor reflection and empty accumulator JSON.

### Fixed

- Keep configured sort and compareNatural accessors stable through reads, assignment, configuration, and imports.

### Fixed

- The compatibility `solveODE` exposes the 16 MathJS 15.3.0 signatures. Mixed Array and Matrix inputs return times and states in the time span's container.

Declare sparse LU factors and their permutations for `slu`, including the null column permutation for natural ordering.

### Fixed

- Expose the native-backed MathJS size signatures for named exports and full instances.

### Fixed

- Match MathJS add, subtract, multiply, and divide with one deleted single-word coefficient and an intact operand.

### Fixed

- Expose MathJS-compatible `freqz` and `zpk2tf` signatures and match their dispatch, matrix results, and root handling using native MathTS signal functions.

### Fixed

- Direct `createFreqz` and `createZpk2tf` factories now expose the MathJS 15.3.0 signatures and use the supplied registry, arithmetic operations and constructors.

Share function metadata copying between compatibility wrappers to reduce the bundled shim.

### Fixed

- Expose native-backed MathJS signatures for identity, ones, and zeros with instance-scoped construction.

### Fixed

- Preserve exact BigNumber dimensions in selected and direct MathJS-compatible reshape factories (#1855).

### Fixed

- Report the MathJS error for selected median absolute deviation on empty compatibility matrices (#2488).

### Fixed

- Match MathJS error behavior for direct and selected inverse, lower-triangular solve, and matrix square-root factories while preserving exceptions from caller-supplied dependencies.

### Fixed

- Match MathJS prototype ownership for direct and selected ImmutableDenseMatrix factories and their mutable DenseMatrix results (#2432).

### Fixed

- User factories in selected compatibility instances return their function products by identity while built-in factories retain instance configuration (#2497).

### Fixed

- Match MathJS factorial signatures and direct error behavior in selected-factory compatibility instances.

### Fixed

- Match MathJS determinant overflow and empty matrix behavior in selected imports (#2517).

### Fixed

- Match the immediate matrix prototype on scoped and factory DenseMatrix and SparseMatrix results.

### Added

- Added parity tests for 90 MathJS rounding overloads, comparing successful results through the named and default MathTS compat bindings (#1855).

### Fixed

- Direct `createRightLogShift` now exposes MathJS 15.3.0 signature order and reports matching typed errors for unsupported BigNumber operands, including array elements (#1855).

Narrow a compatibility ResultSet to its array-valued entries and valueOf method in TypeScript.

### Fixed

Compatibility evaluation, compilation and JSON revival now return values owned by each instance's public `ResultSet` constructor.

### Fixed

- Expose the MathJS reshape signature table and use the existing compatibility dimension checks.

### Fixed

- Match MathJS dimension error classes and fields on direct reshape signatures in named and factory-created functions.

Match MathJS `signatures` property descriptors on all 240 named typed exports (`arg`, `bin`, `compile`, `evaluate`, `freqz`, `help`, `hex`, `matrix`, `oct`, `parser`, `subset`, `zpk2tf`).

### Fixed

- Expose the MathJS signature keys and direct calls for `larger`, `largerEq`, `smaller`, `smallerEq`, and `unequal` through named exports and instances.

### Added

- Added parity tests for 108 MathJS relational overload signatures across `compare`, `compareText`, `equal`, `unequal`, `larger`, `largerEq`, `smaller`, and `smallerEq` through the named and default MathTS compat bindings (#1855).

### Changed

- BigNumber powers of negative bases and positive one with fractional exponents now use native MathTS power when MathJS selects real-valued dispatch (#2416, #1855).

### Fixed

- Match MathJS Range constructor ownership and enumerable properties through compatibility entry points.

### Fixed

- Expose the MathJS BigNumber word-size signatures for bin, oct, and hex.

### Fixed

- Restore float typed-array quantiles while preserving MathJS array selection and signature metadata.

### Fixed

- Compatibility `quantileSeq` distinguishes scalar probabilities from integer quantile counts in its result types (#2484).

### Added

- Export the augmentable `MathJsInstance` interface and the `ConfigOptions` type from the compatibility package (#2484).

### Fixed

- Match MathJS public factory product descriptors and missing-dependency errors while preserving exceptions thrown by custom builders.

### Added

- Compare named and full-instance compatibility constructors with MathJS construction semantics.

### Fixed

- BigNumber powers return one when the base constructor underflows a fractional exponent to signed zero (#2416).

### Fixed

- Preserve MathJS terminal power results when a fractional BigNumber exponent overflows in the base constructor (#2416).

Declare the real and complex results of the compatibility `polynomialRoot` function for named and instance calls.

### Changed

- Verify 41 more arithmetic overloads through named and default compatibility exports in the existing pinned MathJS test runs.

### Fixed

- Match MathJS partition mutations and comparator call order in the compatibility selector.

### Fixed

- Expose the MathJS nullary parser signature with a fresh compatibility scope.

### Fixed

Direct named, instance, and selected `parse` signatures now throw MathJS-compatible `SyntaxError` objects with the original character position.

### Fixed

Register the compatibility parser's string-to-Node conversion when a parser-dependent factory first loads. Direct `createParse` calls now preserve an existing conversion and report the MathJS duplicate-registration error.

### Changed

- Pack repeated words in the generated help catalog while preserving all text, field order, and aliases.

### Fixed

- Preserve the MathJS sign of zero in named and selected median and quantile calls.

### Fixed

- Preserve BigNumber dimension conversion and reuse in MathJS-compatible `ones` and `zeros` (#2598).

### Fixed

- Match the enumerable numeric type markers and JSON methods on BigNumber and Fraction prototypes.
- Expose the public Complex static properties in MathJS order.

### Changed

- Verify MathJS numeric and matrix boundary behavior on the named exports and all six number and matrix configurations.

### Fixed

- Expose the MathJS number conversion signature table through named exports and compatibility instances.

### Changed

- Unary BigNumber trigonometric functions now construct NaN results directly. Hyperbolic sine, cosine, tangent and inverse sine use native MathTS kernels at signed zero and infinity, preserving MathJS result ownership (#2416, #1855).

### Changed

- Use native BigNumber arithmetic for tiny finite `tan` inputs in the proven interval across all rounding modes (#2416).

### Changed

- Use native BigNumber arithmetic for tiny finite `cos` inputs in the proven interval across all rounding modes (#2416).

### Fixed

- Translate compatibility instance solver errors while preserving exceptions from residual callbacks (#1843).

### Fixed

- Match MathJS BigNumber power behavior on signed zero, NaN, and infinity through native-backed construction.

### Fixed

- Use the native compatibility mode factory for MathJS calls and expose its direct signatures.

### Fixed

- Use native median absolute deviation and expose its MathJS signatures and diagnostics.

### Changed

- Share the native Kronecker product kernel with the MathJS compatibility package.

### Changed

- The compatibility shim now uses native BigNumber arithmetic to compare hyperbolic arguments against the cutoff of 100000, preserving Decimal exponent bounds and edited coefficient fields (#2416).

### Changed

- Reuse the native dot product traversal in the MathJS compatibility package.

Keep signed numeric zeros and exact zero literals on the native BigNumber sum path under custom exponent bounds.

Handle explicit infinity and NaN terms with native BigNumber arithmetic under custom exponent bounds.

### Changed

- Use native BigNumber classification for compatibility `atan2` signed zero and NaN at every precision.

### Changed

- Derive the MathJS BigNumber atan2 whole-pi precision boundary from native MathTS.

### Fixed

- Expose MathJS sparse row-swap and column-iteration helpers on the named SparseMatrix constructor.

### Changed

- Compare successful named `mapSlices`, `squeeze`, and `createUnit` calls directly with pinned MathJS (#1855).

Match MathJS property descriptors for signature tables on named forwarding functions.

### Changed

- Verify 448 declared MathJS overloads through both named and default compatibility exports using pinned successful arguments.

### Tests

- Compare the shim's 48 typed constants and 308 named documentation entries with MathJS 15.3.0.

### Fixed

- Match the named ImmutableDenseMatrix result prototype during construction, cloning, and JSON revival.

### Fixed

- Preserve named Help and Parser constructor ownership, Parser subclassing, and Parser's static revival descriptor.

### Added

- Compare named and default factory and random function calls with MathJS using a custom factory and deterministic random inputs.

### Fixed

- Expose the named DenseMatrix row-swap static using the native row-swap helper.

### Fixed

- Match MathJS named AST superclass and static reflection, including on classes protected by `preventExtensions`, `seal`, or `freeze`.

### Fixed

- Preserve named AST constructor identity on constructed, parsed, cloned, and revived MathJS-compatible nodes.

### Fixed

- Compatibility Complex constructors and factories now declare writable real and imaginary components, matching the runtime (#2484).

### Fixed

- Report the MathJS second-argument types when a collection is passed alone to `atan2`, `matrixFromFunction`, `row`, or `column` (#1850).

### Fixed

Preserve the public `Index` constructor name in minified compatibility builds so `typeOf(index(...))` returns `Index` (#2392).

### Fixed

- Compatibility `mean` preserves decimal and unit result types and reflects axis reduction for common array shapes (#2484).

### Fixed

- Infer matrix storage for `mean` on a positive literal axis and preserve the scalar-or-matrix result for dynamic axes (#2484).

### Fixed

- Preserve the receiving instance's matrix class during static dense and sparse JSON revival (#2389).

### Fixed

- Expose MathJS matrix constructor signatures with storage-preserving copies and instance-scoped sparse tolerances.

### Fixed

- Match MathJS dense and sparse matrix result constructors across compatibility instances, including clones and mixed-storage addition (#2383).

### Fixed

- Match MathJS errors for ragged dense matrix input across compatibility exports and factory signatures.

### Fixed

- Expose all MathJS `map` signatures, with native broadcasting, matrix results, and callback handling for jagged arrays.

### Fixed

- Match configured instance accessors for true, false, null, and version.

### Fixed

- Match BigNumber significant-digit rounding when it cuts the intact tail of a missing leading word.

Use native decimal rounding for BigNumber arithmetic with signed zero and a missing leading coefficient word.

### Fixed

- Match MathJS BigNumber arithmetic when an intact finite receiver operates on a right BigNumber with one missing leading coefficient.

### Fixed

- Match MathJS signed-zero products when a BigNumber has a missing leading coefficient and intact trailing words.

### Fixed

- Match MathJS BigNumber division by finite operands when the dividend has one missing leading coefficient.

### Fixed

- Match MathJS when adding or subtracting a nonzero BigNumber from a value with a deleted leading coefficient word.

### Fixed

- Resolve custom solver and signal factories when their expression bindings are first used.

### Fixed

- Preserve lazy factory imports and observe replacements from previously compiled expressions.

### Fixed

- Expose MathJS isPrime signatures through the native primality factory on named and instance calls.

### Added

- Added parity tests for 127 MathJS bitwise, shift, modular arithmetic, and integer-function overloads through the named and default MathTS compat bindings (#1855).

### Fixed

- Expose unit and createUnit signatures on full compatibility instances using their local unit registry.

### Fixed

- Expose the MathJS clone signature on complete compatibility instances and preserve the cloned matrix type.

### Fixed

- Preserve MathJS reflection and result ownership for the named compatibility Index constructor.

### Fixed

- Preserve boxed matrix ownership when an immutable matrix factory receives the named DenseMatrix constructor.

### Fixed

- Keep ImmutableDenseMatrix marker fields on the prototype when constructing through the MathJS compatibility API.

### Fixed

- Configured instances restore the original imaginary constant after a direct assignment and configuration change. Explicit imports remain in place (#2497).

### Changed

- Reduce the compatibility help catalog bundle size while preserving the pinned entries and aliases.

### Changed

- Pack help words as single two-byte UTF-8 tokens while preserving the pinned catalog and aliases.

### Fixed

Expose the typed help signature on the named export and preserve documentation lookup by function identity.

### Changed

- Pack recurring help text with printable codes while preserving every catalog entry and alias.

### Changed

- Pack additional recurring help words while preserving the pinned catalog, order, and aliases.

### Changed

- Compress the embedded help catalog while preserving its synchronous API, order, and aliases.

### Changed

- Reduce the bundled size of the generated MathJS help catalog with the same entries and metadata.

### Fixed

- Preserve MathJS heap and Spa constructor ownership through direct and selected compatibility factories.

### Added

- Export MathJS types for generic matrix collections, parsed expressions, compiled evaluation, parser scopes, and unit prefixes.

### Added

- Added parity tests for 149 MathJS gcd, lcm, unary, rounding, root, shift, bitwise, and text-comparison overloads through the named and default MathTS compat bindings (#1855).

### Fixed

- Match the MathJS 15.3.0 typed signatures for named and full-instance `gamma` and `lgamma`. Direct signature calls now return compatibility-owned Complex values and use the owning BigNumber precision for `gamma`.

### Fixed

- Preserve ImmutableDenseMatrix prototype ownership and mutable DenseMatrix results in full and default compatibility instances (#2432).

### Fixed

- Keep the shared Fraction constructor on constructed and revived values from configured instances.

### Fixed

- Respect the owning BigNumber precision and rounding mode for finite compatibility `atan2` results.

### Fixed

- Preserve the MathJS BigNumber atan2 precision error for finite left-half-plane angles.

### Fixed

- Match MathJS FibonacciHeap ownership and prototype descriptors for public heap and Spa instances.

### Fixed

- Match MathJS missing-dependency errors for directly invoked factories and preserve the order of the dependencies reported for partial scopes.

### Fixed

- Expose native-backed MathJS factorial signatures and preserve compatibility errors on direct signature calls.

### Fixed

- Report solver-owned convergence, singular matrix, and distribution-domain failures as plain errors on compatibility instances and preserve exceptions thrown by root-finding callbacks.

### Fixed

- Match the MathJS 15.3.0 default expression symbol scope while preserving explicit caller bindings (#1849).

### Fixed

- Compile Boolean inputs and evaluate Boolean entries in expression collections as MathJS does.

### Fixed

- Match MathJS arity diagnostics for one-argument Fraction `atan2` calls and matrix inputs to `freqz` and `zpk2tf` (#1850).

### Added

- Added parity tests for 86 MathJS exponential, logarithmic, root, and power overloads through the named and default MathTS compat bindings (#1855).

### Changed

- Use native integer roots for exact BigNumber decimal fractions raised to the power `0.25` when the result fits the receiving precision.

### Fixed

- Expose the MathJS evaluate signatures and preserve each overload’s scope behavior.

### Fixed

- Match MathJS's empty `fft` and `ifft` error messages on Node and Bun (#1850).

### Fixed

Compatibility eigs declarations omit eigenvectors when disabled and expose them when requested or enabled by default.

### Fixed

- Compatibility `std` and `variance` declare numeric, decimal, and unit results along with the shape of common array reductions (#2484).

### Fixed

- Use the MathJS-compatible solver for direct and selected `createSolveODE` calls.

### Fixed

- Apply the existing MathJS signature projection to the direct quantileSeq transform factory.

### Fixed

- Apply the MathJS singular-system policy to direct and selected LU and upper triangular solvers.

### Fixed

- Match MathJS typed signatures and invocation diagnostics on direct fraction, identity, ones, and zeros factory calls.

### Fixed

- Match MathJS typed signatures and metadata for directly constructed scalar, bitwise, product, special-function, and size functions.

### Added

- Cover return type, function name, arity, signature order, and named export identity for all 371 direct compatibility factories in tests against MathJS 15.3.0 (#2419).

### Fixed

- Match MathJS missing-dependency errors on direct calls to built-in compatibility factories such as `createAbs` and `createHypot`.

### Fixed

- Match MathJS typed signatures for functions created by calling `createCbrt` directly.

### Fixed

- Expose the MathJS diagonal signature table and retain instance-specific result handling.

### Changed

- Share repeated strings in the generated help catalog while preserving its entries, field order, and aliases.

### Fixed

- Preserve the display order of an edited BigNumber coefficient when adding or subtracting zero.

### Fixed

- Respect the operand and instance Decimal rounding settings in BigNumber trigonometry and non-integer powers.

Keep compatibility skip-budget checks accurate when coverage logs interleave Bun batch output.

### Fixed

- Expose the MathJS correlation signatures and preserve mixed array and matrix conversion.

Keep compatibility consumer fixtures in the shim-only benchmark tier so changes confined to compat avoid native performance comparisons.

### Fixed

- Compatibility Help, FibonacciHeap, and SparseMatrix constructors match MathJS document tags, enumerable heap storage, and single-number diagnostics. (#2364)

### Fixed

- Keep configured Unit construction, arithmetic, and revival on the instance's public constructor.

### Fixed

- Give each full compatibility instance its own Range and Index constructors and preserve ownership through cloning and JSON revival (#2432).

### Fixed

- Match MathJS numeric constant accessors across configuration changes, assignment, and import overrides.

### Fixed

- Use the native composition factory with MathJS-compatible signatures and implicit BigInt conversion in the shim.

### Fixed

Expose the MathJS constructor signatures on named and instance `complex`, including direct typed lookup, cloning Complex inputs and returning `Complex.ZERO` for the empty signature.

### Fixed

Compatibility Complex values now expose their public constructor and inherit the MathJS type marker, leaving `re` and `im` as their own enumerable properties.

### Fixed

- Match MathJS Complex prototype property order and descriptors using the existing native-backed methods.

### Fixed

- Expose native-backed MathJS compile signatures on named and full-instance calls.

### Fixed

Compatibility BigNumbers reflect edits to individual coefficient words even when the array has an overridden `every` method (#1855).

### Changed

- Keep the embedded help catalog compact in the compatibility entry point while preserving its contents and alias identity.

### Fixed

- Expose MathJS-compatible signatures for Bell, Catalan, and Stirling numbers through the native combinatorics factories.
- Match MathJS BigNumber rounding and cache behavior for the Stirling recurrence.

### Added

- Added parity tests that identify the MathJS overload used by seven collection operations and verify their results through the named and default MathTS compat bindings (#1855).

### Fixed

- Keep MathJS dispatcher arity across nested compatibility typed registries.

### Fixed

- Match MathJS chain signatures, arity errors, and value descriptors on named and full-instance calls.

### Fixed

- Expose Chain.createProxy for registering fluent methods on one compatibility constructor.

Reflect valid compatibility BigNumber coefficient, exponent, and sign edits in native arithmetic.

### Fixed

- Match terminating MathJS arithmetic when each BigNumber operand has a deleted single coefficient word.

### Fixed

- Preserve MathJS signed zero and constructor ownership in direct BigNumber trigonometric methods.

### Fixed

- Match the enumerable static member order of the MathJS BigNumber constructor.

### Fixed

- Keep BigNumber constructor ownership on values and clones while matching MathJS prototype reflection.

### Fixed

- Match the writable MathJS BigNumber precision property and keep it synchronized with instance configuration.

Support isolated compatibility BigNumber clones backed by native MathTS decimal operations.

Match named and instance BigNumber phase results and expose their typed conversion signatures.

### Fixed

Direct calls to `bernoulli.signatures` (`bigint`, `Fraction`, and `BigNumber`) now return values owned by the compatibility instance's `Fraction` and `BigNumber` constructors and isolate per-instance BigNumber caches.

### Fixed

- Expose MathJS-compatible `atan2` signature keys and configured direct calls through named exports and instances.

### Tests

- Compare function names, arities, and signature keys on both MathJS compatibility surfaces for all 240 typed MathJS 15.3.0 exports.

Expand the MathJS compatibility regression sweep to compare the keys and order of all public typed signature tables.

### Fixed

- Keep the public Matrix constructor on the compatibility interface prototype.

### Fixed

- Combine browser and WebGPU Linux dependency installation into one apt transaction in CI.

### Changed

- Run changed compat tests across separate Node 22 CI jobs while preserving test selection and the required aggregate check.

### Fixed

- Chained `num()` and `den()` calls preserve bigint scalar, array, and matrix result types in TypeScript.

### Fixed

- Chained filters on numeric vectors infer callback arguments and retain the vector element type across repeated filters.

### Changed

- Use native BigNumber addition for later decimal string operands that cross custom sum bounds and can still affect cancellation or rounding (#2416).

### Fixed

BigNumber logarithms with a BigNumber base now use each operand's precision before division across compatibility instances.

### Fixed

Unary BigNumber operations across named and configured compatibility instances now preserve the operand's BigNumber constructor ownership and working precision.

### Fixed

- Round native BigNumber quotients correctly when a nonzero remainder follows the last calculated guard digit (#2526).

### Fixed

- TypeScript consumers can use `ArrayNode` as a type, retain individual child types after construction, and narrow unknown expressions with the node, array-node, and symbol-node predicates.

### Fixed

- Preserve computed entries when native multi-collection `map` starts with a sparse matrix.

- Added numeric decimal rounding codes to native BigNumber significant-digit rounding and matched MathJS significant-digit validation and signed zero in the compatibility shim.

- Reduced the native BigNumber bundle by sharing exact quotient rounding across decimal places, nearest multiples, and radix formatting.

- Added native BigNumber remainder with explicit quotient rounding, including exact half-even ties and large exponent gaps.

- Added native decimal-grid random sampling and exposed it through the MathJS-compatible static BigNumber random method.

- Reused native BigNumber rounding-code handling across the compatibility radix formats.

- Added native BigNumber multiplication at an explicit precision and used it for binary exponent parsing in the compatibility shim.

- Matched MathJS BigNumber precision formatting and reused native fixed-point rendering across notation methods.

- Moved integer quotient and Euclidean remainder arithmetic to native BigNumber and delegated MathJS-compatible calls to those operations.

- Corrected native BigNumber half-integer power rounding at exact ties when the base has an exact decimal square root.

- Preserved the sign of negative BigNumbers rounded to fixed-point zero and added explicit rounding codes to native fixed formatting.

- Used exact native BigNumber rounding for fixed binary, octal, and hexadecimal output and applied constructor rounding in the compatibility shim.

- Shared native fixed-point layout across integer and fractional BigNumbers to reduce formatter code size.

- Shared native BigNumber radix-point layout across decimal and radix formatting to reduce the core bundle.

- Moved fixed hexadecimal rounding to native BigNumber and delegated MathJS-compatible hexadecimal formatting to it.

- Added native BigNumber exponential formatting with numeric rounding modes for MathJS compatibility.

- Added native decimal coefficient words and used them to expose the MathJS BigNumber digit field in the compatibility shim.

- Canonicalized zero exponents in native BigNumber construction and removed the corresponding repair from the MathJS shim.

- Added exact native BigNumber construction from binary fractions and reused it for native and compatible radix parsing.

- Added native BigNumber atan2 handling for infinite coordinates and reused it in the MathJS compatibility boundary.

### Fixed

- Match MathJS arity for variadic typed wrappers, conversion helpers, and the instance factory function.

### Fixed

- Match MathJS constructor length descriptors for `Complex`, `Range`, `ResultSet`, and `Unit`.

### Fixed

- Check that every pinned upstream MathJS unit-test file is covered or has a documented reason it does not apply to the public shim.

### Fixed

- The statistics oracle compares Fraction-mode Unit cases and BigNumber-mode Fraction and Unit correlations directly.

### Fixed

- The shim multiplies valued and valueless Units by Infinity and NaN with MathJS-compatible magnitudes.

### Fixed

- The shim preserves exact Fraction magnitudes when taking square roots of units, including standard deviation of compatible quantities.

### Fixed

- Match MathJS error classes for incompatible unit conversions in the compatibility shim.

### Fixed

- Match the MathJS Unit constructor error when called without the new operator (#1855).

### Fixed

- The shim multiplies Complex-valued quantities by BigNumber scalars or quantities using MathJS-compatible scalar arithmetic.

### Fixed

- The shim's named and instance `unit` functions use MathJS-compatible numeric magnitudes for bigint quantities, including units divided by scalars and other units.

Validate unary trigonometric and gamma arity before applying single-operand Fraction and BigNumber adapters.

Allow standalone compatibility exports such as isComplex to tree-shake without retaining the full instance.

### Fixed

- Match MathJS unit conversion argument diagnostics (#2215).

### Fixed

- Match MathJS typed diagnostics for rejected symbols (#2210).

### Fixed

- Match MathJS typed diagnostics for named subset, permutations, and multinomial calls.

### Fixed

- Match MathJS implicit boolean-to-string conversion when reading or updating a string with `subset`.

### Fixed

- Match MathJS validation when resizing strings through the compatibility package.

Convert BigNumber fill values to numbers when resizing a number-typed compatibility sparse matrix.

### Fixed

- Convert BigNumber entries to numbers when a compatibility sparse matrix requests the number datatype.

Match MathJS by leaving sparse map results without a declared datatype.

### Fixed

- Match MathJS's typed callback error wrapping in compatibility sparse matrix mapping.

### Fixed

- Accept empty, dense, sparse, and compressed-column inputs in the named compatibility `SparseMatrix` constructor. (#2159)

### Fixed

- The shim matches MathJS named and instance `sparse` signatures and reports typed errors for invalid inputs and datatype arguments.

Fixed the MathJS compatibility shape for sparse diagonals outside the matrix.

Apply MathJS numeric zero tolerances to explicit sparse construction in the compatibility shim.

### Fixed

- Match MathJS size argument diagnostics (#2211).

### Fixed

- Match MathJS bigint dimension conversion and collection validation in `identity`, `ones`, and `zeros`.

---
'@danielsimonjr/mathts-compat': patch
---

Match MathJS argument count and expected-type diagnostics in selected `size`, `sqrt`, and `unaryMinus` factories.

---
'@danielsimonjr/mathts-compat': patch
---

Use the compatibility typed error handler in selected MathJS factory bundles.

---
'@danielsimonjr/mathts-compat': patch
---

Match MathJS argument dispatch and simplification behavior for selected `leafCount` and `symbolicEqual` factories.

---
'@danielsimonjr/mathts-compat': patch
---

Match MathJS errors from selected `max` and `min` on undefined operands and selected `resize` on invalid dimensions.

### Fixed

- Preserve single boolean inputs and match MathJS signature metadata in selected `sum` and `prod` factories. Selected `prod` reports the MathJS error for dimension arguments (#1850).

### Fixed

- Match the names of built-in predicates on bare and selected MathJS-compatible instances.

### Fixed

- Match MathJS errors for empty collections and invalid numeric strings in selected `median` and `mad` factories (#1850).

---
'@danielsimonjr/mathts-compat': patch
---

Align the selected factory conversion registry with MathJS, and reuse its expected-type ordering for selected `hypot`, `factorial`, `identity`, and `format` diagnostics.

---
'@danielsimonjr/mathts-compat': patch
---

Match MathJS argument errors for omitted and explicitly undefined `fraction` inputs in selected factory bundles.

### Fixed

- Check every individually selected built-in compatibility factory against MathJS 15.3.0, including when dependency errors surface.

### Fixed

- Defer missing dependencies in selected compatibility factories until callers read the affected property (#1855).

---
'@danielsimonjr/mathts-compat': patch
---

Project native errors at the lazy function boundary of selected MathJS factory bundles, including syntax errors from `unit` and `createUnit`.

### Fixed

- Match selected MathJS `dot` and `quantileSeq` signatures and missing-argument diagnostics while retaining native calculations (#1850).

### Fixed

- Match MathJS conversions for randomInt and pickRandom and verify seeded random examples across configurations.

Project native errors at the compatibility function boundary, including row, column, concat and resize.

### Changed

- Reuse repeated geometry and triangular solver diagnostics to reduce the compatibility bundle size.

### Fixed

- Match MathJS argument errors for invalid `resize` dimensions in the compatibility package.

Preserve MathJS reshape behavior for BigNumber dimensions and use the same adapter for named exports.

### Fixed

- Match MathJS reshape diagnostics for invalid arguments and abstract Matrix instances.

### Fixed

- Match MathJS runtime names for `arg`, `chain`, `config`, `isComplex`, `isUnit`, `size`, and `zeta`.

### Fixed

- Match MathJS argument diagnostics for compare, equal, and equalScalar on scalar and collection operands (#1850).

### Fixed

- Use the same typed range behavior for named imports and created compatibility instances.

### Fixed

- The shim matches MathJS binary, octal and hexadecimal formatting for zero word sizes, non-finite values, and invalid sizes.

### Fixed

- Expression `quantileSeq` matches MathJS dimension signatures and rejects fractional and BigNumber dimensions through the compatibility registry.

### Fixed

- Use MathJS-compatible dispatch signatures for named quantileSeq errors while retaining MathTS typed-array results.

### Fixed

- Run upstream public factory and isMap tests from mixed public and internal suites.

### Tests

- Verify public factory dependency projection, optional dependencies, and metadata against pinned MathJS.

### Fixed

- Match MathJS intermediate rounding in the public BigNumber `mod` function at low precision (#1852).

Validate unary compatibility predicate argument counts before traversing collections or adapting fractions.

### Fixed

- Match MathJS coefficient conversion and dispatch for `polynomialRoot` in the compatibility package.

### Fixed

- Match MathJS argument conversion for partitionSelect, including BigNumber expression indices.

---
'@danielsimonjr/mathts-compat': patch
---

Match MathJS argument validation in `parser()`. Use `parserWithOptions(options)` to opt into the MathTS parser policy.

### Changed

- Pack embedded MathJS help with shared field schemas and verify the generated catalog in CI.

Preserve BigNumber signed zero in compatibility trig, match MathJS atan2 argument errors, and preserve public error constructor names in the bundled package. Use the compatibility dispatch registry when loading partitionSelect across package copies.

### Fixed

- Match MathJS numeric predicate argument diagnostics (#2213).

Use compatibility typed dispatch to validate number conversion arguments in the same order as MathJS.

### Fixed

- Named and instance `nthRoots` convert Fraction and string inputs using MathJS-compatible dispatch and preserve the expected non-finite results.

### Fixed

- The shim exposes MathJS-shaped dimension errors when nested matrix coordinates fail validation in subtraction or intersection.

- Routed compatible BigNumber powers with safe integer exponents through native MathTS arithmetic.

Serialize named physical constants and their clones with the MathJS Unit tag.

Route named trigonometric exports through the MathJS-compatible instance dispatch, including complex branch cuts and exact-number handling.

### Fixed

- Named `mean`, `median`, `prod`, `std`, `variance`, and `cumsum` use the default instance’s MathJS-compatible behavior.

### Fixed

- Align named max, min, mode and sum with the default compatibility instance.

### Added

- Compare named and instance expression APIs, chains, printing, and JSON hooks with MathJS 15.3.0.

Accept MathJS-style arrays in the named SparseMatrix constructor and apply the default compatibility tolerance while preserving native CSR construction and static factories.

### Fixed

- Match MathJS dispatch diagnostics for named flatten, solveODE, lgamma, toBest, zeta, and zpk2tf.

Share size argument validation between named and instance calls and verify the named math functions directly against MathJS.

### Fixed

- Match MathJS arity for named unit conversion and zero-pole-gain conversion.

### Fixed

- Match MathJS typed diagnostics for all ten named set operations.

### Fixed

- Match MathJS arity for the named set operations while preserving lazy factory dispatch.

### Fixed

- Match MathJS 15.3.0 dispatch diagnostics for the named arg, conj, freqz, and isPrime functions.
- Extend named diagnostics to real and imaginary projections and the numeric predicates isNaN, isInteger, isNegative, isPositive, and isZero.
- Include boolean conversion in the diagnostic for rejected count arguments.
- Match typed diagnostics for binary, octal, and hexadecimal formatting, including invalid word-size operands.

### Fixed

- Match MathJS arity for the five named numeric predicates with compatibility Fraction support.

### Fixed

- Match MathJS typed diagnostics for invalid named matrix arguments.

### Fixed

- Match MathJS arity for named matrix constructors and geometry functions.

Use the default MathJS-compatible instance for named identity, ones and zeros constructors.

### Fixed

- Return the same dense compatibility matrix from named and instance row and column builders with sparse inputs.

### Fixed

- Use compatibility dispatch for named nullish and not (#2216).

Check shared named function dispatch against the default compatibility instance in the argument-pool suite.

### Fixed

- Match MathJS help lookup for named function references by identity and reject unrelated functions with matching names (#1855).

### Fixed

- Match MathJS arity for named radix, string, and template formatting functions.

### Fixed

- Match MathJS argument validation for the named `format` export by using the existing compatibility instance dispatcher.

### Added

- Compare configuration reads, seeded instance creation, help lookup, and typed dispatch with MathJS 15.3.0.

### Fixed

- Match the MathJS function names of the named `evaluate`, `compile`, and `parser` exports.

### Fixed

- Match MathJS arity on named expression, unit, and BigNumber functions.

Apply the default MathJS-compatible exact-number dispatch to the named erf and gamma exports.

Match the default instance’s NaN ordering in named compareNatural calls.

Align named count, number and numeric validation with the default instance.

### Fixed

- Match MathJS named DenseMatrix construction, matrix shape, and JSON tags while supporting native dimension-based construction and sparse conversion (#1855).

### Fixed

- The shim’s named `BigNumber` export and its results report `Decimal` as their constructor name, matching MathJS 15.3.0.

- Give the named BigNumber export isolated Decimal constructor settings using the same native arithmetic scope as configured instances.

### Fixed

- Match the two-argument descriptor of the named MathJS create function and verify metadata across all named factory exports.

### Fixed

- Support calling the named BigNumber constructor without new and match the ResultSet constructor guard in MathJS 15.3.0.

### Fixed

- Match the frozen named configuration snapshot and read-only update error in MathJS 15.3.0.

### Fixed

- Match MathJS arity on named Bell, Catalan, and Stirling number functions.

### Fixed

- Match the MathJS 15.3.0 typed diagnostics for named apply, getMatrixDataType, kldivergence, and splitUnit.
- Match the typed diagnostics for named row, column, combinations, and combinationsWithRep.

### Fixed

- Match MathJS arity for named collection functions and preserve their compatibility callback behavior.

### Fixed

- Match MathJS arity on named matrix operations and factorial functions while preserving typed error handling.

### Fixed

- Return compatibility Fraction and BigNumber objects from the named `bernoulli` export.

### Fixed

- The shim’s named `atan2` uses the default instance’s MathJS-compatible sparse results and argument errors.

### Fixed

- Match MathJS arity on named argument, fraction, help, size, and zeta adapters.

### Fixed

- Match MathJS conversion and overflow behavior for compatibility `multinomial` on bigint and mixed numeric inputs.

---
'@danielsimonjr/mathts-compat': patch
---

Match MathJS floating-point `mod` results when the quotient exceeds double precision, including mixed number and bigint operands.

### Fixed

- Match MathJS typed diagnostic ordering for identity, ones, and zeros.

### Fixed

- Match MathJS matrix diagnostics for unsupported objects, dates, and units while retaining support for explicit storage descriptors.

### Fixed

- Compare matrix function behavior with inputs from each library's own constructors.

### Fixed

- Match MathJS constructor length descriptors for named and instance dense and sparse matrices.

### Fixed

- Match MathJS matrix constructor function names and errors when called without new (#1855).

### Fixed

- The shim reports MathJS-style invalid argument errors for `matrixFromRows` and `matrixFromColumns`.

### Fixed

- Match MathJS error precedence for `matrix` calls with invalid arguments and extra operands.

---
'@danielsimonjr/mathts-compat': patch
---

Match MathJS complex `log10` results for zero, exceptional numbers, and values outside the compatibility logarithm's finite range.

### Fixed

- The MathJS shim rejects unregistered logarithmic unit names with the MathJS syntax error and accepts custom definitions for those names.

Preserve the dimensions of zero-row matrices in compatibility rightLogShift calls with a BigNumber.

### Documented

- The linear-algebra compatibility sweep now verifies the public shape of dimension and index errors against MathJS.

Keep the default compatibility BigNumber constructor available to sparse matrices without constructing the full default instance.

Defer construction of the compatibility package's default instance until first use.

### Fixed

- Match MathJS errors for invalid scalar and collection inputs to `isFinite`.

Recognize MathJS Complex values through the compatibility isComplex predicate.

### Fixed

- Match MathJS lazy precision validation when `create(all)` receives an invalid BigNumber precision, including recovery after correcting the configuration. (#2158)

- Round compatibility BigNumber integer quotients in the owning Decimal constructor's mode using native MathTS decimal arithmetic.

### Fixed

- Preserve MathJS function names on compatibility instance wrappers for anonymous implementations.

### Fixed

- Match MathJS arity metadata on config-scoped typed functions and their numeric fast paths.

### Fixed

- Match MathJS function names on instance expression methods and compiled evaluators.

### Fixed

- Expose the MathJS Decimal constructor name for instance-owned compatibility BigNumbers.

### Fixed

- Match MathJS constructor length descriptors for instance `BigNumber` and `Parser`.

### Fixed

- Match the MathJS IndexError shape in the compatibility constructor, subset and matrix lookup APIs.

### Fixed

- The shim uses MathJS-compatible Index argument conversions and errors while retaining native index construction.

### Fixed

- The shim’s `hypot` follows MathJS for non-finite numbers and BigNumbers.

---
'@danielsimonjr/mathts-compat': patch
---

Use the compatibility remainder convention in the shim's native GCD factory for large integer operands.

### Fixed

- Match the MathJS function names of the named `fraction` and `replacer` exports.

### Fixed

- The shim’s two-argument `fraction` constructor follows MathJS conversion rules and matches rejection messages for BigNumber and Fraction operands.

### Fixed

- The shim’s `num` and `den` match MathJS signatures, boolean conversions, and invalid argument errors.

### Fixed

- Match MathJS by rejecting omitted and explicitly undefined inputs to the compatibility `fraction` function. Pass zero or null to construct a zero fraction.

### Fixed

- The shim’s Fourier transforms match MathJS argument signatures and singleton result types, and named transforms serialize Complex results with the MathJS tag.

### Fixed

- Expose MathJS names on lazy named function exports without creating the default compatibility instance.

### Fixed

- The compatibility tests cover public formatting behavior for custom objects, escaped text, truncation and numeric values through named exports and instances.

### Fixed

- Match MathJS runtime names for the number formatting, string conversion, and template printing functions.

### Fixed

- Match MathJS missing-dependency order for selected built-in compatibility factories while retaining the order declared by custom factories (#1855).

Match the MathJS Fraction conversion error for factorial, including Fraction entries in arrays and matrices.

### Fixed

- Match MathJS factorial argument diagnostics on the named and instance APIs, including missing arguments and nullish values inside arrays (#1850).

### Fixed

- Match MathJS implicit bigint conversion in compatibility `factorial`, including overflow and unsafe-integer errors.

### Fixed

- Require declared MathJS dependencies when loading selected expression-node and parser factories (#1855).

---
'@danielsimonjr/mathts-compat': patch
---

Match MathJS argument validation in `evaluate`. Use `evaluateWithOptions(expression, scope, options)` for the MathTS expression policy extension, including the explicit safe-policy opt-in.

### Fixed

- Match the MathJS constructor length metadata for compatibility arguments, dimension, and index errors.

### Fixed

- Check the named and default-instance argument sweep for escaped native domain, numeric, and parse errors.

### Fixed

- Match MathJS typed error details when erf rejects arguments.

### Fixed

- Match MathJS validation for empty array and matrix vectors passed to the compatibility diag function.

### Documented

- The compatibility CI oracle runs 15 upstream `eigs` tests. The six-by-six BigNumber case has a separate public-precision regression.

Use compatible complex exponentiation for negative infinity with fractional exponents in dotPow.

### Fixed

- Keep compatibility arithmetic, relational, and statistics functions at MathJS arity as their dispatch metadata loads.

### Fixed

- Match MathJS 15.3.0 typed diagnostics for bernoulli and composition, including Symbol values rejected by the dispatcher.

### Fixed

- Expose MathJS-shaped dimension errors through the compatibility constructor and error boundary, including LU factorization.

### Fixed

- Match MathJS's engine-specific TypeError messages for non-function dense matrix callbacks.

- Preserved BigNumber constructor precision and result ownership in MathJS-compatible scalar arithmetic dispatch.

- Added per-constructor Decimal exponent notation fields that delegate number formatting to native BigNumber.

- Added per-constructor Decimal exponent bounds with native BigNumber overflow and underflow handling.

### Fixed

- Match MathJS syntax and invalid argument errors in the named and instance compatibility `BigNumber` constructors. (#2160)

### Fixed

- Preserve positional numeric precision when passing options to user-defined formatters in the compatibility shim.

### Fixed

- Let the compatibility unit registry define knot and mph with the MathJS createUnit return value and conversion behavior.

### Fixed

- Named and instance `corr` match MathJS when correlating a flat sequence with a nested empty row.

### Fixed

- Verify the public compatibility constant factories with 29 upstream MathJS tests.

### Fixed

- Share the embedded help entries for E and PI with their lowercase aliases, matching MathJS and reducing duplicate bundle data.

### Fixed

- The shim's default configuration matches the MathJS option list and preserves explicitly supplied options.

### Fixed

- Match MathJS argument conversion and validation order for concatenation in the compatibility package.

### Fixed

- Match MathJS typed argument handling when constructing compatibility Complex values.

### Fixed

- Match MathJS name and arity descriptors on all 289 named non-factory compatibility functions.

### Fixed

- Match MathJS public function names on complete compatibility instances.

### Fixed

- Match MathJS name and arity descriptors across the complete compatibility instance.

---
'@danielsimonjr/mathts-compat': patch
---

Match MathJS argument validation in `compile`. Use the named or instance `compileExpr(expression, options)` function for MathTS expression policy options.

### Fixed

- Match MathJS comparison argument diagnostics for `larger`, `largerEq`, `smaller`, and `smallerEq`.

### Fixed

- Compare mixed BigNumber combinatorics with operands constructed by each library.

Use equivalent BigNumber fixtures from each library in the multinomial and Stirling number compatibility comparisons.

Check compatibility package cold-import time against the native functions package in CI.

### Fixed

- Check the shipped compatibility bundle against MathJS for named function names and constructor names and lengths.

### Fixed

- Refresh the generated compat bundle ceiling from a clean build of the merged compatibility changes.

- Preserve the complete diagnostics of failed compatibility test batches in piped CI logs.

### Fixed

- Named and instance `boolean` use the native-backed typed factory for MathJS-compatible conversion, arity and argument errors.

- Applied the receiving Decimal constructor precision to typed scalar BigNumber multiplication and division.

Expose typed dispatch signatures on named and instance BigNumber conversion functions.

### Fixed

- Expose Decimal trigonometric, logarithmic, root, and rounding method aliases on compatibility BigNumbers (#1852).

### Fixed

- Match MathJS BigNumber string separators, nonfinite spellings, and invalid-argument errors at the compatibility boundary.

### Added

- Expose nineteen native-backed BigNumber static roots, logarithms, and trigonometric and hyperbolic methods with MathJS-compatible boundary behavior (#1852).

Support static compatibility BigNumber sums with a single final rounding step.

### Added

- Expose BigNumber static rounding and sign methods with MathJS-compatible signed zero and result ownership (#1852).

### Added

- Expose native-backed BigNumber static `pow` with MathJS-compatible behavior for signed zero, infinity, and NaN (#1852).

### Added

- Expose BigNumber static `max` and `min` with MathJS-compatible signed zero, NaN, and argument validation (#1852).

- Added MathJS-compatible static BigNumber `clamp`, `mod`, and `hypot` backed by MathTS decimals.

### Added

- Expose native-backed BigNumber static `add`, `sub`, `mul`, and `div` with MathJS-compatible signed zero and infinity results (#1852).

### Fixed

- Expose BigNumber `precision` and `sd` methods with MathJS-compatible significant-digit counts and flag validation (#1852).

- Matched MathJS signed zero and result ownership for BigNumber absolute value, negation, and sign predicates.

- Preserved MathJS signed zeros in BigNumber instance addition and subtraction.

- Preserved the MathJS sign when BigNumber rounding or truncation reaches zero.

- Preserved MathJS signed zeros and infinities in BigNumber instance multiplication and division.

- Honor the Decimal constructor's crypto setting when drawing BigNumber random values through native MathTS.

- Exposed the rounding and Euclidean modulo constants on named and configured compatibility BigNumber constructors.

### Fixed

- Match MathJS rounding of BigNumber strings with binary exponents in compatibility constructors and conversions.

Validate compatibility BigNumber precision on first use and when instance config changes.

- Preserved the source BigNumber constructor for compatible powers across MathTS instances.

- Matched MathJS BigNumber nearest-multiple rounding and signed results using native MathTS arithmetic.

- Applied the Decimal constructor modulo setting through native BigNumber quotient rounding while preserving typed floored modulo.

### Added

- Expose the Euclidean BigNumber `modulo` method with MathJS-compatible rounding and non-finite behavior (#1852).

### Fixed

- Expose nine Decimal method aliases on compatibility BigNumbers, including `absoluteValue`, `comparedTo`, and `toPower` (#1852).

### Fixed

- Add BigNumber `dividedToIntegerBy` and `divToInt`, matching MathJS integer truncation, precision rounding, and signed zero (#1852).

### Fixed

- Match BigNumber hexadecimal formatting with MathJS precision and rounding, and expose `toHex` as an alias of `toHexadecimal` (#1852).

Match MathJS precision validation when formatting finite BigNumber values.

- Honor the owning BigNumber constructor's rounding settings in compatibility dot multiplication and dot division.

### Fixed

- Match MathJS bignumber typed argument diagnostics (#2214).

- Matched MathJS BigNumber rounding validation, signed zero, and fresh-result identity for decimal places and significant digits.

### Added

- Expose readable BigNumber Decimal coefficient words, sign, and exponent from the native MathTS representation (#1852).

### Added

- Expose BigNumber Decimal branding and the `isDecimal` constructor predicate (#1852).

- Make each compatibility instance's Decimal constructor apply its own settings through `set` and `config`.

- Applied MathJS-compatible BigNumber constructor rounding to native instance arithmetic and formatting.

- Applied the owning Decimal constructor precision to direct compatibility BigNumber instance arithmetic.

### Fixed

- Expose BigNumber `clampedTo` as an alias of `clamp` with MathJS-compatible bounds validation and result ownership (#1852).

- Reused native BigNumber radix formatting for compatible binary, octal, and hexadecimal output.

Validate BigNumber construction arity before attempting scalar or collection conversion.

### Fixed

- Named and instance `bigint` use typed conversion to match MathJS argument errors for Complex and Unit operands, including elements of collections.

Preserve BigNumber angular-unit precision when rotating vectors and constructing rotation matrices.

### Fixed

- Match the MathJS bigint conversion rules and invalid-input diagnostics for `bellNumbers`.

### Fixed

- The parity sweep verifies MathJS-compatible BigNumber and dense matrix inputs to `atan2` using values from each library's constructors.

### Fixed

- Match MathJS atan2 first-argument diagnostics (#2212).

### Fixed

- The shim exposes MathJS-shaped `ArgumentsError` values and reports matching arity errors for `import` and `resize`.

Check inverse trig arity before choosing a real or complex branch and compare argument pools using each library’s own values.

### Fixed

- Skip performance benchmarks for pull requests that change only compatibility test cases and changelog fragments.

### Changed

- Run the full compat package tests on both supported Node versions when a compat change updates only its bundle byte ceiling. The bundle gate and full integration runs still apply.

### Fixed

- Use the checked-out pull request diff for the changelog gate so GitHub API timeouts cannot block it.

### Fixed

- Skip apt mirror access in browser CI when all requested operating-system packages are already installed.

### Changed

- Added weighted sampling to the native collection audit for Array and matrix inputs, including both positional count signatures.

### Fixed

- Compare compatibility and oracle arity rejections in the parity sweep and remove 48 matching cases from the known-gap ledger (#1855).

### Documented

- **Return class of a matrix result (#2005):** the README of `@danielsimonjr/mathts-functions` states that a native function returns the class of its matrix operand, and lists the functions that do not obey the rule yet.

### Added

- **Compatibility testing** adds the pinned MathJS gamma, format, partitionSelect, pickRandom, and zpk2tf suites.

### Added

- Added direct and expression numerical evidence for the C07 sparse-adapter functions (`concat`, `corr`, `diff`, `gcd`, `kron`, `lyap`, `pow`, `sqrtm`, and `sylvester`) while keeping matrix result-class ownership tracked separately in #2005.

### Fixed

- Native sparse inputs to `isPrime` return a boxed dense boolean mask. Implicit zeros and stored composites both produce `false`.

### Fixed

- Flatten boxed and native sparse matrices into dense rank-one matrices in row-major order, retaining implicit zeros and declared datatypes.

### Changed

- **Breaking:** `lsolve`, `usolve` and `lusolve` now return a matrix-package `DenseMatrix` for numeric solutions with a matrix-package `SparseMatrix` coefficient and an Array or matrix-package right-hand side. Use `rows`, `cols` and `toArray()` to inspect the solution. A boxed right-hand side or a solution with exact or complex entries retains boxed storage.

### Changed

- **Breaking:** Native numeric `setCartesian`, `setDifference`, `setDistinct`, `setIntersect`, `setSymDifference` and `setUnion` now return matrix-package results when the first matrix operand is a matrix-package dense or sparse matrix. Use `rows`, `cols` and `toArray()` to inspect these results. Flat multisets use one column and Cartesian products use two.

### Fixed

- **Native scalar and collection operand coverage (#1873):** verify direct and expression calls for integer, rounding, text, root, set, quantile and statistical functions, including scalar precision and axis controls.

### Changed

- Native parity pass-two gates now reject unresolved verdicts and classify configuration transitions by their resulting class. Reviewed bigint, decomposition, and unit conversion differences retain their documented native behavior. (#1860, #1875)

### Changed

- **Breaking change (#2005).** Arithmetic with a matrix-package matrix and a JavaScript number now returns its native dense or sparse class for `add`, `subtract`, `multiply`, `divide` and `mod`. Replace boxed `size()` with dense `shape` or sparse `rows` and `cols`, and use `toArray()` for entries.

### Fixed

- Apply expression dimension conversion to native dense and sparse matrix arguments in `mean`, `std`, and `variance` (#2008).

### Fixed

- Support native `ddof` and `skipNaN` options in expression reductions while retaining existing default results (#2008).

### Added

- Added focused native parity evidence for the remaining #1873 domain operands, including source text, shape and callback inputs, selectors, sparse factorization controls, ODE states, and unit conversion targets. Expression tests record supported routes and intentional host-object boundaries.

### Fixed

- Native `ceil`, `floor`, and `fix` preserve matrix-package storage when a matrix and a JavaScript number are passed in either order.

### Fixed

- Accept mixed Array and matrix inputs in native `corr` (#1873).

### Fixed

- **Native `compareText` preserves numeric matrix result families (#2005):** direct and
  expression calls now return native dense/sparse matrices for numeric comparisons; `equalText`
  retains boxed boolean results because native numeric storage cannot encode booleans.

### Tests

- Exercise native collection comparison and variadic multiplication across Array, boxed matrix and matrix-package representations.

### Tests

- Verify the native typed-buffer log-gamma overload against SciPy, including indexed expression results.

### Fixed

- `freqz` and `zpk2tf` accept mixed Array and matrix operands through direct calls and expressions. A matrix operand keeps the frequency response vectors boxed. Transfer function coefficients retain their scalar type.

### Fixed

- Numerator, denominator, scalar conversions, combinations and permutations accept concrete dense and sparse matrices through function calls and expressions. Numeric counts keep their concrete storage. Results with bigint, decimal, fractional, complex, boolean or string entries use boxed matrices of the same storage format. Sparse structural zeros read back as numeric zero.
- Converting concrete matrices to sparse storage produces an independent matrix and retains NaN entries.

### Fixed

- Propagate NaN in `logsumexp` even when all other samples are infinite. (#2006)

### Changed

- A test pins the NaN behavior of `logsumexp`: a scalar NaN throws a `TypeError`, and a NaN sample next to a finite sample gives NaN. A NaN with no finite sample is tracked in #2006.

### Fixed

- The native `kron` declaration accepts matrix-package dense and sparse operands in either position.

### Changed

- The compatibility parity suite now verifies the BigNumber freqz documentation example without a stale exception. (#1855)

### Added

- The pinned compatibility oracle includes 160 additional MathJS unit test files under the extended1855 suite (#1855).

### Fixed

- The compatibility sweep compares the full eigensystem at precision 0.5 using the same random starting vector for each solver. (#1561)

### Changed

- **Contract test covers a matrix with a scalar (#2005):** the collection contract test calls `add`, `subtract`, `multiply`, `divide` and `mod` with a matrix and a number on every matrix class, and asserts the class of the result.

### Fixed

- Fix native Complex trigonometric limits at infinity, signed zeros in asinh, and lost precision in acosh, asech and acsch while retaining mathjs 15.3.0 behavior in compat (#1868).

### Fixed

- **Compat `zpk2tf` returns Complex coefficients for BigNumber roots:** the compat adapter now matches mathjs 15.3.0 while native `zpk2tf` retains exact BigNumber coefficients.

### Tests

- Run all pinned MathJS compatibility unit manifests with one command and verify them in the weekly oracle workflow.

### Fixed

- Compatibility Unit objects keep the MathJS JSON tag through construction, cloning, and revival. (#1869)

### Fixed

- Selected sparse matrix, immutable dense matrix, and index factories preserve MathJS JSON tags. (#1869)

### Fixed

- Loading the compatibility shim preserves native MathTS JSON tags. Shim-owned values keep their MathJS tags, including selected result sets and copied sparse matrices (#1869).

### Fixed

- Matrix-valued `range` calls and selected dense matrix constructors use the compatibility JSON writer. (#1869)

### Fixed

- Compatibility Range and Index constructors, copies, and factories write their MathJS JSON tags independently of the native writer. (#1869)

### Fixed

- Compatibility `partitionSelect` now partitions the input array or matrix in place around the selected element.

### Fixed

- Compatibility Help values write their own MathJS JSON tag and preserve its field order (#1869).

### Fixed

- Compatibility-owned expression nodes and decimals keep MathJS JSON tags when the native write key is active (#1869).

### Fixed

- Named Unit constructors and factories now retain compatibility-instance JSON ownership and registration. (#1869)

### Fixed

- Named inverse trig functions, gamma and nthRoots now return compatibility Complex values so subsequent operations use the same prototype as `complex()` (#1869).

### Fixed

- Native and compatibility readers restore dense, sparse, and immutable matrices and nested index dimensions with the receiving API's JSON writers. (#1869)

### Fixed

- Preserve the typed callback signature for compatibility gamma so it works with matrix map (#1855).

### Fixed

- The compatibility `freqz` shim rejects BigNumber point counts like MathJS while using native MathTS for supported inputs (#1589).

### Fixed

- The compatibility flatten factory loads with the MathJS dependency bundle and preserves its array, dense, and sparse input behavior.

### Fixed

- The compatibility JSON replacer keeps the MathJS type key for nonfinite numbers and bigint values even when the native write key is active (#1869).

### Tests

- Compare the compatibility shim's BigNumber eigensystem with MathJS at full precision using public decimal values.

### Fixed

- **Compatibility units** reject duplicate custom unit registrations unless the caller explicitly requests an override.

### Fixed

- Compatibility Complex values, constants and revived objects retain the mathjs JSON tag when native values in the same process write the mathts tag (#1869).

### Changed

- Native collection tests exercise matrix arguments individually and together in public calls and expressions, including mixed matrix and Array inputs.

### Changed

- The collection declaration inventory can include executed operand-contract cases and filter callable MathJS names. (#1873)

### Added

- Added an auditable crosswalk for the #1873 collection fixture gaps, separating numeric sparse, domain, scalar-control, and remaining positions without changing generator counts.

### Changed

- The shared native collection suite exercises exact combinatorics, typed conversions, sparse constructors, and dimension reductions across boxed and matrix-package storage.

### Security

- **`ws` 8.22.0 → 8.23.0 in `bun.lock`** (GHSA-37g9-w4hg-h9qr, high: memory exhaustion through
  automatic pong responses). `ws` is a development dependency of `@vitest/browser`. No
  published package depends on it.

### Changed

- The collection audit checks every eligible native input fixture, including typed sample vectors and odd-length frequency shifts.

### Added

- Expose nine native robust statistics and distance functions in expressions, including empirical CDF evaluation. Preserve matrix shape and storage for geometric z-scores.

### Added

- Accept matrix coefficients in polynomial arithmetic, scalar invariants, Sturm sequences, root counts, root isolation and real-root approximation through the native functions and expression evaluator.

### Changed

- Preserve native matrix vectors in waveform generation, filtering, resampling, and phase unwrapping. Spectral estimators, Fourier integrals, and group delay accept matrix vectors in both direct and expression calls.

### Fixed

- Reject array inputs before iterative evaluation in native coulombFG, coulombG and lerchPhi (#1894).

### Fixed

- The native DCT, DST and their inverses, cross3D, convolve and correlate accept matrix vectors through the functions entry and the expression evaluator (#1873). Polynomial, Chebyshev and Legendre fits also preserve the coordinate vector storage for their returned coefficients.

- Accept row and column matrices in multivariate-normal and Dirichlet density evaluations and generalized hypergeometric series. (#1873)

### Fixed

- Native expression TeX rendering recognizes the active unit registry when formatting symbols such as centimetres and inches.

### Fixed

- Two-group Tukey comparisons use the exact distributional identity with Student-t, avoiding repeated numerical integration when computing critical values.

### Fixed

- Preserve dense or sparse matrix storage in tril and triu, and expose both operations to native expressions. Sparse inputs visit stored elements only. (#1873).

### Added

- Accept matrix coefficients in native impulse and step responses, transfer-function conversions and state-space discretization, with the same operations available in expressions.

- Preserve native matrix storage and right-hand-side orientation in tridiagonal, Toeplitz and banded linear solves. (#1873)

### Added

- Build native Vandermonde, Toeplitz, circulant and companion matrices from matrix vectors. (#1873)

### Fixed

- Read dense and sparse vectors for native weighted statistics and effect sizes. Expose all nine statistics through native expressions and accept matrix rows as groups for eta squared. (#1873). Circular mean, variance and standard deviation also accept row and column samples. Time-series diagnostics and interquartile range accept matrix samples in direct calls and expressions.

### Fixed

- Accept native matrix samples in distribution fitting, Gaussian kernel density estimation, multiple-testing corrections and Tukey group comparisons. (#1873)

### Added

- Fit B-splines and evaluate matrix query vectors in native expressions. (#1873)

- Read matrix samples in native peak detection, spectral estimation, short-time Fourier analysis and decimation, preserving vector result storage. (#1873) Discrete and continuous wavelet transforms preserve matrix coefficients, including per-level orientation in multilevel reconstruction.

- Accept native matrix vectors in ray and segment intersections, spherical interpolation, and nearest-neighbour queries. (#1873)

### Fixed

- Set the datatype in native `sparse(data, datatype)` and `sparse(datatype)`. The stored entries are converted to the datatype, as `matrix(data, 'sparse', datatype)` converts them. A datatype that is not a string throws a TypeError, and so does a string first argument with a datatype (`sparse('number', 'number')`), as in mathjs. (#1869).

### Added

- Evaluate native digital filters, smoothing, deconvolution and Fourier transforms on matrix input. (#1873)

- Preserve matrix orientation and storage in movingAverage, ewma, detrend and acf, and expose them in native expressions. (#1873)

### Fixed

- Return the selected values and cross-correlation and autocorrelation coefficients in the input matrix's storage and orientation.

### Fixed

- Accept dense and sparse vector inputs for native scalar distances, angles, dot products, triangle area and order-statistic selection (#1873).

- Preserve row and column matrix operands in expression calls to native scalar geometry and order-statistic functions. (#1873)

- Reject non-scalar arguments before the noncentral F distribution mixture or polylogarithm series can coerce them to misleading values.

### Fixed

- Preserve the dense or sparse input representation in counted random samples and retain the row shape when sampling whole rows. (#1873)

### Added

- Native cumulative scans, cumulative trapezoidal integration, softmax and log-sum-exp accept matrix sample vectors in direct and expression calls.

### Added

- Native sample gradients preserve matrix storage and orientation. Expressions can evaluate matrix functions with a scoped complex scalar callback.

### Changed

- The native class audit verifies the row-list capability through the public rowList() method.

### Fixed

- Bootstrap confidence intervals, permutation tests and the jackknife estimator accept matrix samples through direct calls and expressions. Statistics callbacks receive ordinary arrays of observations.

- Support matrix response vectors and matrix designs in native regression fits. (#1873)

- Rank and standardize native matrix vectors through direct calls and expressions. (#1873)

- Accept native row and column vectors in quaternion arithmetic, interpolation and conversions, preserving matrix storage and orientation. (#1873)

### Added

- Accept native matrix inputs in linear and quadratic programming through both the public API and expressions.

### Changed

- Verify the native parser's overflow error, exact BigNumber literal, and explicit Infinity in the feature parity audit.

### Added

- Support native matrices in seeded multivariate sampling and generalized linear model expressions.

### Fixed

- Five ODE routines accept row and column matrices as vectors and retain array-valued callback states and solution records.

### Added

- Native addition and multiplication accept numeric strings and preserve decimal input precision with BigNumber and Fraction operands (#1876).

### Fixed

- Native Complex formatting applies the requested notation, precision, exponent thresholds and callback to its components. Positional BigNumber precision uses the configured auto-notation thresholds, and expression formatting accepts bigint precision (#1876).

- Normality tests, Mahalanobis distances and one-sample Hotelling tests accept boxed, dense and sparse matrix vectors.

- Accept arrays and native matrices in multiset superset, equality and disjointness checks through direct and expression calls. (#1873)

### Added

- Direct and expression calls to `fsolve` and `root` accept matrix starting points.

### Changed

- The native collection audit checks matrix calls against corrected Array reference inputs and reports missing public or expression support (#1873).

### Fixed

- Compute mutual information in nats for paired matrix label vectors, including sparse vectors, in native calls and expressions.

### Added

- Numerical Jacobians and Hessians preserve matrix storage and return their mathematical dimensions.

### Changed

- Preserve matrix storage for optimization results. minimize and maximize retain the orientation of the starting vector, and globalMinimize returns a column of coordinates for a matrix of bounds.

- Accept matrix vectors in the two-sample Kolmogorov–Smirnov test while rejecting two-dimensional sample tables. (#1873)

- Accept native coefficient matrices and vector right-hand sides in the four Krylov solvers, with sparse matrix-vector products and Jacobi preconditioning. (#1873) The Lanczos eigensolver shares sparse multiplication, and constrained least-squares solvers accept row and column right-hand sides and bounds.

### Added

- Inverse short-time Fourier transforms accept matrices of frame coefficients and validate their dimensions.

### Fixed

- Use BigNumber precision for native Unit conversions involving pi or ln 2 and exact rational readings, preserving Fraction arithmetic for rational scales. (#1875).

### Fixed

- Accept native dense and sparse vector coordinates in six interpolation functions, including Lagrange interpolation, Hermite interpolation and cubic splines (#1873).

- Evaluate regular-grid interpolation with native matrix axes, values and query batches. (#1873)

### Fixed

- Read native matrix samples in `studentTTest`, `studentTTestPaired`, `meanCI`, and `dagostinoTest`.
- Read matrix coordinates in `pointInPolygon`, `nearestNeighbor`, `intersectLines2D`, and `intersectSegments2D`. Intersection points follow the storage and orientation of the first matrix operand.

- Preserve matrix vectors in Hilbert transforms and polynomial multiplication. (#1873)

### Added

- Preserve adjacency matrix storage in all-pairs distances and per-vertex centrality and coloring results. (#1873)

- Expose native graph flow, cut, assignment, shortest-path and isomorphism results in expressions for Array and matrix inputs. (#1873)

- Accept native matrix responses and query points for Gaussian process regression. (#1873)

### Added

- Accept matrix bounds and starting points in differential evolution, simulated annealing, and constrained minimization through direct calls and expressions.

- Evaluate hulls, triangulations, shape fits and halfspace intersections on native matrix data. (#1873)

### Fixed

- Orientation, in-circle, triangle containment, barycentric coordinates and polygon convexity now read matrix coordinates in direct functions and expressions.

### Changed

- Frequency shifts return a matrix for matrix input. Both shift directions and the real Fourier transform pair are available in expressions.

### Fixed

- Preserve Fraction values when computing their real and imaginary parts in the native API (#1875).

### Fixed

- Read matrix samples in PCHIP interpolation, scattered grid interpolation, curve fitting and least-squares solves. Preserve vector orientation and matrix storage in their numerical results.

### Added

- Design least-squares FIR coefficients, convert filter roots to second-order sections and filter native matrix signals through direct calls and expressions. (#1873)

### Changed

- Expression calls pass matrices to native functions directly, including matrices inside options objects.

### Fixed

- Use the native exact counting and number-theory functions in expressions, including bigint Bell numbers and compositions. (#1875).

### Fixed

- Compute native matrix powers with BigNumber, Fraction and bigint entries. Negative powers of integer matrices retain exact rational quotients (#1875).

### Fixed

- Native reshape and random matrix generation accept safe integral BigNumber, Fraction and bigint dimensions. Reshape recognizes an exact-valued wildcard and validates the size before converting it to a JavaScript number (#1875).

### Fixed

- Solve native Sylvester and continuous-time Lyapunov equations with exact rational or BigNumber coefficients (#1875).

### Fixed

- Native sine, cosine, tangent and their reciprocals accept angle Units with BigNumber, bigint and Fraction magnitudes (#1875).

### Added

- Native clamp and sigmoid preserve input matrix storage and shape, and are available in expressions.

### Added

- Evaluate means, moments, range, standard error, histogram and summary statistics on native sample matrices. (#1873)

### Fixed

- Preserve matrix-package dense storage in matrix multiplication, including products with empty axes. (#1873)

### Added

- Evaluate native decompositions and matrix trigonometric functions and preserve matrix storage in orthonormal bases. (#1873)

### Fixed

- Compute real Schur factors of BigNumber, Fraction and bigint matrices using native decimal QR iteration (#1875).

### Fixed

- Keep homogeneous BigNumber entries and padding in the same numeric type when constructing a dense diagonal matrix. (#1875)

### Added

- Accept native matrices in covariance and correlation calls and expressions, preserving the matrix storage of table results.

- Accept paired native matrix samples for rank correlations, Pearson correlation and linear regression. (#1873)

### Fixed

- Preserve the matrix operand storage in native discrete Lyapunov and Riccati solves. (#1873)

- Evaluate Fisher, chi-squared, McNemar and Cochran tests on native matrix tables. (#1873)

### Fixed

- Preserve configured scalar comparison signs and evaluate mixed bigint logarithms with real constants such as Euler’s number (#1875).

### Added

- Expose common constants on the native Complex class and reuse the existing imaginary unit and identity values.

### Tests

- Audit direct and expression-level native Matrix calls against representative Array calls, including all eight functions named in #1873.

### Fixed

- Support matrix vectors in successive differences, finite-difference weights, trapezoidal integration and Frobenius numbers through function and expression calls. Vector results keep their input orientation and storage.

### Fixed

- `clamp` and `sigmoid` apply elementwise to native matrix collections and nested Arrays in direct and expression calls. They keep the storage of a dense or sparse matrix operand.

### Added

- A native chain can call any imported function with `pipe(fn, ...args)`. For example, `chain([2, 4, 8]).pipe(ptp).done()` returns 6 (#1866).

### Fixed

- Support matrix samples in chi-square, proportion, sign, runs, Mood median, G and power divergence tests on the native function and expression surfaces.

### Added

- Native Monte Carlo integration accepts matrix bounds. Expressions can call the integrator and A-star with scoped callbacks.

### Added

- Four callback-based optimizers accept matrix vectors as starting points and preserve their documented result records.

### Fixed

- Scientific functions using the shared row reader accept matrices constructed with `matrix` and `sparse`, including graph adjacency inputs for `connectedComponents` and `isConnected` (#1873).

### Added

- BigNumber supports nearest-multiple rounding, conversion to a numerator and denominator with an optional denominator bound, and binary-exponent formatting at a specified radix precision (#1876).

### Added

- Native BigNumber provides exact decimal-place and significant-digit counts and inclusive decimal bounds through `decimalPlaces()`, `significantDigits()` and `clamp(min, max)` (#1876).

### Changed

- The native parity suite records the individual bigint result-type decisions and remaining gaps from #1875.

### Fixed

- Generate reproducible, uniformly sampled bigint integers over arbitrary-width half-open intervals in scalar and shaped native randomInt calls. (#1875).

### Fixed

- Compute exact quantile locations and interpolation weights for bigint data. Number and bigint partition counts preserve integer or rational results. Explicit BigNumber counts and probabilities request decimal results. (#1875).

- Factor bigint matrices with the native decimal QR kernel, preserving integer inputs beyond binary64 precision. (#1875)

### Fixed

- Return exact bigint medians and median absolute deviations for bigint observations, using Fraction for non-integral results. (#1875).

### Fixed

- Preserve bigint entries and implicit sparse zeros when native zeros, ones and identity receive bigint dimensions. Array and matrix sizes are read without changing the supplied shape. (#1875).

- Evaluate irrational constants at the active precision for bigint expressions such as atan2(2, 2) / pi. (#1875)

### Fixed

- Native matrix factorial, subtraction and modulus retain matrix storage. Bitwise NOT maps over native sparse entries, including implicit zeros. Expressions using bitwise AND and OR on native matrices evaluate each entry.

### Fixed

- **Build of `functions`:** `functions/src/typed/hypothesis.ts` imported `mathTyped` twice,
  from two pull requests that each added the import, so the bundler stopped with
  `Identifier mathTyped has already been declared`. One import remains.
- **Bundle budget of `functions/dist/subpath-evaluate.js`:** the ceiling moves one step, from
  1835008 to 1867776 bytes. The merged pull requests each fit the old ceiling alone, and
  together they measure 1836060 bytes.
- **Build of `functions`, second collision:** `functions/src/typed/numeric.ts` imported
  `matrixVector`, `vectorResult`, `OutputMatrix` and `VectorMatrix` twice, from two more
  merged pull requests. One import of each remains.

### Added

- Preserve matrix orientation and storage in forward-mode gradients and expose `gradientAt` through the native expression evaluator.

### Added

- Native regression coverage for formatting, adding and converting Fraction-valued units (#1869).

### Improved

- Element-wise addition and scalar multiplication of native dense matrices reuse their shaped storage and avoid copying the inputs. Two CI benchmarks compare three-element matrices with arrays (#1873).

### Changed

- **Native-parity baselines that parallel PRs do not conflict on:** `surface.json` no longer records the count of native `Chain` members that mathjs lacks. That count grew by one with each new native function, so every two such PRs conflicted on one line. A test in `surface.test.ts` now pins the names: each extra `Chain` member is a chainable native function or is in a short named list, and each chainable function of the native chain source is a `Chain` method. `docs-examples.json` no longer records the drawn value of a random example (`random`, `pickRandom`, ...). It keeps the class and the verdict, so two writes of the baseline are byte-identical. A duplicate `mathTyped` import in `functions/src/typed/hypothesis.ts` that broke the `functions` build is removed.

### Changed

- **compat tests run as parallel `bun test` batches:** `compat/scripts/bun-test.mjs` puts the test files into balanced batches and runs one `bun test` process per batch at the same time, in plain and in `--coverage` mode. `unary-fast-path.test.ts` keeps its own process. `COMPAT_TEST_BATCHES` sets the number of batches (default 3; 1 gives one process). `compat/scripts/bun-test-weights.json` gives the weight of the slow files. Each batch writes its own lcov report, and `compat/scripts/lcov-merge.mjs` merges the reports into `compat/coverage/lcov.info`. The runner prints the full output of each process in batch order, so the skip-budget parser reads each summary, and a failed batch fails the run.

### Added

- A test lists every export of the functions package that takes a collection and proves the Array and matrix contract for each fixture (#1873).

- CI avoids allocating runners for documentation-only benchmark, coverage and browser jobs.

### Changed

- **CI: a pull request runs the tests that its changes affect.** Test (22.x) runs
  `run-vitest-node.mjs --changed <base>`, Test (24.x) builds and runs the dist smoke
  test, and Coverage ends after the `Detect changes` step. The full suite and the
  Coverage run execute on a push to `main`, on the nightly run, on a manual run, on the
  release pull request, and on a pull request that changes a build, test or CI file
  (`full-suite-paths` of `.github/actions/detect-changes`). The fast tier does not select
  a test that reads another package through its built `dist`, so a `functions` change does
  not run the `compat` suite before the merge.

### Changed

- **CI: each job waits for a runner once.** The `Detect changes` job is gone. Each job
  classifies the changed paths in its second step (`.github/actions/detect-changes`), so
  a job no longer waits for a first runner, then for a second one. In run 46703109157
  the first wait was 6.9 min. A documentation-only pull request now starts the Benchmark,
  Coverage and Browser jobs, and each one ends after the classification step.
- **CI: a pull request runs the vitest suite on Node 22 only.** The Node 24 leg of a pull
  request builds and runs the dist smoke test. A push to `main`, the nightly run and a
  manual run execute the suite on Node 22 and Node 24.
- **CI: a run on `main` is not cancelled by the next push.** It is the run that executes
  the suite on Node 24. GitHub keeps one pending run, so the runs execute one at a time.
- **CI: a pull request that bases on a `codex/` branch gets a CI run.** Its checks attach
  to the head commit and stay valid when the base changes to `main`.

### Changed

- **CI: the Node test jobs run `compat` as four shards.** `tools/test/run-vitest-node.mjs`
  ran `vitest compat` as one process with one worker. On the 4-CPU runner that process took
  1320 s of the 1933 s of Test (24.x) and 876 s of the 1349 s of Test (22.x), and the other
  pool slots were empty for most of that time. The runner now cuts `compat` into four
  `--shard=k/4` runs in the pool, so every file still runs once.
  `RUN_VITEST_NODE_POOL_SHARDS` (`name=N`, comma separated) sets the count of a package.

### Changed

- The collection audit now exercises matrix inputs for native functions that take callbacks.

### Fixed

- **Units (#1877):** `Ah` is a unit of charge (3600 C) with the SI prefixes, so `mAh` and `kAh` parse; `A h` is still a product. `unit('1.5 VAR')` and every prefixed `VAR` work (the function layer's `Complex` has no static `I`, so the reactive volt-ampere had an undefined value) and print as `1.5 VAR`. A prefixed `ton` (`kton`, `Mtons`) is refused as ambiguous with its readings (`kt`, `1000 shortton`, `1000 longton`, or the energy of TNT), as the bare `ton` is.
- **The display unit of a product (#1877):** `2 N * 3 m` printed as `37.449 EeV`, because the native `auto` unit system took the unit of every parse anywhere in the process. A product or quotient now prints in the unit system's unit for its dimension, taking an operand's own unit for that dimension when there is one and the SI unit otherwise: `6 J`, `2 V * 3 A` is `6 W`, `2 kN * 3 m` is `6 kJ`, `2 eV * 3` stays `6 eV`. `setUnitSystem('cgs' | 'us' | 'si')` picks from that system only. The compat class keeps the mathjs behaviour.
- **Exact unit quantities (#1877):** a parsed unit keeps the exact quantity it denotes (as a constructed one did), and products and quotients of exact quantities round once: `unit('2.567 m').toNumeric('cm')` is `256.7`, not `256.70000000000005`; `2 eV * 3` is `6 eV`, not `5.999999999999999 eV`. `ceil`, `floor`, `fix` and `round` of a unit to digits in a target unit round the exact value, so they no longer depend on `relTol`/`absTol` (`ceil(2.567 m, 2, cm)` under `relTol: 1e-3` was `256.71 cm`). A core `Unit` with a `bigint` value holds it as a `Fraction` (every member threw `Unsupported type "bigint"`); the deprecated `Unit#toNumber` of a complex value with a nonzero imaginary part throws instead of returning the modulus.
- **Fraction members (#1878):** `gcd(other)` and `lcm(other)` are the gcd and lcm of two rationals (`(3/4).gcd(1/6)` is `1/12`; `gcd()` returned `1n`); `simplify(eps = 0.001)` gives the fraction with the smallest denominator within `eps` (`(415/93).simplify(0.001)` is `58/13`; it returned `this`); `pow(fraction)` is exact when the power is rational and `null` otherwise, as `log` (`(8/27).pow(2/3)` is `4/9`). `log(Fraction, Fraction)` is the exact Fraction when the logarithm is rational and the number otherwise (`log(10000, 10)` under `number: 'Fraction'` threw).
- **Set functions (#1878):** element identity is `compareNatural` (exact), so `setUnion`, `setIntersect`, `setDifference`, `setSymDifference`, `setIsSubset`, `setMultiplicity`, `setDistinct`, `setSize`, `setCartesian` and `setPowerset` work on bigint elements (they threw "Do not know how to serialize a BigInt") and compare BigNumber, Fraction, Complex and Unit elements by value.
- **`compareText` / `equalText` (#1878, #1874):** a collection operand is compared element-wise (`compareText("B", ["A", "B", "C"])` is `[1, 0, -1]`).
- **`zpk2tf` (#1878):** bigint, Fraction and BigNumber roots are expanded in their own type (`[[1n, -3n, 2n], [1n, 3n, 2n]]`); they gave NaN coefficients.
- **`hypot` and `number` (#1878):** `hypot` of an Array of bigints or Fractions is the BigNumber the scalar rows give (it threw); `number('0b11111111i8')` is `-1` (the 8-bit two's complement), as mathjs.
- **Matrix classes (#1878):** the public `isMatrix`, `isDenseMatrix`, `isSparseMatrix` and `isCollection` of `@danielsimonjr/mathts-functions` are true for a `@danielsimonjr/mathts-matrix` `DenseMatrix` / `SparseMatrix` too (`DenseMatrix.diagonal(...)` was not a matrix for them); `matrixLogm` and `matrixSqrtm` return a matrix in the class of their argument (a `matrix()` argument gave a matrix-package matrix) and accept a sparse matrix.

### Added

- **Native signatures of audit work packages 4 and 5 (#1860):** `conj(Unit)` conjugates the value of a complex-valued unit; `to` converts an Array or Matrix of units, to one target or to a collection of targets (two collections broadcast, a Matrix operand gives a Matrix); `pinv` of a Complex, BigNumber or Fraction scalar is its reciprocal in its own type (0 for 0; the Complex reciprocal is scaled, so `pinv(1e300 + 1e300i)` does not overflow); `multinomial` takes bigint and integer Fraction counts next to numbers and BigNumbers (bigint counts give an exact bigint, Fraction counts a Fraction); `pickRandom(values, { number, weights, elementWise })`; `resolve(Array | Matrix, Object)`; `compile` and `evaluate` of a nested Array or a Matrix of expression strings (each string through the same sandboxed path).

### Fixed

- **`subset` of a sparse matrix with a scalar or a broadcast replacement:** `subset(sparse, index([0, 1], [0, 1]), x)` threw `DimensionError`, because the factory broadcast called the scalar `addScalar` of its scope and silently kept the unbroadcast value. The replacement is now repeated to the index size. A dense matrix gave the right result already.
- **Weighted `pickRandom` never picks a value of weight zero:** the rounding fallback took the last candidate even when its weight was zero.

### Added

- **Native `parser()` returns a `Parser` (#1860, work package 7):** `parser()` of `@danielsimonjr/mathts-functions` returned a plain object without `getAll`, `getAllAsMap`, `toJSON`, `isParser` or `type`. It now returns an instance of the new `Parser` export (the expression package's class, evaluating with the functions `evaluate`): `evaluate` (a string or an array of strings), `get`, `set`, `remove`, `clear`, `getAll`, `getAllAsMap`, `toJSON` and the static `Parser.fromJSON`. The policy is unchanged: a parser is sandboxed by default, and the opt-out is per parser (`parser({ unsafe: true })`, `new Parser({ unsafe: true })`). The JSON never carries the opt-out; `Parser.fromJSON` builds a sandboxed parser and accepts each serialized function only as one definition whose body passes the validator (the new `reviveFunctionDefinition` of `@danielsimonjr/mathts-expression`). An expression-defined function now carries its body text in `expr`, as in mathjs, so `toJSON` can write it.
- **`rawArgs` on a scope function (#1860):** a function that the caller puts in the scope of `evaluate`, `compileExpr` or a parser with `fn.rawArgs = true` receives the argument nodes, the sandboxed namespace the expression compiles against and the scope (with the parameters of an enclosing expression function), as in mathjs. Before, it received evaluated arguments. An expression cannot set the flag. A raw scope function that shadows a raw namespace function (`map`) is now called with the nodes.
- **`reviver` revives the AST nodes, `ResultSet` and `Range`, and keeps a matrix `datatype` (#1860):** `JSON.parse(JSON.stringify(parse('2 + x')), reviver)` and the JSON of a `Range` returned tagged plain objects, and a matrix JSON with a `datatype` lost it. It now builds the nodes with the classes of `parse`, so a revived tree evaluates in the sandboxed namespace with the default member-access rules. `reviver` stays out of the expression scope (native stricter than mathjs).
- **The native functions are `chain` methods (#1860):** the 17 mathjs functions that had no chain method (`apply`, `bigint`, `bin`, `boolean`, `compile`, `den`, `evaluate`, `help`, `hex`, `mode`, `num`, `oct`, `parser`, `randomInt`, `reviver`, `sparse`, `string`), the type guards and every other function of the native expression namespace (`chain(10).fibonacci()`) are added on the first `chain(...)` call; a name the factory scope has keeps its factory implementation. Classes, `create*`/`factory_*` constructors and `isChain` are not chained, as in mathjs. Functions exported only by the package barrel and absent from the expression namespace (615, e.g. `ptp`, `welchPSD`) are not chain methods yet: proxying the barrel namespace keeps every export in every bundle (the one-name tree-shake check flips).

### Changed

- Docs: `docs/expressions/` describe the block results (`evaluate` returns the visible values, one unwrapped or several as an Array; `parse(text).compile().evaluate()` returns the `ResultSet`), `rawArgs`, the `Parser` and node JSON, and the new entry points in `security.md`. `docs/migration-guide.md` no longer says that `parser().evaluate` takes a per-call `{ unsafe: true }`, and lists the whole expression denylist (`parser`, `resolve`, `reviver` included).

### Fixed

- **Native `chain` has a method for every factory function:** `chain(x)` of `@danielsimonjr/mathts-functions` had methods only for the factories registered before the `Chain` class (tier 11 of `factories/index.ts`), so `chain(5).subtract(2)`, `.divide`, `.mean`, `.std`, `.norm`, `.zeta` and `.simplify` threw `... is not a function`. The first chain now adds a lazy proxy for every factory-scope function it lacks; existing chain methods are unchanged. 17 mathjs functions (`bin`, `hex`, `sparse`, ...) are still not chain methods. Found by the native-parity harness.

### Added

- **Native-parity harness against mathjs 15.3.0 (`functions/tests/native-parity/`):** a self-shrinking gate that calls every signature of the 240 mathjs typed functions natively and on the mathjs oracle (2,039 signatures), and checks names, class surfaces and 103 features. The current gaps, reviewed verdicts and documented decisions are pinned in `baseline/*.json`; a fix must remove its entries. Regenerate with `bun run --cwd functions parity:native:write`. The audit is `docs/reports/2026-11-30-native-mathjs-parity-audit.md`.

### Added

- **Second pass of the native-parity harness (`functions/tests/native-parity/`, #1870):** five suites that measure what one call per signature could not: mathjs's 926 embedded documentation examples under the default config and four others (`docs-examples`), the 2,039 signatures under seven non-default configs (`config-sweep-numbers`, `config-sweep-other`), 850 class method calls and every unit and prefix mathjs knows (`class-behaviour`), 520 option objects and argument forms (`options`), and 1,532 expression-language probes (`syntax`). Each suite has its own baseline that a fix must shrink and its verdicts in `verdicts-2.ts`. Regenerate from `functions/` with `node scripts/write-native-parity-baseline.mjs --pass2`. The audit is `docs/reports/2026-11-30-native-mathjs-parity-audit-2.md`. Tests and a report only; no package behaviour changes.

### Fixed

- **Complex composite inverses near their branch points (#1867):** `asec`, `acsc`, `asech` and `acsch` take the distance to the branch points from z, not from the rounded 1/z (`reciprocalUnitGap`, Hull–Fairgrieve–Tang on exact inputs), and `acoth`/`acot` use the identities Re acoth z = Re atanh z, Im acoth z = −½·atan2(2y, x² + y² − 1). Within 3 ulps of the exact composite on all quadrants, 5e-324…1.7e308 and a dense grid within 1e-12 of every branch point (measured maximum 2.49 ulps); `asec(0.9999999999999999 + 1e-20i)` had a real part 30% off. Real Complex arguments of `acot` keep [0, π] (compat shares the method with mathjs).
- **`lgamma` within one ulp (#1872):** ln|Γ| in double-double arithmetic (Stirling after an exact shift, Taylor series at 1 and 2, reflection with sin πx in double-double), rounded once; measured 0.500 ulp on positive and 0.503 on negative arguments (`lgamma(0.5)` was 5 ulps off). `lgamma(2n ** 60n)` is computed instead of throwing. The AssemblyScript `lgamma_f64` kernel is a port of the same algorithm and returns the same bits.
- **Counting functions on numbers are correctly rounded (#1872):** `partitions`, `fibonacci`, `lucas`, `lucasL`, `subfactorial`, `doubleFactorial`, `bellNumbers`, `catalan`, `combinations`, `composition` and `stirlingS2` of numbers return the correctly rounded value of the exact integer (`partitions(400)` was 6727090051741039000, now 6727090051741041926; `combinations(56, 28)` was 7648690600760441). `stirlingS2` of bigints is bounded (10^6 table cells, a `RangeError` above), and `stirlingS2(n, n)` is 1 at every size.

### Changed

- **Mixed arguments of `composition` and `stirlingS2` (#1872):** a number argument gives a number (`composition(5n, 2)` was a BigNumber), a Fraction with a BigNumber throws the "Cannot implicitly convert" error. `stirlingS2` of a bigint and a number stays a bigint, as in mathjs (compat re-exports it).
- **Exact bigint quotients (#1872):** `divide(bigint, bigint)` and the `/` operator return the exact Fraction for every pair (`divide(3n, 2n)` was `1n`); the new `floorDivide` (number, bigint, Fraction, BigNumber) is the floored integer division of the floored `mod`. `pow(bigint, bigint)` with a negative exponent is a RangeError naming `pow(fraction(a), b)`; a bigint with a number in `subtract`, `divide` and `pow` gives a number, as in `add`.
- **A Fraction argument of exp, log, sin, cbrt and the other real transcendental functions takes the number row (#1872):** `exp(fraction(0))` was the Complex 1.
- **Plain number-theory helpers (#1872):** `chineseRemainder` is exact on bigints (and throws for numbers above 2^53 − 1 instead of losing digits), `digitSum` of a bigint is a bigint, `isPerfect` accepts bigints, `modPow` of numbers returns a number.
- **lgamma speed:** the double-double path costs about 120–160 ns per call in the mid-range (first version 240–490 ns); the WASM `lgamma_f64` kernel dispatches from 131,072 elements (two benchmark runs).

### Changed

- **Breaking: a matrix literal follows `config.matrix` in the native expression language (#1860):** `[1, 2, 3]` in `evaluate`, `compileExpr`, `parser().evaluate` (and the workbook cells, `ResultSet` entries, function definitions built on them) is a dense matrix under the default `config.matrix: 'Matrix'` and an Array under `'Array'`, for the process-wide config and a `runWithConfig` overlay, as in mathjs 15.3.0; before, it was always an Array (only `parse(expr).evaluate()` gave a matrix). A ragged literal is a `DimensionError` under `'Matrix'`. A function without a Matrix signature (a signal, point, coefficient or adjacency list: `dct`, `distance2D`, `polyFit`, `convolve`, ...) receives the Array form of a matrix argument, so it returns what it returns for an Array; without it, 119 of the namespace functions threw or returned `NaN`/`null` for a matrix. A nested literal builds one matrix instead of one per row. Keep Arrays with `config({ matrix: 'Array' })`. See `docs/migration-guide.md`.

### Added

- **`matrix(data, format, datatype)` sets the datatype (#1860):** the third argument (and the second of `matrix(format, datatype)`) was ignored; a matrix argument now also keeps its datatype across a storage change, and a sparse result converts its entries to the datatype, as in mathjs 15.3.0. A datatype that is not a string is a `TypeError`.
- **`rowList()` and `columnList()` on dense and sparse matrices (#1860):** the 1 x n row matrices and the n x 1 column matrices, with the datatype kept (mathjs `rows()` / `columns()`; the getters `rows` / `cols` stay the counts that core's `isMatrix` reads). `columns()` is an alias of `columnList()` and is new on sparse matrices.

### Fixed

- **compat revives nodes with the instance's classes (#1860):** after the native `reviver` learned the AST nodes, a compat instance revived a native `OperatorNode`; it now uses its own node classes, `Parser`, `Chain`, `Help` and `ResultSet` first, as mathjs 15.3.0 does.

### Fixed

- **Native typed functions take the signatures they lacked from their factories (#1860, work packages 1 and 2):** `ceil`, `floor` and `fix` accept a decimal count, a valueless unit and collections of values or counts (`ceil(2.345, 2)`, `floor(unit('2.567 m'), 2, unit('cm'))`, `ceil(3.21, [1, 2])`); `nthRoot` takes a collection of roots (`nthRoot([8, 27], [3, 3])` is `[2, 3]`); `sign`, `unaryMinus` and `unaryPlus` take a unit; `pow(matrix, -n)` raises the inverse (NumPy `matrix_power`) instead of throwing; `log(x, base)` takes Complex and bigint operands; `variance` and `std` of separate values flatten Array and Matrix arguments (`variance(complex(2, 1), [1, 2])` is 2/3, the NumPy `np.var` of complex data). One mechanism (`functions/src/typed/factory-signatures.ts`) adds each missing key from the mathjs-derived factory and resolves the factory's `self` against the public function, so elements and unit values go through the native rows; every existing signature keeps its implementation. `ceil(1e300, 15)` is `1e300` (the mathjs kernel gives `Infinity`).
- **Exact inputs keep an exact result type (#1860):** `ceil`/`floor`/`fix` of a bigint return the bigint (was a Fraction); `bernoulli` of a bigint or Fraction is the exact Fraction (`bernoulli(2n)` is 1/6) and of a BigNumber the exact value rounded once to the precision (was a number); `nthRoot(collection, BigNumber)` and `pow(unit, BigNumber)` keep BigNumber values; `combinations` of two bigints is the exact bigint and of Fractions an exact Fraction (was a number, which lost digits from C(57, 28) on).

### Added

- **Function-valued parameters (#1879):** a parameter of an expression function can be called and shadows a scope or math function of the same name, the innermost definition first (`twice(func, x) = func(func(x))`; `twice(square, 2)` is 16; `nd(f, x)` calls its argument, not a scope `f`). A call of a parameter refuses a host function, a class constructor and a denylisted function (`evaluate`, `parse`, `import`, ...), because host code may pass any value.
- **Radix literals (#1879):** `0b1.1`, `0o1.4`, `0x1.8` (1.5) and the word-size suffix `0xffi8` (-1, two's complement) evaluate under every `config.number`, exactly (Fraction 3/2, BigNumber, bigint for an integer literal). `number`, `fraction` and `bignumber` read the same text through one reader (core `readRadixLiteral`), so `number("0b11111111i8")` is -1 and `format(x, { notation, wordSize })` reads back.

### Changed

- **Breaking: expression method calls are default-deny (#1874).** A method whose name starts with `_` is not callable on any receiver (`M._fit`, `M._setSubset`). On a matrix, Unit, Complex, Fraction, BigNumber, ResultSet, Array, typed array and Tensor only the methods listed in `docs/expressions/security.md` are callable; matrix mutators (`set`, `resize`, `reshape`, `subset`, `swapRows`) and storage views (`valueOf`, `toNative`) are refused. An Array mutator (`a.push(x)`, `a.sort()`) is refused by the `evaluate` validator unless `{ unsafe: true }`, like assignment.
- **Breaking: `partitionSelect` leaves its argument unchanged (#1879):** it reordered an Array (and the storage of a matrix) in place, as mathjs does, so an expression reordered the caller's scope variable. `sort` still sorts an Array in place; that change waits for the compat refactor (#1868).

### Fixed

- **A malformed radix literal is a `ParseError` with its position (#1879):** `0x1p3`, `0xffn`, `0x1ffi8` evaluated to NaN.
- **`kolmogorovSmirnov2Test` of a nested array never returned (#1874):** the samples are checked to be lists of numbers, and the merge walk is bounded.

### Changed

- **Breaking: exact inputs keep exact result types in combinatorics and number theory (#1860):** a bigint argument gives a bigint and an integer Fraction a Fraction, exact at every size, in `factorial`, `permutations`, `combinationsWithRep`, `stirlingS2`, `bellNumbers`, `catalan`, `composition`, `invmod`, `primeFactors`, `divisors`, `divisorSigma`, `eulerPhi`, `carmichaelLambda`, `moebiusMu`, `nextPrime`, `prime`, `primePi`, `jacobiSymbol`, `integerDigits`, `fibonacci`, `lucas`, `lucasL`, `partitions`, `subfactorial`, `doubleFactorial`, `risingFactorial` and `fallingFactorial` (before: a rounded number such as `factorial(30n)` = `2.6525285981219107e32`, or a BigNumber; `primeFactors`, `divisors` and `divisorSigma` refused a bigint above 2^53). Factorization of a bigint runs trial division, Miller-Rabin and Pollard's rho. `harmonicNumber` and `mean` of bigints give the exact Fraction; `pow(5n, -2n)` is the Fraction 1/25 (threw); `lgamma` of a Fraction is a number and of a BigNumber the BigNumber ln|Γ(x)| at the precision (both were Complex, and `lgamma(bignumber(2))` was -4.4e-16 + 0i); `isPrime(fraction(7, 2))` is false (was true). `gamma` keeps its number result for a bigint: it is the analytic function with poles, as in SciPy and Python `math.gamma`; `factorial` is the exact counting function.

### Fixed

- **`pickRandom` with nested weights and zero picks (#1860):** weights with the shape of nested values are flattened with the values (one weight per entry, as mathjs does) instead of being refused, and zero picks give the empty sample (NumPy `Generator.choice(a, size=0)`). A negative or non-integer count is still refused.
- **`isPrime` of a large bigint is fast:** a bigint of 2^32 or more takes the Miller-Rabin test of the BigNumber path instead of trial division (`isPrime(2n ** 61n - 1n)` took two seconds, `isPrime(2n ** 89n - 1n)` did not finish).
- **Native parity harness coverage:** better arguments (decomposition objects, distinct points and lines, unit matrices, real values for the variadic order statistics, matrices of expressions, a unit-valued ODE) turn 58 of the 70 `both-throw` signatures into real checks, all `ok`. The `native-stricter` verdicts state the mathematical reason for each refusal.

### Fixed

- **core: the native `Complex` inverse functions are finite and accurate from 1e-308 to 1e308 (#1847):** `asin`, `acos`, `asinh` and `acosh` now follow Hull, Fairgrieve and Tang (ACM TOMS 1997) in the form of FreeBSD `catrig.c`, and `atan`/`atanh` Kahan's formulas (1987) in the same form (new module `core/src/types/complex-kernels.ts`). Before, `asin(1e300)` was `NaN − ∞i`, `asin(1e10·i)` `NaN + ∞i`, `asinh(−1e10)` `−∞`, `asinh(−1e300)` `+∞`, `atan(1e-300 + i)` had an infinite imaginary part and `atanh(1e8·i)` a real part of 1.1e-16. Over a sweep of 21 magnitudes per part (5e-324 to 1.7e308), four quadrants and both signs of zero, every part is now within 3 ulps of a high-precision reference (asin family; measured 2.2) and 2 ulps (atan, atanh; measured 1.3). Branch cuts follow C99 Annex G: a Complex argument on a cut takes the side of the sign of its zero part, so `new Complex(2, 0).asin()` is `π/2 + 1.317i` and `new Complex(2, -0).asin()` `π/2 − 1.317i` (before: both `π/2 − 1.317i`), and `new Complex(2, 0).atanh()` is `0.549 + iπ/2` (before `− iπ/2`). A real number argument of the `functions` wrappers (`asin(2)`, `acos(2)`, `atanh(2)`, `acsc(0.5)`, `asec(0.5)`, `acoth(0.5)`) keeps its previous value. `sqrt` no longer overflows near 1.7e308, `log` keeps the digits of a tiny `ln|z|` near the unit circle (`log(1e-8 + i)` has the real part 5e-17, before 0), and `exp`, `sin`, `cos`, `sinh`, `cosh`, `sec`, `csc`, `sech`, `csch` stay finite where only an intermediate overflowed (`cosh(1000 + 0i)` is `∞ + 0i`, before `∞ + NaN i`). `acsc`, `asec`, `acot` and the new methods `acsch`, `asech`, `acoth` stay finite where `1/z` overflows.
- **core: `Complex.divide` is correctly rounded (#1852):** the textbook formula `(ac + bd)/(c² + d²)` overflowed or underflowed for large or tiny divisors and lost digits elsewhere. The quotient is now the exact formula evaluated with error-free products and sums (Dekker; Ogita, Rump and Oishi), correctly rounded for parts in [2^-480, 2^400], with a compensated form of Baudin and Smith's robust method (2012) beyond (within 1.5 ulps over the whole range). A real or imaginary divisor divides each part once, and division by zero follows C99 G.5.1 (`copysign(∞, c)·a`). `divide(-2.082030915845888, complex(-0.004760055080422427, 0.0013852111737604922))` is `403.2472761475625 + 117.34793469207408i`, the correctly rounded value (mathjs 15.3.0 gives `…56 + …409i`, 0.54 and 0.97 ulp off), and `log(-4, 0)` is `0` (before `NaN + NaN i`). `inverse` is within 1 ulp (an exact denominator and a correction; Smith's method and the plain formula reach 1.9). `log10` and `log2` of `0 + 0i` are `−∞ + 0i` (before `−∞ + NaN i`). The price: `divide` and `inverse` are about 1.7–2× slower on mid-range inputs than the textbook formula; no variant measured reached both 1 ulp and 1.2× of the old speed. The hand-written complex divisions in `functions` (Durand–Kerner root steps, partial-fraction residues, `wave-functions`, `matrix-functions`, the Bessel continued fraction) use the same algorithm.

### Fixed

- **Dimensionless CODATA constants are numbers:** `fineStructure`, `sackurTetrode` and `weakMixingAngle` of `@danielsimonjr/mathts-functions` were `CodataScalar` objects, so `multiply(fineStructure, 2)` threw and `evaluate('fineStructure')` was refused as a host object. They are plain numbers again (BigNumbers under `number: 'BigNumber'`), as `docs/reference/constants.md` documents and as in mathjs. Their CODATA 2022 uncertainty moved to the new `codataUncertainty(name)`, which also covers the Unit constants (`fineStructure.unc` is gone; the Unit constants keep `.uncertainty`/`.unc`).
- **Physical constants follow the `number` config in expressions:** under `runWithConfig({ number: 'BigNumber' }, ...)`, an expression constant is built from its decimal value. Before, 19 Unit constants (`reducedPlanckConstant`, `coulomb`, `faraday`, `planckCharge`, ...) threw "Cannot implicitly convert a number with >15 significant digits" in `evaluate('reducedPlanckConstant * 2')`.
- **`config({ randomSeed })` seeds the native `random`, `randomInt` and `pickRandom`:** the seed was ignored. Setting a seed (also the one already set) restarts the sequence, `null` returns to an unseeded generator, and `runWithConfig({ randomSeed }, fn)` draws from its own generator, the same on every entry, without moving the process-wide sequence. The sequence for a seed is the one mathjs gives (`seedrandom`).

### Added

- **Native class members of mathjs `Fraction` and the matrices (#1860):** core `Fraction` gains
  `divisible(x)`, `roundTo(multiple)` (a tie rounds away from zero, as fraction.js `roundTo`) and
  `log(base)`, which returns the exact rational logarithm or `null` when it is irrational or
  undefined (`(1).log(b)` is `0`, where fraction.js returns `null`); no integer is factored.
  Matrix-package `DenseMatrix` / `SparseMatrix` gain `toJSON()` (the mathjs layout, CSC for
  sparse), static `fromJSON(json)` and static `diagonal(size, value, k, defaultValue)` for Float64
  data. The functions dense matrix gains `columns()`, and the JSON of a functions matrix carries
  its `datatype` as mathjs writes it (the storage-object constructor reads it back). The mathjs
  members `s` / `n` / `d`, `gt` / `gte` / `lt` / `lte` and `lcm` are recorded in the parity
  harness as their native forms (`sign()`, `numerator`, `denominator`, `greaterThan` ...,
  `lcm(a, b)`).

### Changed

- **BREAKING: MathTS-owned names no longer carry the `mathjs` name (#1800).** No deprecated alias is kept. The compat package is unchanged for its users.
  - **`@danielsimonjr/mathts-functions`:** the root export `factory_mathjsCompat` is `factory_compatBridge`. The matrix classes that `matrix()` and `sparse()` return are `BridgeDenseMatrix` and `BridgeSparseMatrix` (were `MathJSDenseMatrix` and `MathJSSparseMatrix`), so their `constructor.name` changes with them. `MathJsInstance` is `MathTSInstance`. In `functions/types/index.d.ts`, `MathJsInstance`, `MathJsFactory`, `MathJsChain`, `MathJsFunctionName` and `MathJsInterface` are `MathTSInstance`, `MathTSFactory`, `MathTSChain`, `MathTSFunctionName` and `MathTSInterface`; `MathJSON` is `UnitJSON`; the deprecated alias `MathJsStatic` is removed (use `MathTSInstance`).
  - **`@danielsimonjr/mathts-core/internal`:** the alias `MathJsConfig` is removed (use `ConfigOptions`), and `createMathjsUnitClass` is `createCompatUnitClass`.
  - **`@danielsimonjr/mathts-expression`** (and the `parser`, `ast` and `evaluator` re-exports): `EvaluatePolicy` is `'safe' | 'compat'` (was `'safe' | 'mathjs'`), so `{ policy: 'mathjs' }` becomes `{ policy: 'compat' }`. The `createParse` option `mathjsSyntax` is `compatSyntax`.
  - **Internal factories of `functions`** (not root exports): `createMathjsSum` is `createCompatBridgeSum` (the name `createCompatSum` belongs to the compat package); `createMathjsSubtract`, `createMathjsMapSlices`, `createMathjsMode`, `createMathjsProd`, `createMathjsResize`, `createMathjsSqrt`, `createMathjsUnaryMinus`, `createMathJSLgamma` and `createMathJSToBest` are `createCompat<Name>`; `MathjsMapSlicesDependencies` is `CompatMapSlicesDependencies`; `registerMathjsFactoryTypes` is `registerCompatFactoryTypes`; the 51 `mathjsCreate*` physical-constant factories are `compatCreate*`.
- **BREAKING: the JSON type key of the native packages is `mathts` (#1800).** `toJSON()` of `Complex`, `Fraction`, `BigNumber`, `Unit`, `Range`, the dense, sparse and immutable matrices, `Index`, `ResultSet`, `Chain`, `Help`, `Parser` and every expression node, and the `replacer` of `functions`, write `{ mathts: 'Complex', ... }` where they wrote `{ mathjs: 'Complex', ... }`. Every native reader (`reviver`, each `fromJSON`) accepts both `mathts` and `mathjs`, so JSON written by mathjs or by an earlier MathTS still revives. `@danielsimonjr/mathts-compat` keeps writing `mathjs`, and its `reviver` reads both keys. compat shares the native classes, so the write key is one setting for the process: loading compat selects `mathjs` for every `toJSON()`. The key logic lives once in `core`, on `@danielsimonjr/mathts-core/internal`: `jsonTagged`, `readJsonTypeTag`, `findJsonTypeKey`, `isJsonTypeKey`, `getJsonTypeKey`, `setJsonTypeKey`, `JSON_TYPE_KEY`, `LEGACY_JSON_TYPE_KEY`, and the types `JsonTagged`, `JsonTypeTag` and `JsonTypeKey`. The native `reviver` now reads the tag only from an own property.
- **Error texts name MathTS (#1800).** `unaryMinus` and the configured number parser say `Configure MathTS with BigNumber support.` (and the same for `Fraction`). The native `lgamma` says `MathTS doesn't yet provide an implementation of the algorithm lgamma for BigNumber`; compat keeps the mathjs text. The linear solvers say `bridge matrix` where they said `MathJS matrix`.

### Fixed

- **functions: the relational functions read `relTol` / `absTol` from the active config on every call (#1844):** `larger`, `largerEq`, `smaller`, `smallerEq` and `compare` compared two numbers and two BigNumbers exactly, whatever the tolerance was; `equal` of two numbers saw `config()` but not a `runWithConfig` overlay; `equal` of two BigNumbers and of two Complex was exact; `equalScalar`, `unequal` and `deepEqual` used the constants 1e-12 and 1e-15. Each typed fast path now reads the tolerance of the active config (the overlay of `runWithConfig`, else the process-wide value), as the element-wise paths already did. Two numbers or two BigNumbers that are equal within the tolerance are now equal for all of these functions: `larger(1 + 1e-13, 1)` is `false`, `compare(1 + 1e-13, 1)` is `0`, and `equal(bignumber('1.0000000000001'), bignumber(1))` is `true` (each was the opposite). Fraction and bigint operands stay exact.
- **functions: `compareNatural` (the mathjs factory) orders bigints (#1788):** the factory threw `Unsupported type of value "bigint"` for two bigints and ordered a bigint against a number by the type name alone. A bigint is now a numeric type there, as in mathjs 15.2 and later.
- **functions: `mapSlices` of a one-dimensional matrix returns the scalar that its callback returns (#1788):** it passed the scalar to `create`, which threw `Unsupported type of data` for a BigNumber, so `variance(matrix, 0)` of a BigNumber vector failed.
- **expression: `std(A, dim, normalization)` and `variance(A, dim, normalization)` take a one-based dimension (#1788):** the transform converted the dimension only when it was the last of two arguments, so with a normalization after it the dimension was read as zero-based: `std([[1, 2], [3, 5]], 2, "biased")` threw `Index out of range (3 > 2)` and `variance(A, 1, "uncorrected")` reduced along the other dimension. The last number among the arguments after the collection is now the dimension, as in mathjs 15.3.0.
- **compat: relational compares and statistics match mathjs 15.3.0 (#1788):** `equal`, `unequal`, `larger`, `largerEq`, `smaller`, `smallerEq`, `compare`, `compareNatural`, `compareText`, `deepEqual`, `equalText`, `equalScalar` and `min`, `max`, `sum`, `prod`, `mean`, `median`, `mode`, `mad`, `variance`, `std`, `cumsum`, `quantileSeq`, `corr` of a `create(all)` instance are now built from the mathjs factories on a registry with the mathjs types and conversions, and the statistics follow the mathjs 15.3.0 source. Results that changed include: the tolerance of the instance (`relTol`, `absTol`, the deprecated `epsilon`) applies to every compare; `equal(null, null)` is `true` and a compare with `null` or `undefined` throws the mathjs error; a BigNumber compared with a Fraction throws the mathjs conversion error; `std` and `variance` of data with a NaN are NaN, and they reduce along a dimension; `sum([])` is 0 in the configured number type; `prod(A, dim)` and `median(A, dim)` throw `... is not yet supported`; `quantileSeq` reduces along a dimension and keeps BigNumber probabilities; `corr` uses the mathjs sum formula; a call with too few or too many arguments, an empty list, a dimension out of range, an unknown normalization or units of different dimensions throws the mathjs error (class and message). `Complex.prototype.toString` prints a part below 1e-15 as zero and a non-finite value as `NaN` or `Infinity`, as complex.js does. `std` and `variance` of finite numbers keep the native rescaled computation (#1280). The functions of the kernel dispatch on the types and conversions of mathjs (no implicit Fraction to number conversion), and `quantileSeq` converts an argument as typed-function 4.2.1 does, so `quantileSeq(matrix, 'a', 0)` fails with `Cannot convert "a" to BigNumber` on Node, as in mathjs.
- **compat: `math.config()` has no `epsilon` key, and a SparseMatrix rejects a cell that mathjs rejects (#1788):** the config of an instance carried `epsilon: 1e-12`, so saving and restoring it (`math.config(math.config())`) reset `relTol` and `absTol` to the defaults and printed the deprecation warning. `sparse([['A', 'B']])`, and a sparse matrix with a `null`, `undefined` or plain-object cell, now throw the error of mathjs `isZero` instead of storing the cell, so `compareText('A', sparse([['A', 'B'], ['C', 'D']]))` fails as in mathjs. In an expression, `mean` and `quantileSeq` now are the functions of the instance, like every other function. The named export `mad` no longer loops forever on a list with a BigNumber NaN.

### Changed

- **`MatrixIndex` is a public export of `@danielsimonjr/mathts-functions` (#1818):** the mathjs matrix-subscript class that `index()` constructs and `subset()` accepts was only on the compat package (as `Index`). It is now exported from `functions` as `MatrixIndex`. `Index` on `@danielsimonjr/mathts-tensor` is still the unrelated named-axis class, and compat still exports the mathjs class as `Index`.
- **The public `config()` accepts the deprecated `epsilon` key (#1819):** `config({ epsilon })` of `@danielsimonjr/mathts-functions` sets `relTol` to `epsilon` and `absTol` to `epsilon * 1e-3`, as the compat instance does, instead of storing an `epsilon` key that nothing reads. The config is still one process-wide singleton; `runWithConfig` is the synchronous per-call overlay.
- **`factory` is exported from the `@danielsimonjr/mathts-core` root (#1820):** mathjs `factory(name, dependencies, create)` was on `@danielsimonjr/mathts-core/internal` only. The root `create` is still the typed-function `create`, not mathjs `create(all)`.
- **The 63 `create*` names of `@danielsimonjr/mathts-functions` are real factories (#1821):** `createAbs` … `createXgcd` were aliases of the constructed `factory_*` functions (`createAbs === factory_abs`). Each is now the lazy mathjs-shaped factory: `createAbs(scope)` returns the function, and the factory carries `fn` and `dependencies`. **Behavior change:** `createAbs(-2)` no longer returns `2`; call `abs` or `factory_abs`. `factory_*` and the short names are unchanged. The other 258 mathjs `create*` factories and the 371 `*Dependencies` bundles stay on compat.
- **`PartitionedMap` and `ObjectWrappingMap` are exported from the `@danielsimonjr/mathts-core` root (#1822):** they were on `/internal` only.
- **Decision: the mathjs container stays on compat (#1823):** `all` / `create(all, config)`, instance `import()` (native exports only `importFactory`), the `on` / `off` / `once` / `emit` config events, `expression.mathWithTransform` as one object, the 258 other `create*` factories and all `*Dependencies` bundles will not be re-exported from native entries. `docs/migration-guide.md` lists them under "Stays on compat".
- **Decision: ten intentional native differences from mathjs 15.3.0 are documented (#1824):** the underscored constant aliases, `version`, the 0-based / 1-based index split, the expression sandbox (a security invariant: assignment in `evaluate` stays off by default), `BigNumber`, the CLI, ESM-only packages, per-package `.d.ts`, the shared `typed`, and the meaning of `create`. See "Intentional differences" in `docs/migration-guide.md`.

### Changed

- **Native packages throw the canonical error classes (#1799, breaking):** the throw sites of a syntax error, a numeric failure and a domain error in `expression`, `functions` and `matrix` now throw the classes of `@danielsimonjr/mathts-core`. The message text of every site is unchanged; the class, the `name` and the own properties changed.
  - **`ParseError`** (a `SyntaxError`, code `PARSE_ERROR`): every syntax error of the expression parser, so `parse`, `evaluate`, `compileExpr`, `parser().evaluate` and the functions that take an expression string (`simplify`, `derivative`, `rationalize`, ...). It has `offset`, `char`, `line`, `column` and `expression`. `instanceof SyntaxError` and `char` are as before; `name` is `'ParseError'`.
  - **`NumericError`** (a `MathError`): code `SINGULAR_MATRIX` for `inv`, `lsolve`, `usolve`, `lusolve`, `slu`, `linsolve`, `matrixPower`, `ols`, `ldl`, `katzCentrality`, `lfilterZi`, `partialFractions`, `fsolve` (singular Jacobian) and the dense `lu` of `matrix`; code `NO_CONVERGENCE` for `sqrtm`, `eigs`, `gamma` (BigNumber Stirling series), `remez`, `ellip`, `fsolve`, the open root finders (`newton`, `secant`, ...), `ridders`, `fixedPoint`, the symmetric tridiagonal eigen solvers and `GL4ConvergenceError` (now a `NumericError` subclass with its own name); code `NUMERIC_OVERFLOW` for the internal overflow of `matrixLogm`. These were plain `Error`s.
  - **`DomainError`** (a `MathError`, code `DOMAIN_ERROR`): `factorial` of a negative value, the parameter checks of the distribution objects (`normalDist`, `betaDist`, ...), of `noncentralChi2CDF` / `noncentralFCDF` / `noncentralTCDF` / `vonMisesPDF`, and of `lerchPhi`, `coulombF`, `coulombG`, `jacobiElliptic`. These were plain `Error`s.
  - A site that threw a `RangeError` or a `TypeError` keeps its class.
- **core:** the structured form of `DomainError` and `NumericError` takes an optional `message`, so a site keeps its own text and still carries `fn`, `value`, `domain`, `reason` and the code.
- **compat: one error-mapping module (#1799):** `compat/src/error-mapping.ts` is the single place that turns an error of the MathTS error framework into the mathjs 15.3.0 error: a `ParseError` becomes a plain `SyntaxError` with `char`, a `NumericError`, a `DomainError` or a `MathError` becomes a plain `Error`, a `UnitParseError` or an `AmbiguousUnitError` becomes a plain `SyntaxError`; `ArgumentsError`, `DimensionError` and `IndexError` already are the mathjs classes. compat applies it at its boundaries (`evaluate`, `compile`, `parse`, `parser`, the chain, and the instance and named functions that can reach one of those native throw sites), so the errors that compat throws did not change: same constructor, `name`, `message` and own properties as mathjs, compared with the mathjs oracle in `compat/tests/error-mapping-1799.test.ts`. `factory-mathjs-errors.ts` and the unit-parse translation of `mathjs-unit.ts` are folded into the module.

### Added

- **core: unified errors and messages framework (#1799):** `@danielsimonjr/mathts-core` exports one error hierarchy from `core/src/error/index.ts`: the base class `MathError` (`code`, `details`, `cause`), `ArgumentsError` (moved from `functions`, which re-exports the same class), `DimensionError`, `IndexError`, the new `DomainError`, `NumericError` and `ParseError`, and the unit errors. `core/src/error/messages.ts` holds the `ErrorCode` union (15 codes), `ERROR_CODES`, `formatErrorMessage(code, params)`, `isErrorCode` and the guard `isMathError`. Every class has a machine-readable `code`. The message text, constructors, names and own properties of the existing classes did not change (`code` and `isMathError` are prototype accessors there); tests compare the `ArgumentsError`, `DimensionError` and `IndexError` text with the mathjs 15.3.0 classes. `core/src/error/MathjsError.ts` is now `MathError.ts`; `MathjsError` and its `isMathjsError` property are removed with no alias (breaking; the compat package imports `MathError`). A missing factory dependency throws a `MathError` with the code `FACTORY_MISSING_DEPENDENCIES`. The native throw sites adopt the three new classes in the entry on the adoption of the framework (#1799) above.

### Fixed

- **compat trig matches mathjs 15.3.0 on branch cuts, poles and BigNumber digits (#1789):** `create(all)` returned values that differ from mathjs for the 16 mathjs unit tests of the issue and for many arguments around them. Now:
  - BigNumber arguments of the 24 unary trig functions run the mathjs decimal.js formula of each function at the precision of the class of the operand (`x.sin()`) or of the instance (`new BigNumber(1).div(x.tan())`), so every digit, pole and out-of-range NaN is the one mathjs returns. Before, `sin(pi)` at precision 15 was `-2.48941790250554e-47` (mathjs: `3.23846264338328e-15`). A hyperbolic function of a BigNumber above 1e5 in absolute value keeps the native result: decimal.js takes time in proportion to the argument there, and `mathjs.tanh(bignumber('1e50'))` does not return.
  - Complex arguments of `tan`, `cot`, `sec`, `csc`, `asin`, `acos`, `atan`, `acot`, `tanh`, `coth`, `sech` and `csch` run the complex.js 2.4.2 formulas. `acsc(0)` and `acsc(false)` are `π/2 + ∞i` (were `0 + ∞i`), `atan(±i)` is `±∞i`, and arguments with an infinite part give the `NaN` parts of complex.js.
  - `asin` and `acos` of a number outside `[-1, 1]` are the complex.js value of `Complex(x, 0)`: `Complex(NaN, NaN)` at `±Infinity` (was a real `NaN`) and `π/2 - ∞i` at `1e300` (was `NaN - ∞i`). With `predictable: true` they stay a real `NaN`.
  - `atan2` with a SparseMatrix operand evaluates the cells that are zero in one operand (`atan2(0, x)` is π for `x < 0`), broadcasts as mathjs does, and returns the storage mathjs returns; `atan2(null)` throws the mathjs "Unexpected type of argument" error instead of "Too few arguments".
  - A BigNumber method called on a value of an instance with its own config (`math.create({ precision: 20 }).bignumber(1).tanh()`) reset the precision at each inner step, so `tanh`, `atanh` and `acos` lost their last digits. The inner steps now keep the guard digits.
  - `BigNumber.precision` of an instance class is its own value, as in decimal.js; assigning it no longer writes the shared BigNumber config.
  - `@danielsimonjr/mathts-compat` declares `decimal.js` (`^10.6.0`, the range of mathjs 15.3.0) as a dependency, because the BigNumber trig formulas call it. `@danielsimonjr/mathts-functions` already installs it.
- **`Complex.atan` at its poles, on its cuts and for large arguments (#1789):** native `atan(±i)` was `NaN` and is now `±∞i`. On the cuts (`±0 + iy`, |y| > 1) and once `1 + y` rounds to `y`, the result was `−π/2` whatever the side; it is now `+π/2` for a real part `+0` or positive and `−π/2` for `−0` or negative, as in C99 `catan` (`atan(2i)` and `atan(1 + 1e17i)` have real part `+π/2`). `atan(∞)` is `π/2` (was `NaN`), and the imaginary part keeps its digits near the real axis. `Complex.atanh(±1)` is `±∞` (was `NaN`).
- **`acoth(0)` with `predictable: true` is a number (#1789):** native `acoth(0)` returned `Complex(0, π/2)` whatever the config, while every other number argument gives a number under `predictable`. It is now `NaN`, the real formula, as for `acsc(0)` and `asec(0)`. Without `predictable` the value is unchanged.

### Fixed

- **compat symbolic algebra matches mathjs 15.3.0 (#1790, #1846):** `simplify`, `simplifyConstant`, `simplifyCore`, `derivative`, `resolve`, `rationalize`, `symbolicEqual` and `leafCount` returned other strings than mathjs (`simplify('string(2)')`, like terms embedded in other terms, `resolve` on a `Map` scope, bigint and context-preserving values) and threw other errors. compat now builds them per instance from the `functions` rule list and rule engine without the native canonical-form shortcuts and the exact polynomial reader, with the instance's own arithmetic, parser and typed universe. `rationalize('-(x+1)^2 + x^2')` throws `Invalid ^ placing` as mathjs does, decimal expansions such as `(0.1*x+0.2)^4` have the digits of mathjs, and `(2x+1)^6` costs no more than `(2*x+1)^6`. The mathjs v15.3.0 mocha files for these eight functions pass against compat (130 passing, 1 pending in mathjs itself; `run-mathjs-unit-oracle.mjs algebra1790`).
- **`derivative` of `acoth` (#1790):** native `derivative('acoth(x)', 'x')` returned `-1 / (1 - x ^ 2)`; it is `1 / (1 - x ^ 2)`.
- **native `rationalize` on implicit products (#1846):** the exact reader now reads the implicit form (`(2x+1)^6`), which took the slow rule-engine path before; native `rationalize` keeps returning `-2 * x - 1` for `-(x+1)^2 + x^2`.

### Fixed

- **`simplifyCore` no longer costs 2^depth on a chain of sums or products (#1794):** it simplified the first operand of every `+` and `*` twice, once in the check for a one-argument node and once in the binary branch, so a left-nested chain of `d` operators took `2^d - 1` visits (127 for 8 terms, 32,767 for 16). `simplify` and `rationalize` call it on every pass. The mathjs unit test "processes a really complex expression", `rationalize('x/(1-x)/(x-2)/(x-3)/(x-4) + 2x/((1-2x)/(2-3x))/((3-4x)/(4-5x))')`, did not finish on `@danielsimonjr/mathts-compat` or on `@danielsimonjr/mathts-functions`; it now takes about as long as mathjs 15.3.0 (about 5 s) and returns the same text. Results are unchanged.
- **The detailed form of `rationalize` reports the same number of coefficients on both of its paths (#1794):** for a one-variable expansion of more than 8 terms whose leading powers cancel, `rationalize('(x+1)^3 - x^3', {}, true).coefficients` was `[1, 3, 3]`. The rule engine path and mathjs 15.3.0 keep one coefficient per power of the expansion before cancellation, so it is now `[1, 3, 3, 0]`, and the zero polynomial `(x+1)^5-(x+1)^5` gives six zeros in place of `[0]`. The expression, numerator and denominator are unchanged.

### Fixed

- **compat: the parser, `evaluate`, `compile`, `parser()` and the AST nodes match mathjs 15.3.0 (#1786, #1843 rows 1 and 6):** the mathjs `test/unit-tests/expression/**` files (all but `keywords`, `operators` and `transform/utils/lastDimToZeroBase`, which test mathjs internals) and `core/import`, `core/typed` pass against compat: 2279 passing, 5 pending (the `it.skip` of mathjs), 0 failing (`node compat/scripts/run-mathjs-unit-oracle.mjs expression1786`; the issue listed 72 failures). Compat node classes are built under a mathjs policy of the expression package: the mathjs 15.3.0 member-access rules (`"abc".toUpperCase()` and `n.toFixed(2)` work; `constructor`, `__proto__`, every `Object.prototype` and `Function.prototype` name and a ghosted method stay refused), `2e` is `2 * e`, `1e999999` is `Infinity`, `//` and `/* */` are operators and not comments, `{constructor: 1}` throws `No access to property "constructor"`, and LaTeX output has the mathjs operator spacing and relational parenthesis. `evaluate`, `compile`, `parse`, `parser` and `help` check their arguments with the mathjs typed signatures; `evaluate(matrix)` and nested Arrays share one scope; `Parser` has the mathjs shape (a `Map` in a non-writable `scope`, the methods and `getAllAsMap` on the prototype, `Parser.fromJSON`); the named node classes, `help` and `reviver` are those of the default instance (an instance reviver builds the nodes of its instance, as in mathjs); the named `unit('5 cm +')` throws a plain `SyntaxError`; a unit dimension mismatch in an expression (`5 cm to kg`) throws a plain `Error`.
- **compat: `number: 'Fraction'` results:** a number or string result stays one (`SQRT2`, `2^0.5`, `"abc"`; `"abc"` threw `Invalid argument`), a Fraction result is of the instance `Fraction` class, and a literal is read by the instance `fraction`, so `1e3` throws `Invalid argument` as in mathjs.
- **compat: `sqrt` keeps its typed surface:** `map(M, sqrt)` over strings throws the mathjs callback error again, and `sqrt(-1)` is a new Complex each call (it returned the shared `i`).
- **compat: `number(value, unit)` inside an expression passes both arguments** (`number(5 cm, "mm")` is `50`, not the Unit).
- **compat: `format` of an instance has the typed signatures of mathjs** (`format(value)`, `format(value, Object | function | number | BigNumber)`), so `map([5, 6, 7], format)` in an expression formats each value again, and an Array, `null` or `undefined` option throws the typed-function `TypeError` instead of `Unsupported type of options`.
- **compat: an imported factory with a missing dependency fails where it is read, not at `import`** (mathjs reads factories lazily).
- **compat: the source-text rewrites are gone:** `evaluate` no longer rewrites the expression text before it parses (`2e` to `2*e`, `(3).toString()` to `"3"`), no longer scans it with regular expressions for forbidden object keys, and no longer decides from the text whether a result is a `ResultSet`.
- **expression: the mathjs policy is opt-in and the default is unchanged:** the node factories and `createParse` read `compatSyntax: true`; without it the hardened helpers of `utils/customs.ts`, the overflow and exponent errors, the `//` and block comments and the LaTeX spacing are as before. `OperatorNode` now lists its own keys in the mathjs order (`implicit, isPercentage, op, fn, args`). Both member-access rule sets now refuse `Object.prototype` and `Array.prototype` as a receiver (mathjs would write a name onto them). The default `createParse` never builds trees of node classes made under the mathjs policy: given the compat instance (`createParse(create(all))`), it builds default-policy nodes for that scope, so the denylisted names stay hidden there. `errorTransform` keeps an `IndexError` without an upper bound without one (`index + 1`, `min + 1`, no `max`, as mathjs); it read as the two-argument form (min 0, max 1).
- **functions: the compat matrix bridge reports a negative index with the axis length** (`IndexError(index, length)`, as mathjs) on reads and on assignments (`y[0] = 1` has `max: 4` for an Array of three; a non-scalar sparse assignment has no `max`).

### Fixed

- **compat linear algebra matches mathjs 15.3.0 (#1791, #1843):** `qr`, `lup`, `slu`, `lusolve`, `lsolve`, `lsolveAll`, `usolve`, `usolveAll`, `det`, `inv`, `pinv`, `eigs`, `schur`, `sqrtm`, `expm`, `lyap`, `sylvester`, `trace`, `kron`, `cross`, `dot`, `norm`, `transpose`, `ctranspose`, `rotate`, `rotationMatrix`, `divide`, `multiply` and `pow` of the compat package are now the mathjs 15.3.0 factories, ported in `compat/src/mathjs-linalg/` and dispatched by typed-function 4.2.1 (bundled), so their results (to the bit, with the Array / DenseMatrix / SparseMatrix and number / BigNumber / Fraction / Complex types of mathjs) and their errors (class, `name`, message, own properties) equal those of mathjs. Before, `qr` of a SparseMatrix returned a value (mathjs throws), `det` of `[[]]` and the 5x5 `eigs` fixture differed, `divide(A, S)` with a singular `S` returned a value, `lusolve` of a singular system threw, `sqrtm` of a nilpotent matrix had another message, `pow(M, -1)` of a singular matrix carried an extra own `cause`, and `pow` of a negative number or a BigNumber differed at the infinities and at `NaN^0`. The native packages keep their own algorithms. A matrix of `@danielsimonjr/mathts-matrix` passed to one of these functions becomes the compat matrix of the same data and storage, and the call takes the mathjs path (#1853): `pinv`, `rotate` and `rotationMatrix` of a native matrix used to keep the native algorithm and differed from mathjs.
- **compat keeps the layout of a sparse product (#1791):** a SparseMatrix result whose BigNumbers become the BigNumbers of the instance (for example `multiply` of a BigNumber and a number SparseMatrix) kept its values but sorted the row indices of each column; it now keeps the unsorted order of mathjs and the datatype of the matrix.
- **one implementation per name for `multiply`, `divide`, `pow` and `norm` (#1787, #1791):** the instance functions and the named exports are the mathjs linear-algebra port; the named exports forward to the default instance and now report its typed-function own properties (`_typedFunctionData`, `name`, `signatures`), as the mathjs exports do. `pow` of a matrix that is not square throws the plain mathjs `Error` (it was a `RangeError`), and `pow` of a 0 x 3 matrix gives the mathjs result. A linear-algebra call now keeps the guard digits of an instance BigNumber (`pow(unit('5 cm'), bignumber(2.5))` under `predictable: true` differed from mathjs in the last digit), and the collection hint of a mathjs dispatch error (`Function 'slu' doesn't apply to matrices. ...`) is no longer rewritten to the plain wrong-type message.

### Fixed

- **compat `distance` and `intersect` match mathjs 15.3.0 (#1792):** on a compat instance (`create(all)`), in the expression parser and as the named exports, both functions now run the mathjs algorithms. `distance` squares and sums in the mathjs order, so `distance([-21, -230, -2141], [-1234, -3122, -1242])` is `3262.396971553278` (it was `3262.3969715532785`), and an overflowing input or an `Infinity` next to a `NaN` gives the mathjs `Infinity` / `NaN`. `intersect` accepts row and column vectors and mixed Matrix/Array arguments and returns a Matrix where mathjs does, divides by zero as mathjs does for a line parallel to a plane (it returned `null`), honours the instance `relTol` / `absTol`, and keeps `bigint` and `Fraction` coordinates in their type. Wrong-type errors carry the mathjs `actual:` label (`identifier | string`, `number | identifier`, `bigint`, `Chain`). The native `distance` and `intersect` of `@danielsimonjr/mathts-functions` are unchanged: their overflow-safe scaling, the IEEE rule for an infinite coordinate and the `null` for a parallel plane are deliberate.

### Fixed

- **Set functions keep compareNatural ordering for mixed scalars (#1793):** every mathjs set operation that orders or compares elements (`setCartesian`, `setDifference`, `setDistinct`, `setIntersect`, `setIsSubset`, `setMultiplicity`, `setPowerset`, `setSize`, `setSymDifference`, and `setUnion`) on `create(all)`, named exports, `evaluate`, and DenseMatrix now runs through the activated mathjs factories instead of the typed JSON `naturalCompare` paths, so Complex, Fraction, and BigNumber multisets match mathjs 15.3.0.

### Fixed

- **compat `gcd` / `lcm` / `invmod` dispatch as mathjs 15.3.0 (#1785, #1836, #1839):** on `create(all)`, as named exports, in the expression parser and in a chain. mathjs has no bigint signature for `gcd` and `lcm`, so a bigint converts to a number first: `gcd(12n, 8n)` is the number `4` (compat returned the Fraction `4/1` on the instance and the bigint `4n` from the named export), `lcm(4n, 6n)` is `12` (was `12n`), and a bigint outside the safe-integer range is the mathjs `TypeError`. Fraction no longer mixes with BigNumber (`gcd(fraction(12), bignumber(8))`, `xgcd(fraction(36), 163)`, `invmod(fraction(7), 5)` throw the mathjs `TypeError`; they returned a value), the named `gcd` throws `ArgumentsError` for a nested collection, and the "Too few arguments" / "Unexpected type" messages list the types in the mathjs order. The native functions keep their exact results (`gcd(12n, 8n)` is `4n`): only the mathjs convention differs, so the translation is in compat, which builds the three functions from the mathjs factories on a typed registry with the mathjs conversions (`factory_compatBridge`).
- **compat `DenseMatrix.map` / `forEach` keep the error of a plain callback (#1785):** every error of a dense `map` was rewritten as `TypeError: Function map cannot apply callback arguments ...` with the first element as the reported value, so `matrix.map(() => { throw new RangeError('x') })` lost its class and `gcd(matrix, 2.5)`, `lcm(matrix, 2.5)`, `bitAnd(matrix, 1.5)`, `leftShift(matrix, 1.5)` reported that text in place of their own error. As in mathjs, only a typed-function callback is wrapped now, with the arity and the message of mathjs (`... to function sqrt: Cannot convert "a" to a number`).
- **The mathjs v15.3.0 mocha oracle never runs mathjs code in place of compat (#1785, #1836):** `compat/scripts/mathjs-unit-oracle-loader.mjs` redirects every mathjs `src/` module that the pinned unit tests import to the built compat, including `src/utils/is.js`, `src/utils/object.js` and `src/type/unit/physicalConstants.js`, which it used to let through, and it refuses any other `src/` import with an error. `run-mathjs-unit-oracle.mjs` fails when mocha prints no tally or the checkout is not mathjs 15.3.0. Tallies against compat: matrix 820 passing / 4 pending / 0 failing, units 204 / 1 / 0. New tests compare with the `mathjs` package itself (`number-theory-parity-1836`, `matrix-map-callback-errors-1785`) and pin the loader without the mathjs sources (`mathjs-unit-oracle-loader`).
- **functions: the callback error of `map` reads "Function map cannot apply callback arguments" (was "AnyFunction map ...").**

### Fixed

- **Compat matrix model (#1785):** `DenseMatrix`/`ImmutableDenseMatrix` `get` takes one array index; `subset` rejects a bad arity with `SyntaxError`; a `1×3×1` unsqueeze and an empty index match mathjs; `sparse(matrix)` clones CSC `_values`; `subtract(BigNumber, boolean)` stays a BigNumber.

### Fixed

- **compat: the arithmetic and bitwise functions dispatch as in mathjs 15.3.0 (#1787):** on an instance of `create(all)`, the 45 arithmetic and bitwise functions (`add`, `subtract`, `multiply`, `divide`, `mod`, `pow`, `sqrt`, `cbrt`, `nthRoot`, `exp`, `expm1`, `log`, `log2`, `log10`, `log1p`, `abs`, `sign`, `square`, `cube`, `unaryMinus`, `unaryPlus`, `ceil`, `floor`, `fix`, `round`, `gcd`, `lcm`, `xgcd`, `invmod`, `hypot`, `norm`, `dotMultiply`, `dotDivide`, `dotPow`, the four `*Scalar` functions and the seven bitwise functions) are now built from the mathjs factories of the functions package, with the classes of the instance and the signature tables of mathjs. Before, each was a shim over a native function, and an operand combination that the shim did not list took another path than in mathjs: `gcd([15, 25])` threw, `subtract(fraction, bignumber)` computed where mathjs throws, `addScalar(fraction, 2)` threw "Invalid argument", an Array of bigint came back as Fractions, and `log2(6, 6)` returned a value where mathjs rejects the second argument. A sweep of every function over every single operand and every pair of operands of twelve types, on eight configs (123,120 calls), now differs from mathjs in 24 calls, where it differed in 55,881: the three `gcd` calls on a matrix of two dimensions throw the mathjs `ArgumentsError` with the mathjs message, but the class has the shape of the MathTS error framework.
- **compat: the named arithmetic and bitwise exports are the functions of the default instance (#1787, #1848):** in mathjs a named export such as `import { mod } from 'mathjs'` is the function of the default instance. The 45 named compat exports were the native functions or older shims and differed from mathjs in 6,013 of the 15,390 calls of the sweep (default config); `mod(8, fraction(3))` threw "Invalid argument" and `mod(true, bignumber(3))` returned a number. They now forward to the functions of the default compat instance, keep their declared types and typed surface, and differ only in the three `gcd` calls below.
- **compat: dispatch errors carry the mathjs type lists and `data` (#1787):** a `TypeError` of a failed dispatch lists the expected types in the order of typed-function 4.2.1, names `identifier` among the actual types (`cross('a', 'b')` reports `identifier | string`, `sin(null)` reports `identifier | null`), has the `data` property of typed-function, and says "Function 'sqrt' doesn't apply to matrices" for a collection argument. Functions outside the 45 that wrap a native typed function get the same lists at one boundary, which also gives a `Chain` argument the `Chain` label, covers the number fast path of a wrapped function (`column(NaN)` reports `number | identifier`), knows the public name of a function behind an adapter (`diag('a')`, `map('a')` report `identifier | string`), orders the `expected:` list by the mathjs signature table of the function (`arg(null)`, `and(true)`, `bernoulli(null)`, `concat(1, null)`), and leaves the hand-written `compareText` error of mathjs without `data`; among the typed errors that 240 functions throw for ten argument lists, the differences from mathjs went from 404 of 1,442 to 265, which come from functions outside the 45 whose signature sets or argument checks differ from mathjs; `distance` and `intersect` use that boundary instead of their own relabelling, and `intersect` calls the compat `subtract` directly now that an Array of bigint keeps its type.
- **compat: BigNumber results keep their last digits on an instance with a config (#1787):** a method of the BigNumber class of an instance that was created with a config applied that config again in every nested call, which reset the guard digits of the native computation: `bignumber('2.5').ln()` ended in `...8813` instead of `...882`, and `log`, `log2`, `expm1`, `pow` and `nthRoot` were off in the last digit. Only the outermost call applies the config now.
- **compat: the Complex class has the complex.js arithmetic (#1787):** `add`, `sub`, `mul`, `div` and `pow` of two Complex values treat a non-finite operand as the point at infinity in every compat path, and the constant `i` is an instance of that class, so `multiply(i, Infinity)` and `divide(i, 0)` give `Infinity + Infinity i`.
- **compat: the mathjs unit tests of the arithmetic and bitwise functions run against compat (#1787):** `compat/scripts/run-mathjs-unit-oracle.mjs arithmetic1787` runs the 44 files of `test/unit-tests/function/{arithmetic,bitwise}` of mathjs 15.3.0 and `special/zeta.test.js` against the built compat: 996 passing, 4 pending, 0 failing.
- **compat: the named relational exports and the Unit division follow mathjs (#1787, #1788):** the named `equal`, `unequal`, `equalScalar`, `deepEqual`, `compare`, `larger`, `smaller`, `largerEq` and `smallerEq` forward to the functions of the default instance, like the 45 arithmetic and bitwise exports; they were the native functions behind a Unit adapter: `equal(fraction(1, 2), bignumber(2))` returned `false` where mathjs throws the implicit-conversion error, `equal(fraction(1, 2), complex(1, 2))` threw "f.toNumber is not a function", and the type error of `equal(unit('5 cm'), 0.5)` named `equal` instead of `equalScalar`. Of 1,089 calls over eleven operand types, the named exports differed from mathjs in 527 and now differ in 350, all of which the instance functions share. `Unit.prototype.divide` takes the `divideScalar` of the instance for a Fraction, bigint or Complex magnitude, so a unitless quotient of bigint magnitudes is the number of mathjs and a Unit divided by a scalar keeps its simplification flag (`skipSimp`). The product of two valueless Units without a denominator is labelled `m s`, not `(m s)`, `new DenseMatrix(5)` reports `Unsupported type of data (number)`, and `reshape([bignumber(1), 2, 3, 4], [2, 2])` keeps the numbers numbers instead of making them BigNumbers, as in mathjs. The superseded statistics adapters of G02 and #1785 and the `compare` adapter of G06, which nothing called since #1788, are removed.
- **compat: `create` takes the inputs of mathjs 15.3.0 `create` (#1853, breaking):** mathjs imports `Object.values(deepFlatten(factories))` into a bare instance; compat now does the same through the factory loader of the functions package. `create()`, `create({})`, `create([])`, `create(null)` and `create(1)` are the bare instance (`config`, `import`, `create`, the event methods and the type tests), where compat gave the complete instance or threw; `create(create(all))`, `create({ foo: 1 })`, `create({ ...all, foo: 1 })` and `create({ precision: 20 })` throw `TypeError: Factory, Object, or Array expected`, where compat built an instance with the old arithmetic wrappers; a `null` among the values throws the TypeError of mathjs; a missing dependency of a selection (`create([createAdd])`) throws the plain mathjs `Error` when the function is read; and `create` of an instance takes its first argument as the config and ignores a second one (`math.create({ answer }, { number: 'Fraction' })` gave a `Fraction` instance with `answer`). A selection of dependency bundles (`create({ addDependencies })`) holds the mathjs-factory functions, as before.
- **compat: a native matrix operand takes the mathjs signature (#1853):** a `DenseMatrix` or `SparseMatrix` of `@danielsimonjr/mathts-matrix` (of any copy of the package) passed to one of the 45 functions becomes the compat matrix of the same data and storage first. It used to take the earlier hand-written wrappers: `add` of two native matrices returned an Array, `sqrt` of one threw, `norm` was one ulp off and `divide` returned a native matrix. Over 7 native operands with 12 others, alone and in pairs, the results equal those of mathjs for the same data, except where a compat matrix of that data differs as well (`pow` of a matrix that is not square throws a `RangeError` where mathjs throws an `Error`, `rightLogShift` of a BigNumber and a 0 x 3 matrix has the size `[0]`) and the class shape of `ArgumentsError` and `DimensionError`.
- **compat: the named `mad` and the `shims` arithmetic are the functions of the default instance (#1853):** the named `mad` export was a compat adapter of G02; it is the `mad` of the default instance now, the mathjs kernel of #1788. The arithmetic members of the `shims` namespace (`shims.add`, `shims.divide`, `shims.gcd`, ...) are the named exports. The compat `pinv` takes the `divide`, `multiply` and `add` of its instance. The earlier arithmetic wrappers and their helpers, which nothing called any more, are removed, and so is the `createCompatPow` export.

### Fixed

- **setDifference mixed-type order matches mathjs (#1793, challenge #1833):** `create(all).setDifference([1, complex(2, 2), 3], [1])` returns `[2 + 2i, 3]`. `setUnion` and `setSymDifference` use the same `compareNatural` factory path, including named exports and `evaluate`.

### Fixed

- compat unit parity with mathjs 15.3.0 (#1784): `to` broadcasts over Array and Matrix, `toBest` defaults to the 1.2 prefix offset, `Unit` and `unit()` accept NaN and +/-Infinity, `Unit()` without `new` throws a `SyntaxError`, `Ah` is 3600 C, `Unit.parse` uses the mathjs grammar (implicit multiplication after a solidus, affine units in compounds, `SyntaxError`), a valueless unit times or divided by a BigNumber, Fraction or Complex keeps its prefix, `Unit.createUnitSingle` can redefine names that only native core ships, an assigned `Unit.isValidAlpha` reaches `createUnit` and `parse`, `VAR` has its imaginary scale, and complex magnitudes divide as complex.js does.

### Fixed

- compat JSON `replacer`/`reviver` round-trips `Parser`, `Chain`, and `Help` with mathjs 15.3.0 parity (#1782).

### Fixed

- **Compat evaluate uses mathjs factory compile for sandbox errors (#1777):** `create(all)` now compiles parsed nodes with the instance `mathWithTransform` namespace (via `node._compile`), matching mathjs 15.3.0 instead of the tree-walking compiler that reported `Undefined symbol "constructor"` for bare forbidden names. Adds object-literal key guards for keys parse would silently drop, valueless-unit symbol handling for names such as `chain`, and plain-function wrappers on `mathWithTransform` for the security surface scan. **`functions`:** exports `compatFactoryReducerScope()` so the factory compile path uses the same module reducers as tree unsafe evaluate.

### Fixed

- **Compat matrix model matches mathjs 15.3.0 (#1785):** `DenseMatrix`, `ImmutableDenseMatrix`, and `SparseMatrix` on `create(all)` use compat-only prototype wrappers (constructors without `new`, deep `clone`, `transpose` datatype, sparse CSC growth/`get`/`set`/`toJSON`/`fromJSON`/`Symbol.iterator`, Fraction/BigNumber datatypes). Jagged nested-array operands for `add`/`subtract`/`gcd` stay on the factory path instead of coercing to rectangular `DenseMatrix`.
- **Matrix factory promotion (#1785):** `matrix`/`sparse`/`transpose`/`clone` re-wrap bridge matrices with compat prototypes; `Index` dimensions use compat `ImmutableDenseMatrix`; `gcd` uses the mathjs-shaped factory; logical `or`/`xor` use bridge `DenseMatrix`/`SparseMatrix`; `max`/`min`/`sum` return scalars for 1-D matrices along dimension 0.
- **`DenseMatrix#create` scalars (#1785):** compat dense `create` returns a scalar unchanged (mathjs `reduce` parity) instead of wrapping numbers as matrices.
- **Immutable / sparse subset guards (#1785):** `ImmutableDenseMatrix` inherits immutable `min`/`max` and mathjs-shaped get/subset errors; sparse pattern `subset` and scalar-replacement checks match mathjs messages.
- **`matrix`/`sparse` factory routing (#1785):** compat overloads (`matrix('dense','number')`, identity clone) and arity rejections align with mathjs 15.3.0.
- **`compatDecimalResult` + gcd (#1785):** core `Fraction` results from `factory_gcd` promote via `numerator`/`denominator`, fixing `gcd(12, fraction(8))`.
- **Map / matrixFrom / range / statistics (#1785):** `mathjs-parity-1785-surfaces` adds jagged `map`, dense `matrixFromRows`/`matrixFromFunction`, range zero-step guard, mixed-type max/min scalar routing, empty `sum`, and reshape message/BigNumber fixes; sparse subset scalar `get` and instance `BigNumber` `valueOf`.
- **Range includeEnd / Fraction ranges / subset shapes (#1785):** preserve trailing `range` booleans under BigNumber promotion; compat fraction `range` loop; legacy vs modern `subset` GET matrix shapes; `null` default array assignment; `concat` BigNumber dimensions.
- **Compat CI tests (#889):** the unary fast-path counter suite runs in its own `bun test` process (`scripts/bun-test.mjs`) so `mock.module` on `@danielsimonjr/mathts-functions` installs before shims load; vitest keeps a hoisted `vi.mock` twin in `unary-fast-path.vitest-spec.ts`.
- **Compat coverage (#1785):** focused `compat/tests` suites exercise matrix-model adapters (dense/sparse/immutable, G09 subset, G02/G06/error wrappers, and `create(all)` wiring) so `compat` line coverage stays above the 95% floor.

### Fixed

- **Compat `help()` matches mathjs 15.3.0 embedded docs (#1776):** resolve documentation from constant values and function references via live `mathWithTransform`, use safe embedded-doc lookup (including `compatBlockResultSet`), typed arity errors, and batch `evaluate` on doc example lists with shared assignment scope.

### Fixed

- **Compat `format` / `print` (#1778):** Instance `format` no longer injects `config.precision` into options objects that omit it, restoring mathjs engineering notation and fixed complex output. `format(bignumber)` with no second argument still uses instance precision; arity errors delegate to typed-function. `print` converts Matrix value containers to arrays, only intercepts two- and three-argument calls (so arity checks run), and keeps trailing-period templates intact.

### Fixed

- **Chain prototype inheritance (#1783):** The chain `Proxy` now falls through to the target's prototype chain for names that are not math functions, so inherited properties (as on `Object.prototype` in mathjs's unit test) remain visible and are not reported as own properties.

### Added

- CI fails when a package's built exports differ from the published tarball at the same version and no changeset names the package (#1573).

### Fixed

- **Unpublished surface check (#1573, #1771):** compare every `package.json` export subpath (not only `.`), parse package names strictly from changeset YAML frontmatter, treat `npm pack` `ETARGET` like `E404`, fail when no package was actually compared unless every comparable skip is a registry miss, skip both-side import failures only for worker entries, continue after per-entry import errors, and run only on `pull_request` with unit tests pinned in CI.

### Fixed

- **Meta-API parity with mathjs 15.3.0 (#1575):** align `Chain` (`type`, `value`, `toJSON`, `fromJSON`, `format`-based `toString`), instance `format` default `precision` and BigNumber precision arguments (including `evaluate('format(pi, 3)')` with `number: 'BigNumber'`), instance `create(config)` (not factory maps), module `create` rejection of non-factory inputs, lazy factory `import` for missing dependencies, reviver errors on malformed `BigNumber`/`Complex` tags, and Fraction bare `JSON.stringify` string `n`/`d`. Differential coverage in `compat/tests/parity/g20-meta.test.ts` and `challenger-g20.test.ts`.
- **Argument-count and constructor-error parity (#1575):** the too-few-arguments errors of `add`, `subtract`, `transpose` and `det` now name the first missing argument index like mathjs (`transpose()` reports `index: 0`), `solveODE` gains the missing `function, Array, Matrix` and `function, Array, Matrix, Object` signatures (mathjs returns arrays for them), and calling `Chain` without `new` throws the mathjs `SyntaxError` ("Constructor must be called with the new operator"). Branch coverage in `compat/tests/parity/g20-adapter-branches*.test.ts`.

### Fixed

- **Match complex.js non-finite `Complex` arithmetic on the compat instance (#1589):** compat-only wrappers apply complex.js 2.4.3 Riemann-sphere rules for `add`/`subtract`/`multiply`/`divide`/`dotMultiply`; `freqz` and `zpk2tf` are built with those wrappers for polynomial work (including gain-type rejection under `number: 'BigNumber'`); and `evaluate` routes `zpk2tf`/`freqz` through the instance shims. Native critical packages keep IEEE `Complex` semantics. Doc sweep runs each embedded example on a fresh pair and skips stateful `config` docs so `known-gaps/` cannot mask fixed `zpk2tf` rows.

### Fixed

- **`__PKG_VERSION__` is defined when Bun evaluates `core`/`plot`/`workbook` source (`docs:functions`):** tsdown injects `__PKG_VERSION__` into `dist`; `bun test` sets it on `globalThis` via preload. `docs:functions` ran Bun against `src/` (root `tsconfig.json` `paths`) with neither define, so `export const VERSION = __PKG_VERSION__` threw `ReferenceError` and the pre-commit hook failed. Source now falls back to `globalThis.__PKG_VERSION__`, and `bun tools/run-docs-functions.mjs` passes `--define`. Dist output is unchanged (tsdown still inlines the package version).
- **`toTex` unit names and logical operator spacing (#1577, #1578):** Compat `parse(expr).toTex()` matches mathjs 15.3.0: valueless unit names render as `\mathrm{…}` (`deg` as `^\circ`) when the name is not on the mathjs instance, and boolean operators use mathjs spacing (`true\wedgefalse`, `\negtrue`, `true\veebarfalse`) via a thin compat parse/`Unit` adapter. Native expression output is unchanged; rendering unit names as `\mathrm{}` natively remains a possible follow-up scoped to mathjs's unit-name set. Root cause: core's unit table is wider than mathjs's (338 vs 251 names), native `unit(2,'c')` accepted the speed-of-light symbol mathjs rejects, and native `unit(2,'ton')` threw `AmbiguousUnitError` where mathjs maps `ton`/`tons` to the US short ton — compat pins `Unit.UNITS`/`isValuelessUnit` to the mathjs oracle through a proxy, maps `ton`/`tons` to `shortton` in `unit()`, and rejects bare `c` in `unit()`.

### Fixed

- **Populate compat `expression.transform` and `mathWithTransform` (#1572):** Wired all 26 mathjs transforms onto `instance.expression.transform` and populated `instance.expression.mathWithTransform` with every instance function (the 26 replaced by their transform versions, `apply` reading the `mapSlices` transform like mathjs's `formerly: 'apply'`). The compat evaluator scope now overlays the one-based `expression.transform.apply` for `evaluate`, `compile`, and `parse`, and parsed ASTs resolve it via `getMathNamespaceBinding` so it is not blocked as `Function.prototype.apply`.

### Changed

- **`eigs` mathjs 15.3.0 quirks live in compat only (#1561):** Public native `eigs` stays `correctEigs` (matrix `eig`). The mathjs 15.3.0 factory port lives in `compat/src/mathjs-eigs/` and is bound on `create(all)` so `@danielsimonjr/mathts-functions` is not the home of mathjs quirks. BREAKING (compat): instance `eigs` matches mathjs 15.3.0 including loose `precision`; native `eigs` keeps unit-normalized vectors and the real-part value order.

### Fixed

- **native bug — symmetric `eig` at huge scale (#1561):** Rayleigh-quotient refinement after hqr2 recovers a small eigenvalue beside a 1e15 diagonal (mpmath: exactly 5; was 4.992). Runs only when the spectrum already spans ≥1e6 and a real eigenvalue is ≤1e-6 of the spectral radius, so clustered/repeated spectra and `eigenvectors: false` on ordinary matrices keep the previous path. `matrix/src/operations/eig.ts`.

### Fixed

- **Auto-resize matrix on indexed assignment (#1557):** compat matches mathjs 15.3.0 for growing indexed assignment (`e = []; e[1, 1:2] = [5, 6]; e[2, :] = [7, 8]` → `[[5, 6], [7, 8]]`, and 1-D `a = []; a[3] = 4` → `[0, 0, 4]`), for the assignment **return value** when the RHS is reshaped to the index (e.g. `e[:, 2] = [9, 9]` → `[[9], [9]]`), and for **zero-sized** index writes on an empty matrix (they throw the same `shape mismatch` / `Dimension mismatch` errors as mathjs instead of silently no-oping). Parity is covered by `compat/tests/parity/g09-resize-assign.test.ts` and the challenger differential rows in `compat/tests/parity/challenger-g09-findings.test.ts`; the fix is compat-only (`mathjs-parity-g09.ts` wraps `subset` and patches bridge-matrix assignment).

### Fixed

- **Inverse trig at infinity and Complex `acsch` (#1558, #1560):** `Complex.asin(±∞)` multiplied a real `∞` by the zero of `-i` and returned `NaN`; it now uses the C99/`cmath` values (`±π/2 + i∞`). `acos` is `π/2 − asin`, so `asec(0) = acos(+∞) = −i∞`. `Complex.atanh(±∞)` overflowed the unscaled divide; it now returns `±0 + iπ/2`, so `acoth(0)` is `iπ/2` rather than `NaN`. `acsch(complex)` called missing `Complex.acsch` and now uses `inverse().asinh()`. mathjs `acsc(0)`/`asec(0)` = `∞i` stays in compat adapters. Tests: `core/tests/types/complex.test.ts`, `functions/tests/g08-inverse-special-zero.test.ts`.
- **Inverse trig/hyperbolic mathjs parity on `create(all)` (#1558, #1559, #1560):** Compat matches mathjs 15.3.0 for branch cuts, large magnitudes, and signed zeros via `compat/src/complex-js-inverse-hyperbolic.ts` (complex.js 2.4.2 adapters). Tests: `compat/tests/parity/g08-inv-hyperbolic.test.ts`, `adversarial-g08.test.ts`.

### Fixed

- **`Unit` `Numeric` is the live numeric classes (#1555):** `new Unit(bignumber, unit)` and `new Unit(fraction, unit)` type-check. The old `Numeric` union used duck types (`div`/`times` with a wide operand, Fraction `n`/`d`/`s`) that the live `BigNumber` and `Fraction` classes do not satisfy.

- **G07 typed logical truthiness is type-aware (#1555):** `isTruthy` used `!!x`, so a zero Unit/Fraction/Complex/BigNumber was truthy in mixed `any, any` and variadic rows, and `not(fraction)` converted through Complex. Truthiness now follows the stored numeric value (Fraction by numerator; Unit by `value`, including 0 degC). `nullish({}, 2)` still returns `{}` natively (a non-nullish left value); compat still throws like mathjs 15.3.0.

- **G07 typed logical bugs (#1555):** `nullish` lacked a `Fraction` row, so typed-function conversion treated a Fraction as Complex; it lacked collection rows, so `nullish` on arrays was not element-wise; `not`/`and`/`or`/`xor` treated every `Unit` as truthy because `!!unit` ignores the numeric value. Typed logical now adds `Fraction` and `Unit` nullish rows, spreads `collectionBinaryRows('nullish')`, registers `Unit` truthiness from `value`, and keeps `null`/`undefined` rows before `any, any`. `nullish({}, 2)` is not changed here (mathjs 15.3.0 throws; compat factory keeps that quirk).

- **G07 `nullish` and logical `Unit` compat parity (#1555):** `mathts-compat` `create(all)` binds factory `nullish`/`not`/`and`/`or`/`xor` for mathjs 15.3.0 (`nullish({}, 2)` throws). Fraction `format` (`2/1`) is G15 (#1721), not this change.

### Fixed

- **Preserve BigNumber/Fraction/Complex types (#1554):** compat `pinv`, `bernoulli`, `unaryPlus`, and `compare` now preserve BigNumber, Fraction, and Complex inputs and honor `config.number` through `evaluate` instead of collapsing to `number`. `pinv` of a numeric Array / DenseMatrix / SparseMatrix follows the mathjs factory rank-factorization (a singular 1×2 matrix throws the mathjs determinant error), `bernoulli` reproduces the mathjs recurrence exactly for every index type (including early returns for `0` / `1` / odd indexes and float overflow to `±Infinity` / `NaN`), `compare` rejects Complex operands and mixed BigNumber / Fraction pairs with the mathjs errors, and `unaryPlus` rejects a non-numeric string with the mathjs `SyntaxError`. Compat-only adapters: the native `functions` / `matrix` behavior is unchanged.

### Changed

- **`schur` / `sylvester` / `lyap` / `solveODE` mathjs 15.3.0 parity in compat only (#1553, #1584):** `create(all)` runs the four through `compat/src/mathjs-parity-g05.ts` — `schur` is the mathjs unshifted QR iteration (oracle diagonal order, subdiagonal residue kept, BigNumber matrices accepted; BigNumber convergence uses the in-tree lexicographic `eigs` 2-norm matching mathjs's `_matrixNormTwo` sort quirk; Complex Schur uses in-tree Householder QR), `sylvester`/`lyap` are the activated factories wired to that `schur`, native `DenseMatrix` `schur` uses the same path as arrays, and `solveODE` ports the mathjs adaptive Runge-Kutta factory with initial step `(tEnd - tStart) / 1`. Native Francis-QR `schur` in `@danielsimonjr/mathts-matrix` and the scipy-style `solveODE` are unchanged. No runtime `mathjs` import. BREAKING (compat): instance `schur` diagonal order and `solveODE` step grid now match mathjs 15.3.0.

### Changed

- **Compat binds the mathjs-shaped factories (#1550, #1583, #1587, #1588):** Bound `create(all)` and the compat named exports to the `functions` factories for `ceil`/`floor`/`round`, `identity`, `ones`/`zeros`, `unaryMinus`/`unaryPlus`, `nthRoot`, `compare`, `arg`, `std`, `variance`, `mad` and `expm`, and re-dispatched the untyped mathjs variadic statistics signatures. `ceil(x, n)` and `identity(m, n)` accept their second argument, `ones(n)`/`zeros(n)` return a Matrix, `expm(Array)` returns a DenseMatrix, `mad` keeps the mathjs result unit, `count(true)` is `4`, `arg`/`compare` keep BigNumber and Fraction operand types, and lone `add`/`multiply`/`subtract` calls plus extra arguments and Fraction arguments on the trig/log/exp surface now throw the mathjs `TypeError`s. Complex `variance`/`std` on the compat instance use the mathjs `diff * diff` rule via adapters in `compat/` only (native `functions` statistics stay NumPy-correct). BREAKING: extra/missing arguments and trig on Fractions now throw matching mathjs errors; `ones(n)`/`zeros(n)` return a DenseMatrix instead of a `number[]`; compat `std`/`variance` of Complex data return Complex as mathjs does.

### Fixed

- **Fraction `ceil`/`floor` ignored the digit count (#1550):** `Fraction.ceil(places)`/`Fraction.floor(places)` existed without using `places`, so `ceil(fraction(1,3), 2)` returned `2/1`; they now scale by `10^places` exactly like fraction.js, and a negative count throws the fraction.js `RangeError`.
- **Complex `ceil`/`floor` ignored the decimals argument (#1550):** `Complex.ceil(decimals)`/`Complex.floor(decimals)` existed without using `decimals`; they now scale by `10^decimals` (fractional and negative counts included), so `ceil(complex(1,2), 0.5)` matches mathjs.

### Fixed

- **Docs-only CI runs package documentation tests with that package's Vitest config:** the root config only includes `tests/docs`, `tests/integration`, and `tests/wasm`, so files such as `functions/tests/docs-reference-completeness.test.ts` exited with "No test files found" on every docs-only pull request.

### Fixed

- **Docs-only CI writes the export-surface file before the functions-doc check:** `docs:functions:check` fails when `docs/Architecture/package-export-surfaces.json` is absent, and that file is generated by `docs:deps` rather than committed. The docs-only Test job now runs `docs:deps` after the build and before that check.

### Fixed

- **`string()` with no arguments returns `''` (#1775):** the compat instance followed mathjs 15.3.0's typed `''` signature — calling `string()` no longer returns `'undefined'`, and `string(1, 2)` / `string(1, 2, 3)` now throw the mathjs `TypeError: Too many arguments in function string (expected: 1, actual: N)` instead of silently converting the first argument. All existing conversions (boolean, null, string, array/matrix element-wise, number, BigNumber, Complex, Unit, Fraction) are unchanged.

### Fixed

- **Fraction fraction.js parity (#1779):** The compat instance exposes the mathjs 15.3.0 `Fraction` type (fraction.js with `s`/`n`/`d`, decimal `toString()`/`valueOf()`, and string `toJSON`), routes `fraction()` through that type, and patches unit denormalization so `fraction(unit(...)).toNumeric(...)` matches the mathjs unit tests.

### Fixed

- **Error classes and message text match mathjs 15.3.0 (#1773):** compat instance functions now throw the same error types and wording as mathjs for null scalars, arity mismatches, invalid conversions, unit/valueless-unit cases, matrix `map` hints on unary math functions, spectral `norm` rules, `bitNot` integer messages, `random` BigNumber bounds, and invalid `numeric` strings.

### Fixed

- **Constructors match mathjs 15.3.0 when `new` is missing (#1774):** the compat
  `Complex` and `BigNumber` are callable without `new` (`Complex(2, 3)` builds a
  Complex instead of throwing `Class constructor Complex cannot be invoked
without 'new'`), and the compat `Parser`, `Index`, `Range`, `Spa`,
  `ArgumentsError` and `DimensionError` throw the mathjs
  `SyntaxError('Constructor must be called with the new operator')` on a
  new-less call. The compat `Complex` constructor also takes every complex.js
  form — `(re, im)`, `{ re, im }`, `{ r, phi }`, `{ abs, arg }`, a two-element
  array and the complex.js string form, with `SyntaxError('Invalid Param')` for
  invalid input — and `Complex.fromPolar` follows the mathjs argument rules
  (`{ r, phi }`, angle Units, the mathjs error messages). Arithmetic on nested
  arrays with BigNumber leaves keeps the scalar type instead of failing in the
  numeric matrix backend, and `pinv` of a BigNumber returns a compat BigNumber.

### Fixed

- **`Complex` `valueOf` and `format` match mathjs 15.3.0 (#1781):** compat now sets `valueOf` to the string form (not magnitude) and uses mathjs ratio-based epsilon rounding plus numeric precision shorthand in `format`.

### Fixed

- **Unified compat BigNumber class (#1780):** Per-instance `InstanceBigNumber` from `create()` wires `setCompatDecimalBigNumberCtor` so `compatDecimalResult`, bitwise NaN shifts, and `evaluate()` emit the same constructor as `math.bignumber()`. Lazy `bignumber` skips the generic config wrapper. `diag`/`range` promote structural zeros and mixed bounds; nested vector/matrix args detect BigNumber datatypes. `arg` uses configured full-precision `pi`; `log2` exacts small powers of two; bitwise shifts handle `±Infinity` pairs; `bignumber(bigint)` keeps full integer precision.
- **BigNumber decimal.js trig (#1780):** `compat-bignumber-trig.ts` routes unary trig for BigNumber operands through `decimal.js`, preserving each instance's constructor (including mixed-precision `create()` children). `compatDecimalResult` no longer re-wraps compat decimals with the last `create()` ctor.

### Changed

- **Compat matches mathjs on `zeta`, `symbolicEqual`, and `range` (#1585):** `create(all)` uses mathjs 15.3.0 adapters in `compat/src/mathjs-parity-1585.ts` (mathjs zeta quirks, simplify-only `symbolicEqual`, BigNumber `range` string/`includeEnd` behavior). Native `@danielsimonjr/mathts-functions` stays more accurate; `docs/api/compat.md` documents the split. Parity is pinned in `compat/tests/parity/g18-parity.test.ts` and `compat/tests/parity/adversarial-g18.test.ts`; the pool sweep probes unary `zeta`.

### Fixed

- **`gamma` / `lgamma` / `factorial` of a bigint followed the BigNumber path:** same missing-`bigint` signature as `zeta`. Typed-function conversion prefers `bigint → BigNumber` when both `number` and `BigNumber` rows exist, so `gamma(2n)` was a `BigNumber` while `gamma(2)` was a number. Each now calls its number implementation through `bigintToNumber` (out-of-range bigints throw). `erf` already had no BigNumber row and already returned a number.

- **`zeta(bigint)` returned a BigNumber in default number config (#1585):** with no `bigint` signature, typed-function conversion sent safe integers to the BigNumber path, so `zeta(2n)` was a `BigNumber` while `zeta(2)` was a number. Root cause: missing `bigint` dispatch. `functions/src/special/zeta.ts` now calls `zetaNumber(bigintToNumber(s))`; out-of-range bigints throw as elsewhere.

### Added

- **Typed-package surface exports and decisions (#1567, #1568, #1569, #1570, #1571):** Exported canonical error/matrix/node classes, `docs`, lowercase constant aliases (`pi`, `e`, `tau`, `phi`, `i`), and 63 `create*` aliases; documented compat-only decisions for events, `all`/`expression`, and remaining factories in `docs/migration-guide.md`. `@danielsimonjr/mathts-core` exports `DimensionError` and `IndexError` for `instanceof` checks; `@danielsimonjr/mathts-functions` exports `ArgumentsError`, `FibonacciHeap`, `ImmutableDenseMatrix`, `Spa`, and the mathjs-named `create*` aliases of its 63 `factory_*` factories; `@danielsimonjr/mathts-expression` exports `docs`, a canonical `ResultSet` class, the 16 Node classes, and the ready-made `Parser`. Native typed arithmetic still throws `RangeError` on element-wise mismatches; compat maps those to mathjs 15.3.0 error shapes. Events (`on`/`off`/`once`/`emit`), the `all` bundle, the `expression` namespace, and the remaining mathjs `create*` / `*Dependencies` bundles stay compat-only.
- **Compat `evaluate('1; 2')` ResultSet wrap (G12 F3, #1556 overlap with G01):** the evaluate adapter wraps a semicolon block whose one visible value is a scalar as `ResultSet([value])`. Native `evaluate('1; 2')` stays `2`. Compatible with G01's `compatBlockResultSet` compiler gate (already-a-ResultSet is a no-op).
- **G12 compat exact parity with mathjs 15.3.0 (#1567, #1571):** compat `add`/`divide` broadcast errors, multi-statement `evaluate` `ResultSet` wrapping, module/instance `DimensionError` identity, and the `docs` map match the pinned oracle (`compat/src/g12-mathjs-parity.ts`, `mathjs-docs-15.3.0.generated.json`).
- **Native `ResultSet` guard (F6, root cause):** `isResultSet` / `type` live on prototype getters of the canonical `expression/src/ResultSet.ts` class so the package guard and typed dispatch still recognize block results.
- **Native parse/`Parser` identity (F7–F8, root cause):** default `parse()` and `createParser()` use the exported node classes and the exported `Parser` singleton so `instanceof` matches public exports (**good idea** for tooling and tests).

### Changed

- **Conflict-free shared records for parallel PRs (CI speed-up, item 4):** changelog entries move to `changelog-fragments/*.md` files that the release version PR assembles newest-first into `CHANGELOG.md` (`version-packages` runs `tools/release/assemble-changelog.mjs`), with a CI gate (`tools/test/check-changelog-fragment.mjs`) that requires one fragment per release-relevant PR — docs-only PRs stay exempt, and a direct `CHANGELOG.md` edit is still accepted while in-flight PRs transition. `tools/test/bundle-budget.json` records per-entry byte ceilings (`ceilingFor`: the next multiple of a 2%-scaled power-of-two step) instead of exact bytes, so ordinary size wiggle no longer rewrites the file while a real regression still fails CI. `compat/tests/parity/known-gaps.json` is split into one JSON file per issue group merged by `known-gaps/index.ts` (the merged record is byte-identical to the old file), and `compat/src/index.ts` moves its 177-name functions re-export list to `compat/src/function-reexports.ts` (one name per line, sorted) and its default-instance/named wrappers to `compat/src/named-instance-exports.ts`; the compat export surface is unchanged (1,156 exports before and after) and all 1,275 compat tests pass. Generated complete-export indexes (`docs/api/*.md`, `docs/reference/functions.md`) list one backtick-name per line so parallel PRs that add different exports no longer conflict in `docs/api/compat.md`; `docs:functions:check` still requires a byte-equal regeneration.

### Changed

- **Compat expression policy matches mathjs 15.3.0 by default (#1549, #1556, #1562, #1576, #1580):** `create(all)` enables assignment, function definitions, in-expression `simplify`/`derivative`/`parse`/`evaluate`/`compile`/`parser`/`help`/`config`, `ResultSet` block results, and declared function names; pass `{ safe: true }` to opt back into the MathTS sandbox. Native `evaluate` / `compileExpr` / `parser` stay safe by default with classic block return semantics (`ResultSet` only when `compatBlockResultSet` is set in the math scope). `create(all)` wraps a real per-instance `Unit` constructor (`wrapCompatUnitConstructor`, #1557) instead of rewriting `Unit.isValuelessUnit` on the shared core class. BREAKING (compat only): default `evaluate`/`parser`/`compile` no longer throw `Security:` (pass `{ safe: true }` to harden a call).

### Changed

- **CI wall clock (PR A, items 1/2/3/5, #1755):** Test, Coverage, Browser and Benchmark run in parallel with Compile & Lint (each job builds what it needs; check names unchanged); the Coverage job runs the Bun suite once — `bun run test:coverage` includes the root vitest suites and its teed log feeds the skip-budget parser — instead of `bun run test` followed by a second coverage run; `tools/test/run-vitest-node.mjs` runs `functions` as four `--shard` processes mixed with other packages on Node 22, and as one unsharded vitest with all CPUs first on Node 24+ (workflow wall is max of the two Test legs), then the other packages concurrently (default `RUN_VITEST_NODE_CONCURRENCY` 4) with `--maxWorkers` capped so total workers fit the runner, drains stdout so CI logs are not truncated, and prints a per-item summary table; assembly gains a matching `test:coverage` script so the single coverage run still executes the WASM node suite; and `bun run prepush` runs lint, format, code-docs (when `repo-tools` is installed), and bundle-budget locally, reporting skipped gates honestly.

### Fixed

- **G17 sparse structural zeros (#1582):** factory CSC sparse construction (`MathJSSparseMatrix` constructor, `set`, `resize`, `SparseMatrix.diagonal`) uses `isStructuralZero` so BigNumber, Fraction, Complex and Unit zeros are not stored (number entries keep exact `=== 0`, so `1e-100` stays stored; `-0` is dropped; `NaN` is kept). `sparseMatrixFromVectors` uses the same predicate. Gustavson sparse×sparse product, mixed `selectedMultiply` accumulators, and `matAlgo07xSSf` are unchanged versus main: cancelled numeric zeros stay as the CSparse pattern used by `slu`/`csAmd` (#1271). Typed CSC sparse add/subtract/multiply with Unit operands routes through factory matAlgo paths instead of `toArray()` element-wise walks that paired `Unit` with numeric implicit zeros. The public CSR `SparseMatrix` (`matrix/`) stays `Float64Array` with `!== 0` (numbers only).

- **Unit equality uses absolute SI, including affine offset (#1552):** `unitsEqual`, `unitCmp`, typed `compareNatural`/`compareUnits`, and `Unit.equals` compared scale-only `.value`, so `0 degC` was not equal to `32 degF` or `273.15 K`. They now compare `toSI().value` (exact for BigNumber and Fraction). Duck-typed units without `toSI` keep comparing `.value`. Number-valued unit ordering returns 0 when `coreEqual` is true, so `equal`/`compare`/`largerEq` agree on `0.1 m + 0.2 m` vs `0.3 m`. Root cause: `_normalize` applies multiplicative scale only; offset is applied in `to`/`toSI`. Compat still matches mathjs 15.3.0 (`false` for those pairs) through factory adapters.

- **Typed Unit relational compares values, not references (#1552):** `functions/src/typed/collection-binary.ts#unitsEqual` used `===` on non-number unit values, so two Units with equal BigNumber values were never equal. It now uses `coreEqual` on the normalized values. `unitCmp` coerced every value to `number`, breaking BigNumber ordering and silently ordering Complex units via `valueOf`; comparison delegates to `unitValuesCompare` (typed `BigNumber`/`Fraction`/`bigint` paths and an explicit throw when either value is Complex).

- **Unit equality and ordering on the compat instance (#1552):** `equal`, `unequal`, `equalScalar`, `deepEqual`, `compare`, `larger`, `smaller`, `largerEq`, and `smallerEq` route Unit–Unit pairs through the activated mathjs factories in `compat/src/unit-relational.ts` (for example `50cm == 0.5m` is true under `number: 'BigNumber'`, dimension mismatches throw `Cannot compare units with different base`, and `deepEqual` of two Units follows mathjs).

### Added

- **`docs/reports/`: archived parity and gap-analysis reports (2026-11-25):** the mathjs 15.3.0 parity gap analysis (issues #1549–#1589, tracker #1590) and the six-system parity review against NumPy, SciPy, PySR, Mathematica, Mathcad and MATLAB (issues #1592–#1713, tracker #1714), with per-reference deep reports and data tables. Index: [`docs/reports/README.md`](docs/reports/README.md). For numeric and symbolic correctness, the sources of truth are NumPy, SciPy, SymPy and PySR; Mathematica, Mathcad and MATLAB are feature references only.

### Changed

- **Documentation-only pull requests skip heavy CI steps:** A `Detect changes` job classifies pull request diffs; when every changed file is a Markdown file (`.md`) outside `.changeset/`, `.github/workflows/`, and `tools/ci/`, required jobs (Compile & Lint, Test 22.x/24.x, Coverage, Browser WebGPU smoke) still run and report success, but their heavy steps no-op so branch protection never stalls on pending contexts. Test (22.x) still runs `tools/ci/run-docs-only-tests.mjs` (README fences, async samples, examples smoke, export indexes, docs/reference sync, compat embedded-docs parity, README stats sync, and `docs:functions:check`). `tools/test/docs-only-ci-guard.test.mjs` fails when a new test reads Markdown at runtime but is missing from `tools/ci/docs-only-manifest.json`. Pushes to `main`, scheduled runs, and `workflow_dispatch` always run the full suite.

- **Fraction `format`, `string`, and Fraction-config `parse().toString()` parity (#1579, #1586):** `create(all)` routes `format` and `string` through thin compat wrappers that always show integral Fractions as `n/1` (including dense/sparse matrices, nested arrays, and Fraction unit magnitudes), map `string(fraction)` element-wise through fraction.js decimal notation (repeating and terminating caps of mathjs 15.3.0), interpolate `print` Fraction placeholders as `n/1`, normalize mathjs `print` wrong-arg errors, and print Fraction-config constants as `n/d` ratios in `parse(expr).toString()`. Native `core` / `expression` Fraction output is unchanged. Stale `known-gaps.json` pool rows removed where the oracle now matches. BREAKING: compat snapshots that expected `"2"`, float `string(fraction)`, or `1 / 3` parse text must expect mathjs forms.

- **Compat `version` reports the emulated mathjs version (#1581):** `version` is `"15.3.0"` on the compat instance, the named export, and the expression scope, and a `compatVersion` named export carries the compat package version; `help('version')` and other doc examples evaluate through the instance evaluator. BREAKING: code reading the compat package version from `math.version` must read `compatVersion`.

- **mathjs 15.3.0 sparse `isZero` and mixed `xgcd` messages (#1565, #1574):** sparse `isZeroScalar` matches mathjs `equalScalar(x, 0)` per type (number/Complex `nearlyEqual` with `relTol`/`absTol`, BigNumber `eq` or `nearlyEqualBigNumber`, exact Fraction). A Complex below `absTol` is dropped; `Complex.isZero()` is not used. Mixed bigint `xgcd` non-integer errors use the mathjs `xgcd: first/second argument … not an integer` text.

- **mathjs 15.3.0 G11 adversarial fixes (#1563–#1566, #1574):** mixed-type `mod`/`xgcd`/`invmod` and `stirlingS2` keep bigint results; compat `subtract` and `mod` bind mathjs factories; sparse `isZero` uses `equalScalar` tolerances; `sqrt`/`larger` refuse out-of-range bigint; `multinomial` overflow matches 15.3.0 (`NaN`).

- **mathjs 15.3.0 behavior parity (#1563, #1564, #1565, #1566):** Updated `multinomial` (varargs, zeros, 2-D Dimension mismatch throw), `catalan(bigint)` (exact bigint), sparse element-wise ops (`dotPow`/`dotDivide`/`divide` evaluate implicit zeros), and `bigintToNumber` safe-integer range checks. BREAKING: out-of-range bigint-to-number conversions and 2-D `multinomial` inputs now throw; sparse `dotPow`/`dotDivide`/`divide` with non-zero image of 0 return `DenseMatrix`.

### Fixed

- **Fraction sign fields, rational `pow`, and Unit BigNumber converter (#1551):** Root cause: MathTS `Fraction` stores `numerator`/`denominator` (sign in the numerator), while several native paths still read fraction.js `.s`/`.n`/`.d` (`undefined`). `isPositive`/`isNegative`/`isInteger`/`fix` now call `Fraction.isPositive()`/`isNegative()`/`isInteger()`. Native `pow` uses core `rationalPow` so a rational result stays a Fraction, including real odd roots of negatives (`(-8)^(1/3) = -2`). Compat still matches mathjs 15.3.0 on those negatives (principal Complex, or throw when `predictable`). `Unit.typeConverters.BigNumber` divides `numerator` by `denominator`. Compat `format` still prints whole fractions as `n/1` (mathjs quirk) and forwards `null`/`undefined`/primitives to native `format` instead of reading `.storage` on them.

- **Expression compile uses `scope.has`, not `get === undefined` (#1581):** a Map-like scope documents `has`/`get`/`set`. Native compile treated `get(name) === undefined` as a missing symbol, so `evaluate('pi', { pi: undefined })` threw `Undefined symbol "pi"` even when `has('pi')` was true (an explicit binding, including `Map.set('pi', undefined)`). Lookup now follows the Map contract: missing keys throw; a present key whose value is `undefined` returns `undefined`. This is a native correctness fix, not a mathjs-parity shim. Compat no longer injects a `mathjsScopedSymbols` flag.

- **The compat parity oracle is mathjs 15.3.0 (#1574):** `compat` pins the mathjs devDependency at 15.3.0, regenerates `compat/src/parity-names.generated.ts` from it, and a scheduled workflow (`.github/workflows/mathjs-oracle.yml`) opens an issue when npm publishes a newer mathjs. The full-instance differential harness (`compat/tests/parity/full-surface.test.ts`) compares every instance function and every embedded-docs example with the oracle under the default, `number: 'BigNumber'` and `matrix: 'Array'` configs.

- **`mod`, `floor`, `ceil`, `fix`, matrix result types, the stiffness hint, `csd`, `sampleN` and the Bluestein plan (#968):** `floor`, `ceil` and `fix` of a number or a BigNumber snap to the nearest integer within the live `relTol` and `absTol`, as mathjs 15.2.0 does. `floor(2.9999999999999996)` was 2 and is 3. The Array, `Float64Array` and matrix rows use the same rule, and `compat` and `evaluate` take the new results. A value that is far from an integer needs no `round` call: 1e6 values take 21 to 26 ms. The typed `mod` and the factory `mod` use one function (`modWithFloor`). `mod(0.3, 0.1)` was 0.09999999999999998 and is `-5.551115123125783e-17`. `mod(0, -4)` was `-0` and is `0`. `mod` differs from mathjs in two cases, because mathjs gives a wrong value there. Two integers give the exact remainder: `mod(1700006399999, 86400000)` is 86399999, and mathjs gives -1. A finite pair whose quotient is 2^53 or more also gives the exact remainder: `mod(1e22, 0.7)` is 0.15692866092049007 and `mod(1e308, 0.1)` is 0.06093288384329992, and mathjs gives 0 and -Infinity. The BigNumber row of `mod` takes the same snapped floor: `mod(bignumber('2.9999999999999999999999'), 1)` was 0.9999999999999999999999 and is -1e-22, as in mathjs. Two BigNumber integers, and a quotient that does not snap, keep the exact remainder (#1118). `modNumber` in `functions/src/plain/number/arithmetic.ts` has no caller and keeps the mathjs formula. `add`, `subtract` and `multiply` of an Array and a matrix return a matrix, and returned an Array. `add` and `subtract` of a dense and a sparse matrix return a `DenseMatrix`. In `multiply`, the Array takes the storage of its partner, so a sparse matrix times a 2-D Array is sparse. `multiply(sparse, [1, 1])` is a sparse column of size [2, 1], as in mathjs, and was a 1-D Array. `multiply([1, 1], sparse)` stays a dense vector (mathjs throws a dimension error). `divide` follows `multiply`. The generated `PublicAdd` type has the new rows. `compat` keeps its own wrapper and returns an Array for every pair (#993). The step-budget error of `solveODE` and `solveODESystem` named stiffness for a smooth oscillator. The hint now needs `mu * remaining / beta >= maxIter`: `mu` is the fastest decay rate of the linearised problem, and `beta` is the stability length of the method (RK45 3.3, RK23 2.5). An oscillation has `mu = 0` and gets no hint. A state above 200 values gets no hint, and an `f` that throws at the failure point never replaces the budget error. A BigNumber derivative that is NaN or infinite stops the run at once. `csd` and `coherence` take a transform of exactly `nperseg` points for each segment. They padded the segment to a power of two, so five samples gave an 8-point frequency grid. `csd` is a one-sided density: the bins between DC and Nyquist double, so `csd(x, x)` equals `welchPSD(x)`. The Hann window stays symmetric and the segments have no detrend, so a default call still differs from SciPy (#1371). `sampleN` rejects a count that is not a non-negative integer with a `RangeError`. `sampleN(2.5)` returned 2 values before. A count above 100000000 (`MAX_ALLOC_ELEMENTS`) rejects with `result too large` before any allocation; such a count worked before when memory allowed it. A Bluestein transform (a length that is not a power of two) keeps its chirp and filter spectrum for each length and direction, in the byte budget of the twiddle cache (`setTwiddleCacheMaxBytes`). The result bits do not change. A repeated length is about 1.6 times faster (median of interleaved rounds at n = 1000, 1e4 and 1e5, Node and Bun).
- **`solveODE` and the other ODE drivers stop or start correctly on a very large state (#1156):** `RK23` and `RK45` on a BigNumber state of about 1e160 or more ended on the attempt cap, at t = 0 or at t = NaN, because a BigNumber `h` never reaches 0. A BigNumber step below `10^(1 - precision) * max(|t|, span)` now throws `step size underflow`. A BigNumber error estimate is compared with `tol` as an exact decimal, so `tol: Infinity` accepts the first trial. When the last rejected estimate is finite, the message names it and `tol`, says that the error test is absolute (mathjs parity, #1370), and advises a larger `options.tol` or a rescaled state. The number path calls `f` as many times as before. The first step of `solveODESystem`, `solveDDE` and `solveDAE` uses the scaled norm of `solveODE` (`odeRmsNorm`). A finite state of 1.4e154 or more gave a `RangeError` (`solveODESystem`), a `TypeError` (`solveDDE`) or a run of millions of calls of `f` (`solveDAE`), and now starts at once. The step-budget error of a BigNumber run names the time of the last accepted step, and no longer the final time.
- **`median`, `mode` and `mad` have exact public types, and the FFT family checks its input (#964):** The public type of `median`, `mode` and `mad` gave `unknown` for a `readonly number[]` argument, and `median('x')`, `median({})`, `median()`, `mad()` and `mode()` compiled. Now a readonly array has the number type, and these calls are compile errors. A call with scalars keeps its type: `median(1, 2, 3)` is a number, and a list of BigNumbers or Fractions gives that type. `mode(array, 0)` is a compile error, because `mode` and `mad` take no dimension. As in mathjs 15.2.0, the run time reads the 0 as one more value (`mode([[1, 2], [3, 4]], 0)` is `[1, 2, 3, 4, 0]`). A spread of a plain array (`median(...xs)`) no longer compiles. Pass the array (`median(xs)`). A list of strings (`mode('a', 'a', 'b')`) still compiles. The run time does not change. `matrix()` and `sparse()` now return the public type `BridgeMatrix`, and `bignumber()` of a scalar returns `BigNumber` (the part of #1359 that these types need). So `median(matrix(x))`, `mode(matrix(x))`, `mad(matrix(x))`, `median(bignumber(1), bignumber(2))` and `mean`, `variance` and `std` of `matrix(x)` compile. The statistics functions take any `MatrixValue` (an object with `isMatrix` and `toArray`). Compat `matrix()` and `sparse()` give the same `BridgeMatrix`. Before, their type named `transpose` and `subset`, which the sparse bridge matrix does not have. `mode(matrix, 0)`, `mode(1, matrix)` and `mode(matrix, matrix)` threw the false message "array containing NaN values". They throw a `TypeError` that names the type. `parallelFFT` gave NaN bins for `[[1, 2], [3, 4]]`, and `parallelConv`, `parallelXCorr` and `parallelAutoCorr` read `[[1]]` as 1. The same copy of an array into a `Float64Array` is in the shared `toSamples`, so `dct`, `dst`, `hilbertTransform`, `polymul`, `newtonInterp`, `polyFit` and the other callers had the defect too. Each of them now throws a `TypeError` (`parallelFFT: expects number data, got a Array at index 0`) for an entry with no numeric reading: a nested array, an object, `undefined` or a string that is no number. A BigNumber, a Fraction and a numeric string entry still convert (#1042). An empty string, a blank string, `true` and `null` keep their `Float64Array` reading (0, 0, 1 and 0), as mathjs `number()` does. A column vector `[[1], [3], [5]]` now throws: it read as `[1, 3, 5]`. `parallelStatStd` and `parallelStatVariance` read an unknown normalization string as `'unbiased'`. They now throw the `TypeError` of `std`. The overload generator reads a `leadingOverloads` field of the manifest in place of its hard-coded `det` case.
- **A distribution constructor throws for an argument that it would ignore (#940):** `gammaDist(2, 2, { scale: 2 })` gave the rate distribution (mean 1) with no error, because JavaScript drops the third argument. `exponentialDist(2, { scale: 2 })`, `exponentialDist({ scale: 2 })` (a NaN distribution), an unknown key of an options object (`gammaDist(2, { scale: 2, loc: 1 })`, `sampleN(n, { sead: 1 })`) and an object in a number position had the same defect. Now each of the 20 `*Dist` constructors and `multivariateNormal` throws a `TypeError` for an options object after its last parameter and for a value with no numeric reading in a number position. An array in a number position (`normalDist([2], 1)`) throws as well: it read as its only entry. `gammaDist` and `sampleN` also throw for an unknown option key. A call from `Array.prototype.map` (`[1, 2, 3].map(poissonDist)`), an explicit `undefined`, a BigNumber parameter and a missing parameter stay valid. Each constructor documents its SciPy equivalent in its JSDoc, and `docs/advanced.md` has the table of conventions. `docs/advanced.md` also named `ppf`: the method is `quantile`.
- **A distribution constructor stores each number parameter as a number (#1384):** a numeric string, `null`, a BigNumber or a Fraction parameter passed the check of #940, but the constructor stored the value as it was. So `normalDist('2', 1).mean` was the string `'2'`, and `binomialDist('10', 0.3)` threw `n must be a non-negative integer`. Now the constructor stores `Number(value)`, also for the `shape` and `scale` options of `gammaDist` and for each entry of the `mean` and `cov` of `multivariateNormal`: `normalDist('2', 1).mean` is 2, and a BigNumber parameter gives a number `mean`.
- **`gammaDist` reads a BigNumber rate as a rate (#1360):** a BigNumber is an object, so `gammaDist` read a BigNumber second argument as an options object and threw. So `evaluate('gammaDist(2, 2)')` failed in a scope with `number: 'BigNumber'`. Now a BigNumber or a Fraction second argument is the rate: that call gives the distribution with mean 1.
- **A statistic that squares deviations keeps every digit for data of any magnitude (#1280):** the sum of squared deviations of data of order 1e-160 is subnormal, so it lost digits and stayed finite and not zero. The #1257 rescue ran only for 0, NaN and Infinity, so it did not run. `std([1e-160, 3e-160])` had a relative error of 5.6e-6, `corr` had 2.1e-3, and `std` of data of order 1e-170 was 0. Now each function checks its sum of squares against 2^-800 (its root against 2^-400 where it takes a root). Outside that window it computes the result again on data divided by an exact power of 2, and a result of degree 1 is multiplied back. A power of 2 does not add a rounding error. Data inside the window keeps its plain path, bit for bit. The functions are `std`, `sem`, `zscore`, `variation`, `nanstd`, `corr`, the factory 2-norm, `skewness`, `kurtosis`, `describe`, `parallelStatStd`, `parallelStatNorm` with `p = 2`, `ComputePool.variance`, `MathWorkerPool.variance` and the pool `std`. The same mechanism was in `linregress`, `linearRegression`, `partialCorrelation`, `cohensD`, `hedgesG`, `glassDelta`, `etaSquared`, `studentTTest` (one sample, two samples and paired), `fTest`, `bartlettTest`, `jarqueBera`, `dagostinoTest`, `acf`, `pacf`, `ljungBox`, `distance2D`, `distance3D`, `distanceND` and `gaussianKDE`: each one uses the same core helper. Samples of one unit share one scale, and different variables get their own scale. `skewness` and `kurtosis` also divide the data when the third or fourth powers leave the range (`kurtosis` was NaN for data of order 2^-270 and 2^300). Compat `std` and `variance` are now the functions implementations: they honour the dimension argument, the variadic form and BigNumber data, as mathjs does, and `std([1e-170, 3e-170])` is not 0 anymore. `linregress` and `linearRegression` give the slope back in the units of the data in two exact steps when the ratio of the two scales leaves the double range. Before, the slope was NaN for x of order 2^-600 and y of order 2^500. Core exports `SQUARES_SAFE_MIN`, `ROOT_SAFE_MIN`, `squareSumsKeepDigits`, `powerOfTwoBelow`, `powerOfTwoScaleOf`, `scaleForVariance`, `divideByScale` and `stdFromSquaredDeviations`.
- **The binaries of `@danielsimonjr/mathts-wasm` have no import, so Node loads `./wasm` and `./debug` as modules (#1019):** both binaries imported `env.abort`, which only the glue supplies, so `import('@danielsimonjr/mathts-wasm/debug')` failed with `ERR_MODULE_NOT_FOUND: Cannot find package 'env'` (Node reads each import of a WebAssembly module as a package name). The root cause is removed at its source: `asconfig.json` sets `use: ["abort=src/abort/trapAbort"]`, an abort calls a function of the binary that traps, and `WebAssembly.Module.imports` of both binaries is `[]` (332 exports: the 327 of before and the five `abort_*` accessors; the release binary is 64867 bytes, it was 64091). `import('@danielsimonjr/mathts-wasm/wasm')` now returns the binary exports on Node 22.23, 24.22 and 26.13 without a flag, and on Node 22.12 with `--experimental-wasm-modules`; Bun has no WebAssembly module loader, so it returns the file path as `default` (the test pins both). `./wasm` and `./debug` get a `default` condition, so `require.resolve` finds the files, and the new subpath `./debug.js` exports the glue of the debug build (with its `types`). A runtime instantiates a binary with an empty import object. An abort keeps its diagnostics: the abort function of the binary (`assembly/src/abort.ts`) stores the message, the file, the line and the column in globals and traps, the new exports `abort_take`, `abort_message`, `abort_file`, `abort_line` and `abort_column` read them, and the glue throws `Error('<message> in <file>:<line>:<column>')` as before (the #1113 kernel test asserts the message again). `core` exports `guardWasmAborts`, `translateWasmAbort` and `WASM_ABORT_TEXT` from `/internal`; the loaders of `matrix` and `functions` use them, so an abort that a call of the WASM tier reaches is the same `Error` as before (`WASM abort` from the two `WasmLoader` classes, `AS WASM abort` from `WASMBackend`), its `cause` holds the message and the position, and the import objects are empty. The loaders no longer print a `console.error` line for an abort. Every function export is guarded, the runtime helpers included: an abort of `__new` (a size above the limit of the runtime) that no host reads stays pending, and a later trap of another kind would get its record. One guarded call costs about 15 ns more than a raw call (`add_f64`, 14 ns to 29 ns); `WASMBackend.multiply` makes one call into the binary, so 12 x 12 at the threshold of 256 takes 7.3 us without the guard and 8.0 us with it in one run and the 16 x 16 and 32 x 32 runs show no difference (ratios 0.98, 1.01 and 0.95, inside the noise of a loaded machine), and `abs` of 1024 numbers, the lowest band of the `functions` policy, takes 10.5 us for about six calls into the binary.
- **The ESM glue of `@danielsimonjr/mathts-wasm` writes the output arguments of a kernel back to the caller (#1026):** `asc --bindings esm` lowers each typed array into a new buffer in wasm memory and never copies it back, so `matrix_multiply(a, 2, 2, b, 2, c)` left `c` at `[0, 0, 0, 0]`, `array_scale_inplace([1, 2, 3], 2)` left `[1, 2, 3]`, and the output arrays of `matrix_lu_decompose`, `matrix_qr_decompose`, `matrix_cholesky`, `matrix_inverse`, `fft`, `rfft`, `sort_f64` and `apply_window_f64` were never written (43 of 46 cases of the new test failed). The new step `assembly/scripts/patch-glue.mjs` (run by `gen:manifest`) classifies all 317 typed-array parameters of the 175 exports that lower an array as `in` or `out` (87 `out`: an output buffer, an in-place buffer or a scratch buffer; 230 `in`), copies back only the `out` parameters after the call (memory read after the call, nothing copied when the kernel throws, `set` for a typed array, one assignment per index for a plain Array), and fails the build for an unclassified parameter, a table row that the glue does not have, or a glue anchor that `asc` changed. The debug glue also keeps a snapshot of each `in` parameter and throws `mathts glue: <export> wrote its input parameter <param>` when a kernel writes one; the new sweep test calls all 175 exports through it with two generic argument sets (175 of 175 exercised, 0 kernels write an input, so no kernel needed a fix). `assembly/build/mathts.js` grows from 93147 to 95918 bytes with the abort translation of #1019 (the budget line is raised by hand). The glue has one limit that this change keeps: it never frees the buffers that it lowers (the stub runtime has no free), so each call grows wasm memory by the size of its arguments.
- **`round_f64` of the WASM package rounds a tie away from zero (#1028):** the kernel returned the instruction `nearest`, which rounds a tie to the even integer, so `round_f64(0.5)` was 0, `round_f64(2.5)` was 2 and `round_f64(-2.5)` was -2. Now a tie goes away from zero (1, 3 and -3) on the exact double, a zero gives +0, and NaN and the infinities pass through. The kernel is a raw scalar with no configuration: `round_f64(0.49999999999999994)` is 0, while `round` of `functions` applies its `relTol` first and gives 1. No bridge or public `round` path calls `round_f64` (grep of `functions`, `matrix`, `parallel`, `tensor`, `compat` and `expression`, and a probe of `round` with the WASM tier loaded and not loaded: the same results), so no tolerance step is needed. `assembly/README.md` states the rule.
- **The LU, inverse, determinant and QR of `WASMBackend` test a pivot against its own rounding error (#1172):** the kernels compared every pivot to an absolute 1e-14, so the verdict depended on the unit of the matrix. A rank-deficient matrix times 2^20 kept a rounding residue above the floor and was regular (the verdict held for 60 of 300 samples at 2^20 and 300 of 300 at 2^0), a regular matrix with a pivot of 1e-15 was singular (1225 of 3000 graded regular matrices, and `[[1, 0], [0, 1e-15]]`), and `determinantWasm` returned 0 for `[[3e-100, 1e-100], [4e-100, 2e-100]]` (the value is 2e-200) and for `[[1e-15, 0], [0, 1]]`. Now a pivot is zero when it is at most 1e-14 times `S`, the sum of `|l|·|u|` of its own computation, which the in-place LU storage holds; the verdict is the same at every power of 2 (300 of 300 at 2^0, 2^5, 2^10, 2^20 and 2^600; 0 of 3000 graded regular matrices) and 3000 ordinary matrices give the same factors bit for bit. The limit of the rule is that of partial-pivoting LU: `[[1, 1], [1, 1 + 1e-15]]` stays singular, and a rank-deficient matrix with an ill-conditioned leading block can pass. An infinite pivot is never zero: its sum `S` is Infinity, so the plain test called `[[1, 2], [3, Infinity]]` singular in LU and inverse while its determinant is Infinity. The Householder QR skipped a column with a norm under 1e-14 and left a non-zero entry below the diagonal of R; it now skips only an exactly zero sub-column, takes the norm of a column under 2^-500 from its scaled entries, and the JS path zeroes the sub-column as the AssemblyScript kernel does. A column whose largest finite entry is above 2^500 takes the same scaled norm: its squares overflow above about 1.34e154, so the norm was `Infinity`, the reflector was zero and the result was finite and wrong (`matrix_qr_decompose` of a column of three `1e200` gave `R[0][0] = -1e200`; the value is `-1.7320508075688772e200`). `qrDecomposition` of `WASMBackend` scales its input into range first (#1123), so only a direct caller of the export saw this; an ordinary column and a column with an infinite entry keep their bits (`assembly/tests/qr-column-range.test.mjs`).
- **Decompositions reject a nested array that is not two dimensional (#1260):** the input check tested each row and did not test its entries, so `qr`, `qrPivoted`, `lu`, `cholesky`, `svd`, `lq`, `rq`, `ql`, `eig`, `lstsq`, `condest`, `matrixSchur` and the other matrix functions that take a nested array returned a factorization of `[[[1], [2]]]`, of two 2 x 2 layers and of a row that mixes numbers and Arrays (the arithmetic read `[2]` as 2 and `[1, 2]` as NaN). Now a tensor throws `RangeError: Matrix must be two dimensional (size: [1, 2, 1])`, and a row that mixes numbers and Arrays throws the jagged `TypeError` of that row. A first row that mixes an Array and a number, such as `[[[1], 2], [3, 4]]`, also throws the jagged `TypeError`. The shape check `nestedMatrixShape` holds the depth test, so every decomposition and `lusolve` use one check. The check converts no entry: the entry rule of #1003 converts each entry after it.
- **A `ComputePool` entry checks its data argument before it picks the path (#1142):** An entry read `data.length` to choose the sequential or the parallel path. A number has no `length`, so the force flag decided: `sum(1, { forceParallel: true })` gave 0, `mean(1, { forceParallel: true })` threw about `count`, and `prod`, `scale`, `sign`, `histogram`, `outer` and `bitNot` of a number returned a silent value on every path. On the parallel path the pool transfers `chunk.buffer`. A `number[]` or a string has no buffer, so the worker library threw `DataCloneError` in a later tick and the process ended (`sum([1, 2, 3, 4], { forceParallel: true })` ended the Node process). A typed array of another element type sent its bytes, and the worker read them as Float64 or Int32: `minMax(new Int32Array([1, 2, 3, 4]), { forceParallel: true })` gave `4.2e-314`. Each public data entry of `ComputePool` and of `MathWorkerPool` now reads its array arguments with a guard as the first statement. A `number[]`, an `Int32Array` or another array-like becomes the array type that the entry reads (a copy; a `Float64Array` or an `Int32Array` passes through with no copy, and the input is never changed or detached). A value that is not array-like (a number, `null`, a string, a plain object) throws `TypeError: <entry>: expects an array of numbers, got a <type>` on every path, and `map`, `filter`, `reduce`, `find` and `sort` throw `<entry>: expects an array, got a <type>`. `map` and `filter` of a typed array now return a plain Array on every path. Before, the sequential path returned a typed array (`map(new Int32Array([1, 2]), x => x * 0.5)` gave `Int32Array [0, 1]`) and the parallel path returned an Array with one typed array for each chunk. `parallelCount(1)` throws a TypeError and gave `undefined`. `matmul` keeps the TypeError of `assertMatmulArgs`. `@danielsimonjr/mathts-workerpool` exports the guards `toFloat64Data`, `toInt32Data`, `toArrayData` and `assertArrayData`. A BigInt typed array keeps the native TypeError. The timeout plumbing of `WorkerPool` and the `transfer:` lists are unchanged. Tests: `parallel/tests/dogfood-1142-entry-validation.test.ts` and `packages/workerpool/tests/data-guards.test.ts`.
- **`fraction`, `number` and `transpose` are typed-functions, so they work as callbacks (#1160):** Each one was a plain function with optional positional parameters: `fraction(n, d?)`, `number(x, valuelessUnit?)` and `transpose(data, rows?, cols?)`. A callback adapter reads the arity of a typed-function from its signatures, but it read the declared length of a plain function. So `map([1, 4], fraction)` passed the index as the denominator and threw `Fraction denominator cannot be zero`, `evaluate('map(1:3, fraction)')` gave `[1, 1, 1]`, `map(['1', '4'], number)` read the index as a unit, and `map([1, 4], transpose)` read it as `rows`. `map`, `forEach`, `filter`, the `map` and `forEach` methods of a Matrix and of a SparseMatrix, `mapSlices`, `chain` and `evaluate` now pass the value alone, as mathjs does. The SparseMatrix `map` and `forEach` methods now adapt the arguments as the DenseMatrix methods do. The compat `fraction` shim was a second copy of the function. It is now the functions `fraction` plus the no-argument and `undefined` calls, which give 0 as before. A Fraction of a second copy of core still passes through unchanged (#1033). Each accepted type has its own signature, so a bigint keeps every digit. A BigNumber or a Fraction of mathjs converts through its marker, as before. A call that mathjs rejects now throws a TypeError: `number(undefined)`, `number({})`, `number(complex)`, `fraction(complex)` (a RangeError before), `fraction(1, 2, 3)`, `fraction(1, null)`, and `fraction` or `number` of a `Date`, a `Number` object or a typed array. `transpose()` and `transpose(data, undefined, undefined)` throw a TypeError. `fraction(null)`, `fraction([1, 0.5])`, `fraction({ n: 1, d: 3 })` and `fraction(unit)` now convert, as in mathjs. The two pinned `transpose` messages in `sparse-transpose-diag.test.ts` now read `... in function transpose`. A NaN argument to `fraction` throws, so it is in the reviewed list of `nonfinite-inputs.test.ts`. Tests: `functions/tests/dogfood-1160-callback-constructors.test.ts` and `compat/tests/dogfood-1160-compat-fraction.test.ts`.
- **One balanced scan reads the parameter list of a callback and of a worker closure (#1151):** A regex ended the list at the first `)`. So a default value with a parenthesis cut the list. Four places read a list: `validateClosureSource`, the unary check of `map`, `forEach` and `filter`, the multi-array `map`, and the arity adapter of the `map` and `forEach` methods of a Matrix. `validateClosureSource` threw `outer-scope identifier "y"` for `(x=(1), y) => x+y`. A rest parameter after a default value was not seen: `map([5, 6], (a, b=(1), ...r) => r.length)` gave `[0, 0]` and now gives `[1, 1]`. The function `map` of mathjs 15.2.0 has the same regex and gives `[0, 0]`. The value `[1, 1]` follows the rest-parameter contract of the callback and the Matrix and `evaluate` paths of mathjs. A Matrix callback with a rest parameter got no index and no matrix (`matrix([5, 6]).map((a, ...r) => r.length)` gave `[0, 0]`, now `[2, 2]`), and so did a scope function that `evaluate` passed to `map`. The `map` and `forEach` methods of a SparseMatrix now adapt the arguments as a DenseMatrix does. A default value now counts as a parameter: `matrix([5, 6]).map((a, s = 1 / 2) => a * s)` gives `[0, 6]`, as mathjs does, and gave `[2.5, 3]`. The closure guard reads a rest parameter, the own name of a function expression and a comment in the list. It rejects a method, a getter, a generator and a destructured parameter with a clear message. It rejects `this`, `super`, `import`, `export`, `from` and `as`, and the spread of an outer name (`Math.max(...outer)`). It reads each name with the Unicode rule and checks it like an ASCII name: `(pi) => pi * 2` is accepted in any script, and `x * pi` is rejected because `pi` is an outer name. Tests: `functions/tests/function-source.test.ts` and `functions/tests/dogfood-1151-param-list.test.ts`.
- **`besselJ`, `besselY`, `besselI` and `besselK` of a real order are correct and bounded (#1331):** the real-order `besselJ` and `besselY` ran a continued fraction of about `x` steps and a recurrence of `n` steps with no bound, so `besselJ(4e9 + 0.5, 1000)` took 16 seconds and `besselJ(400.3, 5000)` was wrong by 3e-10 of the amplitude. From `x = 25` the functions now start from the Hankel expansion at `mu` and `mu + 1`, with the phase reduced exactly, and run the stable recurrences with a scale of 2^-600. `besselJ(322.5, 25)` is `8.9e-318` and was `NaN`, and `besselY(-151.5001, 1)` is finite. The zero bound of J and the overflow bound of Y run before the order limit (2500000000, then `RangeError`), for an integer and for a real order, so `besselY(4e9, 1e8)` is `-Infinity` at once. The array form counts the steps of a non-integer order, and `besselJ(-1.5, 0)` is `-Infinity` (the sign of `Gamma(1 - n)`). `besselI` and `besselK` rounded the order to an integer: `besselI(0.5, 1)` was `0.5652` (the value is `0.9377`) and `besselK(1.49, 3)` was `0.0402` (`0.04783`). Both now take a real order (a new capability, so a functions minor). `besselI(1, -1)` is `-0.5652`, `besselI(2, 800)` is `Infinity` and was `NaN`, `besselI(0.5, 1e-300)` is `7.98e-151` and was `0`, and `besselI(0, x)` is about six times faster for `x` from 0 to 20. A series that does not converge gives `NaN`, not a partial sum. Two tests that pinned a `RangeError` where the true value is `-Infinity` use another input (`besselY(MAX, 2)` and `besselY(3e9, 5)`). Left: one call near the order limit still takes up to 20 seconds (#1361). `besselJ` of a real order for `1e-5 <= x < 2` lost up to 5 digits (`besselJ(37.53325087047588, 7.237015760887747e-5)` was 1.1e-11 off): the factor of each downward step is now rounded once, and the Wronskian uses the ratio `J_(mu+1) / J_mu` with no cancellation. `besselI(0, 1e306)` is `Infinity` and threw `RangeError`. `besselJ` and `besselY` of `x = Infinity` are `0` (the limit) and were `NaN`. The `besselI` series adds back the rounding of its steps (76 to 11 units of 2^-52).
- **The recurrence polynomials give a signed `Infinity`, never `NaN` (#1332):** `legendreP`, `chebyshevT`, `hermiteH` and `laguerreL` computed `Infinity - Infinity` when the value left the double range, so `hermiteH(1000, 1.5)` was `NaN`. `legendreP` and `chebyshevT` take the step in a form that does not overflow one step early, and `hermiteH` and `laguerreL` run the recurrence with a power-of-2 scale, so the sign is exact and a value in the range does not change. `hermiteH` has an order limit of 2500000000 (`RangeError`), as `laguerreL` has: a `NaN` ended the loop after a few hundred steps before, and a call at the limit now takes about 20 seconds. The AssemblyScript copies (`legendreP`, `chebyshevT`, `hermiteH`, `laguerreL`) follow the same rule, and the pinned `hermiteH` `NaN` tests changed with a reason.
- **`sin(pi x)` is reduced exactly, and `besselJ` and `besselY` give the value for a tiny `x` (#1334):** `sin(pi x)` next to a non-zero integer lost digits, because `pi * x` rounds first. `sinPiScalar` and `cosPiScalar` reduce `x` exactly. `gamma(-1.0000001)` is `9999999.5713771343` and was `9999999.569845542`, and the same correction holds for `lgamma`, `gamma` of a Complex number, the reflection of `besselJ` and the AssemblyScript `lgamma`. `besselJ(-0.5, 1e-300)` and `besselY(-0.3, 1e-300)` were `NaN`, `besselJ(0.5, 5e-324)` was `0`, `besselJ(2, 1e-16)` was `0` (the value is `1.25e-33`) and `besselY(2, 5e-324)` was `NaN`. A power series (J) and Temme's series (Y) now run for `x < 1e-5`, every division is by `x`, and a result outside the double range is a signed `Infinity`. The integer-order `besselJ` of `|x| < 1e-15` is `(x/2)^n / n!` in JavaScript and in the AssemblyScript kernel, with the same bits. the ascending series ran to `x = 13` and cancelled (`besselY1(12.999999)` was 88820 units of 2^-52 off), and the Hankel phase rounded `x - pi/4` (`besselJ1(1e17)` had the wrong sign). The same rule applies in JavaScript and in the AssemblyScript kernels, which also use the exact phase, the amplitude `sqrt(2 / pi / x)` (it was `0` above `x = 5.7e307`) and the `-Infinity` bound of `Y_n` (`Y_2(5e-324)` was `NaN`). `digamma` of a negative argument uses the exact reduction of `pi x` (it was 1.65e10 units off next to a negative integer).
- **`besselK` above `x = 700` and the negative-order `besselI` that uses it (#1362):** the start values of the `besselK` recurrence included `exp(-x)`, which loses bits from `x = 708.4` and is `0` from `745.2`. So `besselK(738.4, 739.88)` was 75% off, `besselK(2000.5, 1200)` was `0` (the value is `6.975e100`), and `besselI(-2000.5, 1200)` was `3.07e-105` (the value is `4.441e100`). Now the recurrence carries `e^x K` with a power-of-2 scale, and `exp(-x)` is applied at the end in steps of at most 700. A gate from the uniform exponent of `K` runs before any loop: a value far outside the double range is `0` or `Infinity` at once (`besselK(1e15, 701)` is `Infinity`, `besselK(0, 1e308)` is `0` and was `NaN`). An order above 2500000000 that passes the gate throws `RangeError`, and the array form counts the steps of its elements.
- **`zeta` of a negative argument uses the symmetric functional equation (#1327):** one code path serves a number, a BigNumber and a Complex number: `zeta(s) = pi^(s - 3/2) sin(pi s / 2) Gamma((1 - s) / 2) Gamma(1 - s / 2) zeta(1 - s)`. `zeta(-170.5)` was `Infinity` (the value is `1.7363e171`), `zeta(-200.5)` was `-Infinity`, `zeta(complex(-200.5, 1))` was `NaN`, and `zeta(-1000)` was a noise value (the value is `0`). A negative even integer gives `0`, and a value outside the double range gives a signed `Infinity`. The BigNumber `zeta` is correct in the window `|s|` from 6.25e14 to 6.6e14, where the old form was wrong. Left: `zeta(-1e-10)` loses digits next to the pole (`zeta(1 + 1e-10)` has no `expm1`), and the Complex `zeta` overflows above `|s|` of about 341.
- **Safe evaluate returns a matrix of the matrix package (#1036):** `inv(A)`, `pinv(A)`, `A` and `transpose(A)` threw `Security: evaluate cannot return a host object` for a `DenseMatrix` or `SparseMatrix` `A` in scope. The guard knew the matrix flags of the MathJS classes only, and it refused the typed arrays inside the matrix. The guard now reads the brand `NATIVE_MATRIX_BRAND` (one definition in core; the matrix classes carry it). Inside a matrix with that brand, the guard accepts a typed array only as a plain numeric buffer: a real `Float64Array`, `Float32Array` or `Int32Array` (read from its internal slot, not by `instanceof`), with the exact prototype of its kind and no own property other than its indices. The guard refuses every other typed array at every position. Before, the guard accepted a subclass of `Float64Array`, `Float32Array` or `Int32Array` at every position and did not look at its own properties; such a result now throws. The member-access check uses the same kind and prototype rule: a method of a typed-array subclass ran from an expression before, and now throws `No access to method`. A matrix that holds a host reference still throws.
- **`linsolve` takes a matrix as `A` and as `b` (#977, #1003):** `linsolve(A, b)` with a `DenseMatrix` `b` gave `NaN`, a MathJS matrix `b` gave `dimension mismatch`, and a `DenseMatrix` or MathJS matrix `A` threw `Cannot read properties of undefined (reading 'length')`. `A` is now a nested array, a `DenseMatrix`, a `SparseMatrix` or a MathJS matrix; a matrix `A` goes through the decomposition reader. `b` goes through one reader, `readRightHandSide` of the matrix package, which `lstsq` also uses: a vector, a typed array of numbers (every kind except the bigint kinds), an `n x 1` nested column, a `DenseMatrix` or `SparseMatrix` of one column or one row, or a MathJS matrix of size `[n]` or `[n, 1]`. The reader reads the kind from the structure, not from the type of the first entry. An entry of `A` or `b` follows the implicit rule of mathjs 15.2.0 `lusolve`: a numeric string, a boolean, `null` and `undefined` convert to numbers (`null` and `undefined` are 0); a string such as `'a'` throws `Cannot convert "a" to a number` (it gave `NaN` before); an array inside a vector, such as `[5, [11]]`, throws a `TypeError` (it was read as `[5, 11]` before). When an entry of `A` or `b` is a BigNumber, Fraction or Complex, `linsolve` solves with the typed `lusolve` and returns values of that type, as mathjs does: a Complex `b` gives the complex solution (it gave a wrong number before), and a BigNumber `b` gives BigNumbers. A `b` of another shape, such as `n x 2`, throws a `TypeError` that names the accepted shapes. The order of `A` comes from the size that the matrix reports, so a 0 x 3 `A` throws the square `RangeError` (it threw `empty matrix` before).
- **`lstsq`, `matrixExpm`, `matrixLogm` and `matrixSqrtm` take the same inputs as the decompositions (#1003):** `lstsq(A, b)` with a `DenseMatrix` `b` threw `reading 'length'`. `lstsq` now reads `b` with `readRightHandSide` (see the `linsolve` entry). A typed-array `b` is a vector (it gave an all-zero vector before), a `SparseMatrix` or MathJS sparse `b` gives the solution, and a numeric-string `b` gives the solution (it gave `b has a non-finite entry` before). A BigNumber, Fraction or Complex entry of `b` throws a `TypeError` that names the type (a BigNumber `b` gave zeros before): `lstsq` solves in floating point, and mathjs has no `lstsq`. `matrixExpm([[0, 1], [0, 0]])` threw `A.toArray is not a function`, and `matrixLogm` and `matrixSqrtm` of a nested array or a MathJS matrix threw `A.toFloat64Array is not a function`. The three functions now accept a nested array, a `SparseMatrix` and a MathJS matrix, and an empty 0 x 3 MathJS matrix still gives the square error. The decomposition reader and the `new DenseMatrix(rows, cols, array)` constructor did not check the entries of an array, so `matrixExpm([['a']])` gave `[[NaN]]` and `lu` of a string matrix gave `NaN` factors. The decomposition reader now applies the implicit rule of mathjs, the same rule as `b`: a numeric string, a boolean and `null` convert (`matrixSqrtm([['4']])` is `[[2]]`, as in mathjs), a string such as `'a'` throws `Cannot convert "a" to a number`, and any other entry throws the `TypeError` of the `DenseMatrix` constructor, which names the row, the column and the entry type. The `(rows, cols, array)` constructor throws this `TypeError` for every non-number entry.
- **`det` pins (#976):** `det` of a `DenseMatrix` was fixed before this batch (`-2` for `[[1, 2], [3, 4]]`); a test pins it, with `inv`, `lusolve` and `eigs` of a `DenseMatrix` (#1003). `det('abc')` returns `'abc'`, as mathjs 15.2.0 does, and a test pins that parity.
- **`complex(string)` and `Complex.parse` follow the mathjs grammar (#1283):** the pattern had no exponent, and the fall-through read a prefix with `parseFloat`, so `complex('1e3+2i')` gave 1000i, and `'abc'`, `'2abc'` and `'1+'` gave NaN or a part that the text did not hold. The parser now reads a sum of signed terms with the grammar of complex.js, the string parser of mathjs: `'1e3+2i'` is 1000 + 2i, and a text that is not a complex number throws `SyntaxError('Invalid Param')`. Three forms that mathjs rejects stay valid, so no working input breaks: white space except between two number characters (`'3 + 4 i'`), an `E` exponent (`'1E3'`) and the word `Infinity`. The text `'NaN'` throws.
- **`nthRoots` returns roots with number parts (#1282):** each root off the axes was built with `new Complex({ r, phi })`. The core constructor takes `(re, im)`, so the object became the real part. A local constructor type declared an overload that the class does not have, so the compiler did not see the call. Each root now comes from `Complex.fromPolar`, and the type declares the real signature.
- **The default expression scope returns a Complex for a negative `sqrt`, `log` and non-integer power (#1086):** the real branch called `Math.sqrt`, `Math.log` and `Math.pow`, which give NaN outside the real domain. `sqrt(-4)` is `2i`, `log(-1)` is `πi` and `(-8)^(1/3)` is `1 + 1.732i`, as in mathjs. An integer power stays real, the real limits `(-0.5)^Infinity` and `(-8)^(-Infinity)` stay 0, and a NaN argument stays the number NaN (mathjs gives a Complex NaN). `Complex.pow` is now the algorithm of complex.js: the number exponent took `fromPolar(|z|^n, n * arg z)` and the Complex exponent took `exp(w * log z)`, which round differently. So `sqrt(-4)^2` is -4 and was -4 + 4.9e-16i, `i^2` is -1 and `pow(-8, 1/3)` is 1 + 1.732050807568877i on core, the typed functions, compat and every evaluator, as in mathjs. Many other results change by one unit in the last place. A zero base follows the IEEE 754 pow rules: `0^y` is 0 for y > 0 and Infinity for y < 0 (mathjs gives -0 + 0i for `0^2` and 0 - Infinity i for `0^(-1)`). Where complex.js computes Infinity * 0 and gives NaN + NaN i, the result keeps the IEEE value: `(1e300 + 1e300i)^2` stays Infinity + Infinity i, and `(1e300 + 1e300i)^0.5` is finite (the squares of `logHypot` overflowed above about 2.7e154). The new `Complex.cbrt()` and `Complex.cbrtRoots()` hold the mathjs cube root, and the typed, factory and default-scope `cbrt` call them: the typed and default-scope `cbrt` of a Complex took `pow(1/3)`.
- **`round` rounds a tie away from zero (#996):** the number rows used `Math.round`, which rounds a tie toward +Infinity, and `Math.round(x * 10^n) / 10^n`, whose product is not exact. `round(-2.5)` is -3 and was -2, `round(1.005, 2)` is 1.01 and was 1, `round([-2.5, 1.5])` is `[-3, 2]`, and core `round` of a BigNumber rounds a tie away from zero and rounded it toward +Infinity. The typed `round` and `factory_round` now call one kernel, `roundNumberTol` of core `./internal`: a snap to the `relTol` decimals, then `parseFloat(toFixed(.))`. Other results change too: `round(-0)` is 0 and was -0, a value below `absTol` gives 0, a value within `relTol` below a tie rounds up (`round(0.49999999999999994)` is 1), and a `relTol` below 1e-15 no longer makes `factory_round` throw (the exponent is 15). An element 0 or -0 of an Array or a matrix stays as it is (`round([-0])` is `[-0]`), as mathjs maps a collection with `deepMap(x, self, true)`; a Float64Array element takes the scalar rule. A Fraction and a Complex keep the rule of fraction.js and complex.js (a tie goes toward +Infinity). Core `./internal` exports `roundHalfAway`, `roundNumberTol`, `roundNumberTolExact` and `roundNumberWide`.
- **`round` with a decimal count for a Fraction, a Complex and core (#996):** the typed `round` had no row for `(Fraction, number)` or `(Complex, number)`, so `round(fraction, n)` converted the Fraction and returned a BigNumber (`factory_round(fraction(201, 200), 2)` returned 1), and `round(complex, n)` threw `Too many arguments`. Core `round(x, n)` and `Fraction.round()` took no `n`. Now `round(fraction, n)` returns a Fraction, `round(complex, n)` rounds each part, core `round(x, n)` uses `n`, and `Fraction.round(places)` is new. A count that is not an integer throws `TypeError`. `round` of an Array or a matrix with a count (`round([1.005, 2.675], 2)` is `[1.01, 2.68]`) and of a scalar with an Array of counts (`round(2.675, [1, 2])` is `[2.7, 2.68]`) threw `TypeError`, because the table had only the one-argument collection row. Each element now takes the scalar row (`mapEachLeaf`), so `round([-0], 2)` is `[0]`, as in mathjs. `round(2.55, bignumber(1))` has its own row and stays a BigNumber. `round(5n, 2)` is now the Fraction 5, as `round(5n)` already was, and was a BigNumber 5: the typed dispatcher converts a bigint to a Fraction before a BigNumber, and mathjs gives the bigint 5n for both calls. That order is a separate decision.
- **`hypot`, `abs` of a Complex, `norm` and `distance` follow the IEEE 754 rule of `hypot` (#1259):** an infinite argument gives Infinity, also with a NaN argument; else a NaN argument gives NaN. The paths did not agree. The factory `hypot` divided Infinity by Infinity in its scaled loop, so `hypot(Infinity, Infinity)` was NaN. `BigNumber.hypotN`, `norm2`, `scaledDistance`, the matrix 2-norm and the factory norm tested for NaN before Infinity, so `hypot(bignumber(Infinity), bignumber(NaN))` and `norm([Infinity, NaN])` were NaN, and `norm([Infinity, Infinity])` was NaN for numbers and Infinity for BigNumbers. Each path now decides the infinite case first. This rule is different from mathjs, which gives NaN for `hypot(Infinity, NaN)` and `hypot(Infinity, Infinity)`. The worker copy of `norm2` in `packages/workerpool` has the same rule. `hypot` of a list longer than 32768 numbers threw `RangeError` (the list was spread onto the stack) and now uses the algorithm of the V8 `Math.hypot`. `distance2D`, `distance3D` and `distanceND` took the square root of a sum of squares, which overflowed above about 1e154; a sum that is not finite now takes `Math.hypot` or `scaledDistance`. The AssemblyScript `complex_abs`, `complex_to_polar` and `complex_array_abs` squared each part before the sum (Infinity above about 1e154, 0 below about 1e-162, NaN for an infinite part with a NaN part) and now take `Math.hypot`. Typed `hypot` of a BigNumber with two or more other arguments converted the BigNumber to a number; it now returns a BigNumber, as with one other argument. `gradientDescent` and the complex eigenvector of `eig` spread their vector into `Math.hypot`, which threw `RangeError` for a long vector; they now use the same long-list `hypot`.
- **The CI job Test (22.x) no longer reaches its 20-minute limit (#1356):** the Bun-runtime suite (`bun run test`) and its skip budget run one time, in the Coverage job, not on each Test leg. Every package script of that suite runs on Bun, so the Node version of a leg does not change it. The export lock, the two consumer type checks and the G29 packaging check run in the Compile & Lint job on Node 22, after a development rebuild. Each Test leg runs the vitest suite on its Node and the dist smoke test. Each check that ran before still runs on every pull request.
- **The G17 type-fixture check is part of `functions#typecheck`, and the test tasks wait for the builds that their tests read (#1185):** the test `issue repro fixtures typecheck with skipLibCheck false` ran two `tsc` processes inside the vitest pool of `functions`, where about 48 package processes share the cores, with a 120 s wall-clock limit. The two `tsc` runs are now the last part of the `typecheck` script of `functions`, a task without a time limit. `functions#test`, `functions#test:coverage` and `functions#typecheck` wait for the `units` and `arithmetic` builds (`functions#typecheck` also for `compat`, `statistics` and `trigonometry`). The new tasks `expression#test` and `expression#test:coverage` wait for the `functions` build. `node tools/test/check-typecheck-graph.mjs` derives these edges from the `tests/` folder, the `tsconfig.test.json` and the `vitest.config.ts` of each package, so a new test import fails the check until the edge exists. The check also reads a relative path into the `src`, `dist` or `build` folder of another package, so it holds no hand-kept list of edges. The tests `#697`, `#708`, `#789`, `#930` and `#792` of `tests/integration` no longer start a child in the vitest pool. The new file `tools/test/packaging-gates.test.mjs` holds the `npm pack`, bundle-size and README-stats checks, and the step `Packaging checks (G27, G29)` of the Compile & Lint job runs it. Each vitest test pins its CI step through `tools/test/ci-step.mjs`.
- **`expm` keeps the class and the storage of its argument (#1264):** `expm(matrix(A))` returned a native `DenseMatrix` with no `size()` method, and `expm(sparse(A))` returned an Array. Now a boxed dense matrix gives a boxed dense matrix, a boxed sparse matrix gives a boxed sparse matrix, the public CSR `SparseMatrix` gives a `SparseMatrix`, a native `DenseMatrix` stays native, and an Array gives an Array, as in mathjs 15.2.0. The function reads the shape of a boxed matrix from `size()`. A 1-D or 3-D matrix now throws `matrixExpm: matrix must be square (got 3×0)`; a 3-D matrix gave a matrix of `null`. Behaviour change: `expm` of a non-empty sparse matrix is a sparse matrix, and was an Array. The shape read (`squareOrder`) and the `SparseLike` type live in `typed/number-matrix.ts`. A matrix that is not square now throws a `RangeError` at every site, as in mathjs. Before, the same rule threw a plain `Error` at 40 sites and a `RangeError` at 18 sites, so `expm` of an Array threw `Error` and `expm` of a boxed matrix threw `RangeError`. The one helper `notSquareError` of `@danielsimonjr/mathts-core/internal` makes the error, and each message stays the same. `RangeError` is a subclass of `Error`, so a `catch` of `Error` still catches it. One text has one class: `eigsh([])` throws `Error: eigsh: dense matrix input must be non-empty`, and a ragged `eigsh` input throws `RangeError: eigsh: dense matrix input must be square` (both had the text `must be square and non-empty`). The change applies to `matrix` (`lu`, `cholesky`, `eig`, `schur`, `expm`, `logm`, `sqrtm`, `condest`, `trace` and the WASM backend), `functions`, `compat` (`det`), `tensor` and `autograd`. `pinv` keeps the container as well: a sparse matrix gives a sparse matrix (it was an Array), `pinv([])` is `[]` (it threw `TypeError`), and a 1-D matrix of length n gives a 1-D matrix of length n (it was n x 1), as in mathjs. `re`, `im` and `arg` of a matrix give a matrix of the same storage and size, as `conj` and `abs` do; they gave an Array. `setDistinct` of a matrix gives a 1-D dense matrix (mathjs); it gave an Array.
- **`sylvester` checks the shapes of A, B and C (#1265):** the shape checks ran only for a system with a zero size. A non-square A or B, or a C of the wrong size, reached `schur` or `multiply` and threw a generic `Error` (`schur: matrix must be square`, `Cannot multiply 2×2 matrix with 1×1 matrix`) with a `Backend operation failed` line. Now every call checks A (m x m), B (n x n) and C (m x n) first. A wrong shape throws `RangeError: Dimension mismatch: A must be a square matrix (size: [2, 3])`, or the same for B, or `C must be 2 x 3 (size: [1, 1])`. A valid system gives the same result.
- **`pow` of a 0 x 0 matrix, `pow` and `sqrtm` of a Matrix, and empty results of the compat adapter (#1278):** typed `pow` had the signature `Array, number` only and rejected `[]`, so `pow([], 2)`, `pow(matrix([]), 2)`, `pow(zeros(0, 0), 2)`, `pow(sparse([]), 2)` and `evaluate('zeros(0,0)^2')` threw `TypeError`. `pow` now has the signatures `DenseMatrix, number` and `SparseMatrix, number`. They read the shape before the Matrix to Array conversion, because a 0 x n matrix converts to `[]`. A 0 x 0 matrix gives a 0 x 0 matrix of its kind (`pow([], n)` is `[]`). A 0 x 3 matrix throws the square `RangeError`. The exponent rule (a non-negative integer) holds for an empty matrix too, so `pow([], -1)` still throws. Behaviour change: `pow` of a non-empty Matrix returns a Matrix, and returned an Array; a sparse matrix gives a dense Matrix, as in mathjs; an Array gives an Array. `sqrtm` of a non-empty Matrix returns a Matrix: the iteration ended in an Array, because `identity(size(A))` is an Array. The compat adapter function `denseToPublic` returned `[]` for a 0 x n result of a call with a native `DenseMatrix`, and an n x 0 result threw (`kron(zeros(2, 0), matrix([[1]]))`). A result with a zero dimension is now a public `DenseMatrix` of the same size. This fixes `sqrtm`, `sylvester` and `kron` of a native 0 x 0 matrix. It also changes `inv`, `map`, `larger`, `equal` and the `Q` and `R` of `qr` for a native 0 x 0 input, from `[]` to a public 0 x 0 `DenseMatrix`. Every compat function that returns a matrix with a zero dimension now returns a public `DenseMatrix` of that size. Where mathjs throws for such an input, the result stays: `divide`, `sqrtm` and `identity(0)` give 0 x 0, `lup(zeros(3, 0))` gives L 3 x 0, U 0 x 0 and p `[0, 1, 2]`, and `qr(zeros(3, 0))` gives Q = I3 and R 3 x 0 (each satisfies its factor equation). `sqrtm` does all of its steps on the nested entries, so the container of the result comes from the argument only: an Array gives an Array, and a matrix gives a dense matrix. Left: compat `add(Matrix, Array)` and compat `add`, `subtract` and `multiply` of two non-empty matrices give an Array (#993).
- **`xgcd`, `combinations` and `isPrime` of a BigNumber are exact (#1164):** `xgcd` of BigNumbers runs on bigint with floored division, so `a*x + b*y = g` holds at every precision and for a negative operand (`xgcd(-1, 2)` is `[1, 1, 1]`, `xgcd(0, 0)` is `[0, 0, 0]`). `xgcd` throws `Parameters in function xgcd must be integer numbers` for NaN, Infinity and a non-integer number. `combinations` of two BigNumbers computes the exact binomial coefficient and rounds one time to the precision. `isPrime` of a BigNumber of 2^32 or more runs the Miller-Rabin test on bigint; the 13 prime bases 2 to 41 are a proof below 3317044064679887385961981, and from that value the test is probabilistic, as in mathjs. A call with one BigNumber and one number now returns a BigNumber (it returned a number): `xgcd(bignumber(12), 8)` and `combinations(bignumber(200), 100)`. `xgcd` of two numbers throws a `RangeError` when a coefficient is not a safe integer: a rounded coefficient broke `a*x + b*y = g` (`xgcd(2^60, 3)` gave `y = -384307168202282300`, exact `-384307168202282325`). The BigNumber `combinations`, `combinationsWithRep`, `permutations` and `multinomial` of a long loop run at a working precision in O(k) steps, and a rounding proof (a Ziv test) checks each result: both ends of the error interval must round to the same value, else the loop runs again with more guard digits, and at last the exact loop runs. A cost model in limb operations selects the loop. `catalan` and `bellNumbers` of a BigNumber use the same proof (`catalan` rounded two times; the guard of `bellNumbers` did not cover the n(n + 1) / 2 additions behind an entry). `BigNumber.fromBigInt` and the normalization of each BigNumber result remove trailing zeros by powers 10^(2^j), not one zero per step: `BigNumber.fromBigInt(10n ** 100000n)` took 25 s.
- **Integer functions follow mathjs for BigNumber and edge arguments (#1097):** `nthRoot(bignumber(-8), 2)` throws `Root must be odd when a is negative.` (it returned NaN). `permutations` takes BigNumbers, and `permutations(170)` is `7.257415615307998e+306`, as in mathjs. `permutations(2, 5)` and `permutations(-1, 2)` throw the mathjs messages. `product` splits a range at an exact midpoint, so `permutations(2^53, 2)` ends (the parse path overflowed the stack). `bitAnd`, `bitOr`, `bitXor`, `bitNot`, `leftShift` and `rightArithShift` of BigNumbers return a BigNumber NaN for a NaN operand (they threw `NaN not allowed`). On the parse path, and on `evaluate` of `bitAnd` and `bitOr`, a finite BigNumber operand threw `Cannot read properties of undefined` and `bitNot(bignumber(12))` returned `13`: the helpers read the digit array and the sign field of decimal.js, which this BigNumber does not have. They compute on bigint now (`bitNot(bignumber(12))` is `-13`, `bitXor(bignumber(-1), bignumber(5))` is `-6`). `permutations(bignumber(10), 3)` and `permutations(10, bignumber(3))` return BigNumbers (they returned numbers). `mod` of two BigNumbers on `evaluate` took the sign of the dividend (`mod(bignumber(-7), bignumber(3))` was `-1`, mathjs `2`): the typed row called the truncated `BigNumber.mod` and the parse path had its own floored copy. One function, `flooredModBigNumber`, serves both now, and a NaN or an infinite operand gives NaN as in mathjs (`mod(bignumber(-1), bignumber(Infinity))` was `Infinity`). The typed conversion from number to BigNumber now comes before every conversion to Complex, as in mathjs, so `nthRoot`, `round`, `ceil`, `floor` and `fix` of a BigNumber and a number on the parse path return a BigNumber (they returned a Complex), and `ceil` and `floor` of two BigNumbers no longer throw the internal `DecimalError`.
- **`gcd` and `lcm` take Fractions and more than two values (#1096):** `gcd(fraction(1, 2), fraction(1, 3))` is `1/6` and `lcm(fraction(1, 2), fraction(1, 3))` is `1`, as in mathjs. `gcd(4, 6, 8)` is `2` and `lcm(4, 6, 8)` is `24`, for numbers, bigints, BigNumbers and Fractions. Before, `gcd` of two Fractions returned a BigNumber and both functions took two arguments.
- **The bigint `gcd` has one implementation (#1137):** `gcdBigInt` in `@danielsimonjr/mathts-core/internal` replaces five private copies in `functions`, and the modular power has one copy too. `discreteLog`, `primitiveRoot`, `multiplicativeOrder`, `rationalNullspace`, `egyptianFraction`, the integer-polynomial gcd and the `bigint` row of `gcd` use the shared code. The values do not change.
- **`multinomial`, `permutations`, `combinations` and `combinationsWithRep` run one implementation on `parse(...).evaluate()` and `evaluate(...)` (#1093):** the parse path used four separate mathjs-port factories, so `multinomial([[1, 2], [3, 4]])` and BigNumber input gave different results on the two paths. The factory scope now uses the typed functions, and the factory `xgcd` calls the typed `xgcd`. `multinomial([[1, 2], [3, 4]])` is `12600` on both paths, and `multinomial` of BigNumbers is an exact BigNumber with no 2^1024 cap. `combinationsWithRep` of BigNumbers is exact. A matrix of matrices is one matrix, dense or sparse (`matrix([matrix([1, 2]), matrix([3, 4])]).size()` is `[2, 2]`, as in mathjs). Accepted changes: `combinations(200, 100)` is the correctly rounded `9.054851465610328e+58` (mathjs gives `...331e+58`); `combinations(1e20, 2)` and `permutations(2^53, 2)` return values where the old factories threw; `combinationsWithRep(1e20, 2)` is `5e+39` (mathjs gives `5e+19`); a Fraction argument of `combinations` or `permutations` gives a number.
- **`multiply` of two sparse matrices builds no dense matrix (#1271):** both operands went through `toArray()`, a dense product and a re-sparsify pass, so time was O(n^3) and memory O(n^2): a pair of 2000 x 2000 CSC matrices (the identity plus 0.1% random entries) took 11370 ms, a CSR pair of 1000 x 1000 took 1288 ms. The product is now a column Gustavson kernel (`functions/src/typed/sparse-product.ts`) that reads the stored entries only, and it takes 8 ms and 9 ms. A sum that cancels to zero stays a stored entry, as in mathjs, so the structure of the product no longer depends on the values, and `slu` with the AMD order gives one column order for every set of values of one pattern. A zero that the matrix does not store is never multiplied, so a product with an `Infinity` entry has no `NaN`. A mixed CSR and CSC pair converts the CSR operand with `csrToCsc`. The wall-clock gate `sparse-product-1271` times n = 5000 against n = 10000 and limits the ratio to 3. A tall left operand (more than 65536 rows, and more rows than four times the sum of its stored entries and its columns) uses a workspace of one slot for each stored row. A 1e9 x 1 matrix with one stored entry threw `RangeError` (the buffer allocation failed) and now multiplies, as in mathjs.
- **`multiply` takes 1-D operands (#1007):** `multiply([1, 2], [3, 4])` threw `multiply(Array, Array) requires two 2-D matrices`, and mathjs gives 11. A vector times a vector is the scalar product of `dot` (it conjugates a Complex entry of the left vector), and a matrix times a vector and a vector times a matrix give a vector. A length mismatch throws `RangeError`, and an operand of 3 or more dimensions throws `Error`, both with the mathjs text. The `eigs` back transform of a defective Complex matrix multiplies by a vector or a column and no longer passes a 3-D operand. `bigint(2.5)` is `3n` and `add(matrix([1, 2]), [[1, 2], [3, 4]])` is `[[2, 4], [4, 6]]` (item 3, with #1302), both pinned by a test. The compat instance sends a 1-D operand to the same function: `create(all).multiply([[1, 2], [3, 4]], [1, 1])` threw `TypeError` and is now `[3, 7]`. A compat result of a 1-D matrix now has the mathjs shape, not a 1 x n row: `subtract(matrix([3, 4]), 1)` was `[[2, 3]]` and is `[2, 3]`, `multiply(matrix([1, 3, 4]), matrix([[-1], [0], [-2]]))` was `[[-9]]` and is `[-9]`, and `multiply(matrix([-3, 4, 4]), matrix([0, -4, 0]))` threw and is `-16`. A product with an empty axis follows mathjs: `multiply([[1], [2]], [[]])` threw `TypeError` and is `[[], []]`, and `multiply([[], []], [])` was `[0, 0]` and throws `TypeError`.
- **`add`, `subtract` and `mod` broadcast like mathjs (#1302):** the element-wise walk paired the first axes of two Arrays, so `add([9, 8], zeros([2, 1]))` gave `[[9], [8]]`, `add([[1, 2], [3, 4]], [10, 20])` gave `[[11, 12], [23, 24]]` and `add([[1, 2], [3, 4]], [[10], [20]])` threw. The axes are now right-aligned and an axis of size 1 stretches. Shapes that cannot broadcast throw `RangeError` (`add([[1, 2, 3]], [1, 2])`, `add([1], [])`). The same-shape call keeps its fast path. The compat `add` and `subtract` send operands of different sizes to the same function: `create(all).add(matrix([1, 2]), matrix([[1, 2], [3, 4]]))` threw `Matrix dimensions must match` and is now `[[2, 4], [4, 6]]`.
- **Comparison functions and operators take collections (#1307, #975):** `equal`, `smaller`, `larger`, `smallerEq`, `largerEq` and `compare` threw `TypeError` for an Array or a matrix, so `evaluate('[1,2,3] > 1')` and the filter `x[x > 1]` failed, and `unequal` of two collections gave one boolean. The typed functions hold collection rows (`functions/src/typed/collection-relational.ts`) that call the factory function, which registers itself at load (`registerCollectionRelational`), so the values and the result storage are those of the mathjs port. `unequal(collection, null)` stays `true`. `unequal` of two Units compares the quantity, as `equal` does: `unequal(unit('1 m'), unit('100 cm'))` was `true` and is now `false`. Scalar `equal` and `unequal` of two Units compare the values with the tolerance of the number rows: `equal(unit('0.3 m'), add(unit('0.1 m'), unit('0.2 m')))` was `false` and is now `true`, as in mathjs.
- **`divide` of two matrices and element-wise functions of a factory matrix (#975):** `divide(A, A)` and `evaluate('A / B')` threw, because only the scalar rows existed. A collection row computes `multiply(a, inv(b))`, as mathjs does; a divisor that is not square throws `RangeError` and a singular divisor throws `Error`, with the text of `inv`. A scalar divided by a vector of length 1 is a vector: `divide(4, [-2])` threw `RangeError` and is now `[-2]`, as in mathjs. `sqrt` of a CSC matrix with a negative entry gave a plain Array of Complex, and `sqrt(matrix([4, -1]))` of a 1-D matrix gave `[2, NaN]`. `unaryOnMatrix` (`functions/src/typed/f64-kernels.ts`, shared by every function of `unaryCollection`, among them `log` and `asin`) now returns a matrix of the same factory class with the Complex entries, for any number of axes; a matrix of the matrix package keeps its nested Array, which its published overload declares. `dotDivide` of a sparse zero matrix by an Array is a sparse zero matrix, as in mathjs (now in the doc comment). `pinv` of a sparse matrix of Complex entries from a second copy of core works (a test pins #1033). The solvers `lsolveAll`, `usolve` and `usolveAll` carry the comment that explains the densify of a CSR matrix.
- **`Tensor.matmul` and `TapedTensor.matmul` follow the NumPy rules (#992):** both needed operands of rank 2 or more with equal batch axes, so `ones(4, 3, 5) @ ones(5, 2)`, a rank-1 operand and `ones(1, 2, 2) @ ones(3, 2, 2)` threw. A rank-1 operand now gets an added axis that the result drops, and the batch axes are right-aligned and broadcast. The gradient of a broadcast operand is the sum of the full-batch gradient over the repeated axes. `docs/roadmap/ITENSOR_PARITY.md` states the rule. `TapedTensor.matmul` of a batched left operand and a rank-2 right operand (`[...batch, m, k] @ [k, n]`) is one matrix product of the folded rows, so the right operand is not copied for each batch entry.
- **`mathieuCe` and `mathieuSe` at a large `q` or a high order (#1289):** the angular functions summed the 50 harmonics of a 50 x 50 matrix, so the eigenvector lost the harmonics that the mode needs (`mathieuSe(100, 1e3, 0.4)` was 1.2043 and the value is -1.0101290320 (SciPy tridiagonal, sign by continuity); `mathieuCe(0, 1e6, 1.5)` was -0.0482 and SciPy gives 0.0420198792; `mathieuCe(99, 1e8, 1.5)` is -2.18595827). They use the matrix of #1105 (`max(ceil(n/2) + ceil((10 + 2 sqrt(2n+1)) |q|^(1/4)) + 30, m + 40)` harmonics), the eigenvalue from `symTridiagEigenvalue`, and the eigenvector from the new `symTridiagEigenvector` (inverse iteration, three steps, LU with row swaps and a guarded pivot, a fixed pseudo-random start vector); the `A_0` folding and the norm `(1/pi) integral ce^2 = 1` are unchanged. The sign is the sign of DLMF 28.2(vi), continued from `q = 0`: `ce_n(0, q) > 0` and `se_n'(0, q) > 0` for every `q`, where the old rule (coefficient `m` positive) gave the opposite sign from `q` about 25 on (`mathieuCe(2, 100, 0.3)` and `mathieuSe(4, 1e4, 1.2)`). `mathieu.ts` no longer imports `eig`. The modes are cached by `cls:q:m` (32 entries and 3.2e6 coefficients in all, 25.6 MB; the oldest is dropped, so a plot at a huge `q` solves once), where the old cache held every mode of a class for every `q` without a bound. A call that needs more than `MAX_MATHIEU_HARMONICS = 1e6` harmonics (`|q|` above about 1.8e19 at `n = 3` and about 5e17 at `n = 99`; one call at the cap takes 1.2 s and holds about 70 MB) throws a RangeError, where `mathieuCe(3, 1e30, 0)` returned the wrong value -0.0062; `mathieuCe(3, Infinity, 0)` also throws a RangeError (it was the `eig` error). A NaN `q` gives NaN. The order limits and their messages (99 for `ce`, 100 for `se`) do not depend on the matrix size any more.
- **`besselY(n, x)` overflow is `-Infinity` (#1289):** the upward recurrence of the integer-order scalar, of the real-order Temme loop and of the AS kernel `bessel_yn_f64` returned `NaN` one step after `Y_n(x)` left the double range (`besselY(154, 1)`, `besselY(400, 1)`, `besselY(1000, 100)` and `besselY(400.5, 1)` were `NaN`; `Y_152(1)` and `Y_153(1)` were already `-Infinity` by luck of the loop length). The three loops now stop at the first non-finite value and return it: `Y_n(x) < 0` falls without a bound for `x < n`, so the result is `-Infinity`, and `besselY(-401, 1)` is `Infinity` (the parity sign). A NaN input or a non-finite `x` still gives `NaN`. A real order with `nu / x` above about 150 gave `NaN` for every `x` because the downward recurrence of `besselJYTemme` overflowed; it is rescaled now, so `besselY(400.3, 3)` and `besselY(1000.3, 50)` are `-Infinity` and `besselJ(300.5, 1)` is `0`. A negative non-integer order reduces `nu` modulo 2 and puts the factor `cos(nu pi)` (for `besselY`) or `-sin(nu pi)` (for `besselJ`) into the upward recurrence of `Y`, so a result that is a double stays finite where `Y_nu` alone overflows: `besselY(-100.5, 1)` is 5.94e-190 (it was -1.8e172), `besselY(-151.5001, 1)` is -2.84e305, `besselY(-152.5, 1)` is 7.63e-315, `besselJ(-152.0001, 1)` is 4.94e306, `besselY(-400.3, 1)` is `-Infinity`, `besselJ(-400.3, 1)` is `Infinity` and `besselY(-400.5, 1)` is `0`. The value just below the overflow is unchanged (`besselY(151, 1)` is `-5.199920593251399e307`). `dogfood-1113` split: `yn(2147483647, 1)` is `-Infinity`, and `jn(1e9, Infinity)` and `yn(1e8, Infinity)` stay `NaN`.
- **`mathieuA` and `mathieuB` at a large `q` or a high order (#1105):** the characteristic values came from a 50 x 50 matrix, so `mathieuA(3, 1e6)` returned -1981206.54 (SciPy: -1986006.2528), `mathieuA(99, 1e8)` returned +199904592.8 (SciPy: -196024956.4264) and `mathieuA(99, 1)` returned 9801.0025510 (SciPy: 9801.00005102; the old pin of #989 held the wrong value). `a_n(q)` and `b_n(q)` now use the tridiagonal matrix of the parity class with `max(ceil(n/2) + ceil((10 + 2 sqrt(2n+1)) |q|^(1/4)) + 30, m + 40)` harmonics and one eigenvalue by Sturm bisection (`symTridiagEigenvalue`; the error against SciPy is below 5e-14 relative). For `|q| >= max(1e5, 10 (2n+1)^4)` they use the eight-term asymptotic series of DLMF 28.8.1, so the cost does not grow with `q` (`mathieuA(3, 1e100)` is `-2e100`); at the change of method the two agree to 6e-15. `a_n(-q)` and `b_n(-q)` map by DLMF 28.2.21, `q = 0` gives `n^2` and `q = +/-Infinity` gives `-Infinity`. The order limits are 99 for `mathieuA` and 100 for `mathieuB` (the messages are unchanged).
- **Range losses of `bernoulli`, `catalan`, `siegelZ`, `sphericalHarmonic`, `rootsHermite` and `rootsLaguerre` (#1102):** `bernoulli(n)` for even `n` from 190 to 258 uses `B_n = ±2 n! ζ(n) / (2π)^n` (`ζ(n) = 1` in double precision), so `bernoulli(198)` to `bernoulli(258)` are finite (they were `Infinity`; the cotangent recursion keeps `n < 190`, and `bernoulli(20)` is unchanged). `catalan(n)` for a number runs the product `C_{k+1} = C_k (4k + 2) / (k + 2)` (exact up to `C_30`) and is `Infinity` from `n = 520`, so `catalan(141)` to `catalan(519)` are finite and `catalan(30)` is `3814986502092304` (it was `...305`). `siegelZ(t)` for `|t| > 40` uses the Euler-Maclaurin sum (`N = ceil(t/2) + 20`, 17 Bernoulli terms) and the asymptotic series for `θ(t)` (the Borwein series returned `NaN` from `t = 55.6`); the absolute error against mpmath is `2e-14` at `t = 100`, `5e-13` at 1e3, `1e-11` at 1e4, `3e-11` at 1e6 and `1.5e-7` at 1e8, and `|t| > 8e7` (`MAX_SIEGEL_Z_T`, about 20 s) throws a RangeError. `sphericalHarmonic(l, m, ...)` with `l + |m| > 170` uses the normalised Legendre recurrence in logarithms (`sphericalHarmonic(200, 0, 1, 1)` was `NaN`, `(100, 100, 1, 1)` was 0), returns 0 for `m != 0` at a pole, and `l` above `MAX_FERRERS_ORDER` throws a RangeError. `rootsHermite(n)` and `rootsLaguerre(n, alpha)` use the Golub-Welsch method on the new internal `numeric/tridiagonal-eigen.ts` (implicit QL, then two Newton steps on `p_n`, weights from the rescaled Christoffel sum): `rootsHermite(200)` no longer throws (`root scan found 202 of 200`), `rootsLaguerre(1000)` works, and the limit rises from 500 to 7000 (`MAX_GAUSS_RULE_DEGREE`, about 20 s); `rootsHermite` is exactly symmetric. `sphericalBesselY(400, 1)` is `-Infinity` (#1116), and `zeros(2, 3, 4).size()` and `zeros(1e4, 1e4, 1e4)` were fixed by #1311 and are pinned.
- **`chebyshevT`, `legendreP` and `laguerreL` with an array bound the work of the whole call (#1290):** these three have an order limit for each scalar (`4e9`, `2.5e9`, `1e9`), so an array of 1000 elements at the largest degree ran for hours. The three Float64Array forms now add the recurrence steps of every element (`assertArrayWork` of `utils/limits.ts`, the same helper as `besselJ` and `besselY`) and throw a RangeError before any recurrence when the total is above the limit of the scalar (`MAX_CHEBYSHEV_ORDER` is new). For `|x| > 1`, `chebyshevT` and `legendreP` count the steps to the first overflow (`709.8 / acosh|x|` and `709.8 / ln|x|`), so `chebyshevT(3e9, 1000 elements at 1.5)` still returns `Infinity` for every element; `laguerreL` counts the full degree. A NaN element counts no steps, and a degree above the limit of the scalar keeps the message of the scalar. `hermiteH` has no limit and overflows within a few hundred steps for every `x`. `jacobiP` and `gegenbauerC` have no array form.
- **`besselJ` and `besselY` with an array bound the work of the whole call (#1132):** each scalar has its own order limit, so an array of 1024 elements at order `2.4e9` ran for hours (the scalar limit allows about 20 s for each element). `besselJ(n, xs)` and `besselY(n, xs)` with an integer order of at least 2 now add the recurrence steps of every element (`assertArrayWork` of `utils/limits.ts`, a downward sweep counts as `MAX_RECURRENCE_ORDER / MAX_BESSEL_J_SWEEP` upward steps) and throw a RangeError when the total is above `MAX_RECURRENCE_ORDER` (`2.5e9`). The check runs before any recurrence, for arrays below and above the WASM threshold. The message reads `besselY: order 2400000000 over 1024 elements needs about ... recurrence steps, above the supported maximum of 2500000000 per call`. An element that returns at once (a zero result of `besselJ`, a non-finite `x`, `x <= 0` for `besselY`) counts no steps, and an element above its own limit keeps the message of the scalar.
- **Bessel, spherical Bessel and Chebyshev functions no longer return NaN where the value is finite, 0 or infinite (#1116):** `besselJ(nu, x)` with a real order `nu > 0` and `x < 1e-5` uses the power series, so `besselJ(0.5, 1e-300)` is `7.98e-151` (it was NaN; the Temme sweep divided by `x`). The worker kernels of `besselJ` and `besselY` now carry `_lgamma`, which the series needs. `sphericalBesselJ` and `sphericalBesselI` use a power series for `|x| < 1` (`sphericalBesselJ(1, 1e-300)` is `3.33e-301`, `sphericalBesselJ(3, 1e-300)` is 0). `sphericalBesselY` returns the first infinity with the sign `(-1)^(n+1)` for a negative `x` (`sphericalBesselY(50, 1e-10)` is `-Infinity`, it was NaN). The downward sweep of `sphericalBesselJ` and `sphericalBesselI` keeps `f_n` unscaled and counts the rescales that follow, and `sphericalBesselI` multiplies by `i_0` in logarithms when `sinh(x)` overflows (`sphericalBesselI(1000, 1000)` is `6.95e227`, it was `Infinity`; `sphericalBesselI(5000, 1000)` is 0). `sphericalBesselK` runs on `e^x k_n` (`sphericalBesselK(1000, 1000)` is `7.99e-235`, it was 0) and ends at once with 0 when an upper bound of `k_n` is below the smallest double. `chebyshevT(1000, 1.5)` is `Infinity` and `chebyshevT(1001, -1.5)` is `-Infinity` (they were NaN). Two results of #989 change as the true value requires: `sphericalBesselY(4e8, 5)` is `-Infinity` (it was NaN) and `sphericalBesselK(1.8e9, 1e4)` is `Infinity` (it was 0). `sphericalBesselI(0, x)` uses `ln i_0` when `sinh(x)` overflows: `sphericalBesselI(0, 712)` is 1.16e306 (it was `Infinity`) and `sphericalBesselI(0, Infinity)` is `Infinity` (it was NaN). `sphericalBesselJ` scales its downward sweep by the larger of `|j_0|` and `|j_1|`, so `sphericalBesselJ(10, Math.PI)` is 5.4855e-6 (it was 2.7787e-6; `j_0` is a rounding error at `x = k pi`).
- **Core `BigNumber` `add`, `subtract`, `ln`, `log10` and fractional `pow` with a large exponent (#1249):** `add` multiplied the operand of the larger exponent by `10^gap`, so `1e100000000 + 1` did not return in 25 seconds and `1e2000000000 + 1` threw `RangeError`. Now, when the larger operand dominates the sum, the smaller operand becomes a sticky value of the same sign (`10^(m - 1)`, with `m = min(exponent, order - precision - 2)`), so the gap is at most `precision + 3` digits. Every rounding mode gives the result of the exact sum (`1e1000000 - 1` with rounding `down` is 64 nines). `ln` halved its argument once for each factor of 2, so `ln(1e100000)` took 12 to 15 seconds and `ln(1e1000000)` did not return. `ln` now writes the argument as `c * 10^q` with `1/sqrt(10) <= c < sqrt(10)` and adds `q * ln(10)`. So `ln`, `log10`, `log` and a fractional `pow` run in milliseconds for every exponent, `1e9007000000000000` included. The tests compare 21 values of `ln` with mpmath at precision 64, and `add` with an exact bigint sum in every rounding mode (`core/tests/bignumber-add-ln-1249.test.ts`). A fractional `pow` keeps one more work digit for each integer digit of `y * ln(x)`, because `exp` turns the absolute error of its argument into a relative error. Before, 166 of 408 random cases had wrong last digits; now 0 of 408 differ from mpmath.
- **Core `BigNumber` `add` and `multiply` that overflow with a wide operand:** an operand with more digits than the precision and an exact result above `maxExponent` gave `0`. The result is now `Infinity`, as for an operand that fits the precision.
- **BigNumber `zeta`, `expm1`, `sinh` and a large argument of `expm1`, `sinh`, `cosh` and `tanh` (#1166):** `zeta` took the number of Borwein terms from `config.relTol` (12 digits), so `zeta(2)` at precision 64 was correct to 8 digits. The count now follows the precision, the series runs with guard digits, and a table of the terms replaces the sums of factorials (`zeta(2)` takes 20 ms at precision 64). The reflection formula now uses pi at the work precision, so `zeta(-1)` is `-1/12` to 64 digits. The `expm1` of the functions package (typed, factory, compat and the expression parser) calls the BigNumber method, so `expm1(1e-70)` is `1e-70` and was `0`. `sinh` is `(e + e / (e + 1)) / 2` with `e = expm1(|x|)`, so `sinh(1e-40)` at precision 20 is `1e-40` and was `0`. `expm1(-1e10)`, `tanh(1e10)`, `sinh(1e10)` and `cosh(1e10)` threw `RangeError`, because `exp(x) - 1` built `10^gap`; they now return `-1`, `1` and `exp(1e10) / 2` (#1249 fixes the sum). An argument beyond the exponent range gives `Infinity` for `sinh` and `cosh`. The tests compare the four functions with mpmath values at precision 64 (`core/tests/bignumber-sinh-expm1-1166.test.ts`). `zeta` of a BigNumber uses exact special values: the pole at 1, the value -0.5 at 0 and 0 at a negative even integer. Before, `zeta(1 + 1e-25)` gave `NaN` and `zeta(1e-40)` gave `-0.5`. The terms k^s use one `pow` for each prime k, so `zeta(0.5)` at precision 64 calls `ln` 26 times and not 98. Next to the pole (|s - 1| below 10^-precision), `zeta` returns 1 / (s - 1) + 0.5772156649015329; before, `zeta(1 + 1e-3001)` gave no result in 170 s.
- **BigNumber `factorial` of a large n (#1115):** `bigFactorial` multiplied n terms for every n, so `factorial(bignumber(1e9))` did not return (`factorial(bignumber(3e5))` took 557 ms since #1118). Above n = 10000, and above 100 times the precision, it now uses the Stirling series with the Bernoulli numbers from the tangent numbers, at a work precision that keeps the integer digits of `ln(n!)`. It falls back to the exact product when the series does not converge. `factorial(bignumber(1e9))` takes milliseconds and equals mpmath to 64 digits (`9.9046265792229937372808211050657043217172213900293119277105...e8565705522`). The results for n = 10001 and 20000 equal the exact product rounded to the precision, and an n above the range of a number gives `Infinity`. The successor and the predecessor of a safe integer n are exact, so `factorial(bignumber(100000))` at precision 5 is 100000! and was 99999!.
- **BigNumber `gamma`, `factorial` and `zeta` of a value that is not an integer (#1291):** `gamma` threw "Integer BigNumber expected", so `zeta(bignumber(-0.5))` threw, and `zeta(bignumber(-1e-40))` gave `-0.5`. `gamma` of a positive non-integer now shifts the argument above the precision and uses the Stirling series; a negative non-integer uses the reflection formula. `zeta` of a negative argument uses the reflection formula with extra work digits next to the pole, next to a trivial zero and for the integer digits of s. `gamma(NaN)` and `factorial(NaN)` give `NaN` and gave `Infinity`. This is a deliberate difference from mathjs, which gives `Infinity`, and agrees with the number signature of both libraries. `zeta(-(1e30 + 1))` gives `-Infinity` and gave `NaN`. The tests compare 60 values of `gamma` and 60 values of `zeta` with mpmath at precision 20 and 64 (`functions/tests/bignumber-gamma-zeta-negative-1291.test.ts`).
- **`solve`, `solveExact`, `integrate`, `expand` and `coefficientTexts` follow-ups (#966):** ten items that #965 left open. (1) `polynomialCoefficients` counts the degree of a power after the zero coefficients of its base cancel, so `solve('(x-x)^1000000000')` is an identity and not a degree error. (2) `solve` reports an expression that the simplifier reduces to 0 (`sin(x)-sin(x)`) as an identity. (3) The numeric scan finds a root that touches zero between two grid points, at the point where the slope changes sign: `solve('(x-1)^2', 'x', { numeric: true, range: [-3, 3] })` is `[1]`. The slope comes from the symbolic derivative (a 5-point stencil when there is none), so a touching root is exact to rounding: `(x^2-1)^2` gives -1 and 1 (a central difference gave 0.999999999982). A scan of 1e6 intervals with 16000 local minima takes 5.4 s where it took 3.9 s. (4) The irrational roots of a quadratic have one text and one order, from exact bigint arithmetic: `x^2-0.5` gives `-sqrt(2)/2` and `sqrt(2)/2`. (5) `solveExact` keeps the text of a value built from integers, `pi` and `sqrt(...)`: `sin(x)=sqrt(2)/3` gives `asin(sqrt(2)/3)`. (6) `integrate` writes the power rule as `p*x^(n+1)/q`: `5*x^3` is `5*x^4/4`. (7) The power is refused when a partial product has more than 10000 terms (the limit of #1176), so `expand('(x+y+z+w)^900')` ends at once and `(x^3+x^2+x+1)^100` (301 terms) still expands. (8) The root of a linear polynomial is the correctly rounded quotient of the coefficients as typed: `1e-20*x-1e-30` is `1e-10`. A coefficient reads as a small fraction only when it is the double of that fraction, so `x-0.30000000000000004` keeps its root and is not `0.3`. (9) `solveExact` solves a polynomial of degree 1 or 2 and gives its roots as exact text. (10) `coefficientTexts` writes each coefficient with a small fraction as that fraction, whatever the other coefficients are: `[0.5, 0.25, 2]` gives `['1/2', '1/4', '2']`. The fraction match is relative to the coefficient, so a coefficient below `1e-14` stays a decimal and is not written as `0/1`. This changes output text: `expand('0.5*x*(x+1)')` is now `1/2*x^2 + 1/2*x` (it was `0.5*x^2 + 0.5*x`), and each function that writes a polynomial through `coefficientTexts` changes in the same way. It reverses the rule of #887 that a polynomial keeps its decimals when each of its fractions has a finite decimal.
- **`symbolicIntegral`, `laplace` and `inverseLaplace` (#1024):** `symbolicIntegral('cos(x)^2')` and `symbolicIntegral('x^3*log(x)')` returned the `integral(...)` marker, and `laplace('t*exp(-t)')` and `inverseLaplace('1/(s+1)^2')` returned the `L{...}` and `L^-1{...}` markers. A power of `sin(a*x+b)` or `cos(a*x+b)` (integer power 2 to 64) now uses the reduction formula, and a polynomial times `log(a*x+b)` goes by parts with exact polynomial division, so no log term remains in the result. `laplace` reads sums with constant factors, `t^n`, `exp(a*t)`, `sin(w*t)` and `cos(w*t)` terms, and the shift theorem. `inverseLaplace` reads a rational function of `s`: real poles with multiplicity, one complex pair, checked at three points before it returns a result. An input outside these rules keeps the `integral(...)` marker in `symbolicIntegral`, because that marker parses as a call. `laplace` and `inverseLaplace` throw the new exported `NoClosedFormError` for such an input, because the `L{...}(s)` and `L^-1{...}(t)` texts do not parse. A rational function with two real poles that are too close to separate (`1/(s^2-1e-14)` gave `t`) throws `NoClosedFormError` in `inverseLaplace` and an `Error` in `inverseLaplaceTransform`. The sampled table of `inverseLaplaceTransform` compares values with a relative tolerance, so `1/(s-1e-9)` is not read as `1/s`. A `log` with a base (`x*log(x, 2)`, `log(x, 10)`) keeps the marker: each gave the antiderivative of the natural logarithm.
- **`limit` of a 0/0 or c/0 quotient (#1022):** the sampling path returned the last finite sample at a distance of 1e-10. At that distance `1 - cos(h)` rounds to 0, so `limit('(1-cos(x))/x^2', 'x', 0)` was 0 and not 0.5, and `1/h` = 1e10 stood in for Infinity. A quotient now takes L'Hopital's rule with symbolic derivatives (at most 8 steps) before any sampling. A pole gives `Infinity` or `-Infinity` for each side, with the sign read from the current pair of derivatives, and NaN when the two sides disagree. A finite result must agree with a sample on each side, so `abs(x)/x` keeps its sampled one-sided limits. A value of the numerator or the denominator is zero only when it is rounding noise of its own evaluation (`sin(pi)`), so `limit('1e-15/x', 'x', 0, 'right')` is `Infinity` and not 0. The sampling path now returns `Infinity` for values that grow without bound, for samples that overflow to one infinity (`exp(1/x)` from the right) and for samples that move by one sign with steps that do not shrink (`log(x)` from the right is `-Infinity`, it was -23.03). Samples that fall in size by 2 times or more at each step give 0 (`x*log(x)` from the right, it was -2.3e-9). Samples that change sign twice or more and do not fall in size give `NaN` (`sin(1/x)` from the right has no limit). Otherwise the result is the sample where two steps differ least.
- **`taylor`, `series` and `seriesCoefficient` of a function with a singularity near the center (#1023):** the coefficients came from a Cauchy contour sum of radius 0.5 with 16 points. That sum adds a_(k+16) * 0.5^16 to a_k, so each coefficient of `1/(1-x)` was 1.0000152590 and the center value was also wrong. The coefficients now come from three tiers. Power-series arithmetic on the syntax tree comes first (+ - * / ^, exp, log, sqrt, sin, cos, tan, sinh, cosh, tanh, asin, acos, atan): it is exact to rounding at any order, so `taylor('1/(1-x)', 'x', 0, 30)` has every coefficient 1. Symbolic derivatives (f^(k)(x0)/k!, up to order 24) come next, for other functions. A contour sum comes last: it doubles its points until two sums agree, so `gamma(x+1)` has the coefficient -0.5772156649 (it was -0.5772309239). A coefficient that is rounding noise is left out, and a small true coefficient stays (`exp(x)` to order 17 ended at `x^14`). A Fraction center now works (it threw `c.toPrecision is not a function`), and a Complex center off the real line throws a `TypeError` (`i` gave an expansion about 1). The text of a coefficient keeps its exponent: the `x^13` term of `taylor('exp(x)', 'x', 0, 14)` is `1.605904384e-10*x^13` (it was `1.605904384e-1*x^13`, because the trailing zero of the exponent was removed), and a coefficient between 1e-12 and 1e-10 keeps its digits (the `x^14` term was `0*x^14`).
- **`matrix(undefined)` throws (#1284):** an explicit `undefined` data argument gave an empty matrix. The bridge `matrix` (`functions/src/factories/matrix-bridge.ts`) and the compat `matrix` shim now throw `TypeError('Unexpected type of argument in function matrix (expected: string or Array or Matrix or boolean, actual: undefined, index: 0)')` when the call has an argument and the data is `undefined`, as mathjs does (`matrix(undefined, 'sparse')` throws too). The text differs in one word: mathjs names the type `identifier | undefined`. `matrix()` with no argument is still an empty dense matrix of size [0], `matrix('sparse')` is still an empty sparse matrix, and `matrix(data, undefined)` is still read as no format. The only caller in `functions`, `compat`, `expression` and `workbook` that passed an explicit `undefined` was the compat `matrix` shim (it called the factory with `undefined` for a format-only call); it now omits the argument.
- **`matrix()` checks its format (#1284):** `matrix([[1]], 'foo')` returned a dense matrix and `matrix(sparseMatrix, 'dense')` returned the sparse matrix. The bridge `matrix` (`functions/src/factories/matrix-bridge.ts`) and the compat `matrix` shim now check the second argument as mathjs does: `'dense'`, `'default'` and `'sparse'` are the formats, any other string throws `TypeError('Unknown matrix type "foo".')`, a boolean is read as a string (`matrix([[1]], true)` throws `Unknown matrix type "true".`), and any other type throws `Unexpected type of argument in function matrix (expected: string or boolean, actual: number, index: 1)`. `matrix(sparseMatrix, 'dense')` and `'default'` give a dense matrix with the same entries (a native SparseMatrix gives a native DenseMatrix in compat). A matrix argument is copied, as in mathjs: `matrix(m)` and `matrix(m, 'dense')` of a dense matrix give a new matrix with the same entries, and a change to one does not change the other. The format-and-datatype form `matrix('sparse', 'number')` does not check its datatype, and an explicit `undefined` second argument is still read as no format.
- **compat `zeros` and `ones` take every mathjs form (#1288):** the shim took two numbers and ignored the rest, so `zeros([2, 3, 2])` returned `[0]`, `zeros(2, 3, 2)` a 2 x 3 matrix and `zeros(2, 2, 'sparse')` a dense one. A call with two numbers or one number keeps its compat result (`zeros(r, c)` a native DenseMatrix, `zeros(n)` a `number[]`, as `compatToDenseMatrix` and the add fast path expect); every other call goes to the functions `zeros` and `ones`, which give the mathjs shape: an Array size gives an Array (`zeros([2, 3, 2])`, `zeros([])` is `[]`), three or more sizes give a matrix of that size (`zeros(2, 3, 2)`, `ones(2, 1, 2)`, `zeros(1, 0, 0)` has size [1, 0, 0]), and a trailing format gives that storage (`zeros(2, 2, 'sparse')`). `evaluate('size(zeros(2, 3, 2))')` is [2, 3, 2]. `zeros(n)` still returns a `number[]` where mathjs returns a matrix of size [n].
- **Sparse `resize` fills, copies and checks the size (#1279, #1288):** `MathJSSparseMatrix.resize` (`functions/src/factories/matrix-bridge.ts`) ignored the default value, always changed its own matrix and read a size of any length as `[rows, cols]`. So `ones(2, 3, 'sparse')` was all zero, `resize(s, [3, 3], 7)` changed `s`, and `zeros(3, 'sparse')` had the size `[3, undefined]`. It now follows mathjs `SparseMatrix.resize`: a nonzero default value is stored for every new entry (`resize(sparse([[1, 2], [0, 3]]), [3, 3], 7)` is `[[1, 2, 7], [0, 3, 7], [7, 7, 7]]`, and `ones(2, 3, 'sparse')` is a matrix of ones), a zero default stores nothing, `copy` returns a new matrix and leaves this one as it is, and a size that does not have two dimensions throws `Only two dimensions matrix are supported`. A size with a nonzero default goes through the allocation limit of `resize`.
- **`subset` and `reshape` read every axis (#1155):** the dense bridge `_getSubset`, `_setSubset` and `reshape` handled two axes only. An index with a wrong shape for a 3-D matrix or out of range gave a raw `TypeError`, `subset(d2, index(1, [0, 1]))` assignment wrote `[9, 9]` for the replacement `[9, 8]`, assignment of one value to `index([0, 1], [0, 1])` wrote `null`, and `reshape` of a matrix with 3 or more axes built two axes. `subset` now takes one selector per axis, throws `DimensionError` when the number of indices differs from the number of axes, throws `IndexError` for an index out of range (`Index out of range (2 > 1)`) and drops the axis of a scalar index, so `subset(d3, index(1, 0, 1))` is a number and `subset(d3, index(0, [0, 1], 1))` has size [2]. Assignment writes every selected entry (a plane, a row from a vector, or one value for every entry), broadcasts the replacement to the shape of the selection by its trailing axes, gives a replacement with fewer axes the missing axes of length 1 (the rule of the mathjs `_set`: `matrix([[1, 2], [3, 4]]).subset(index([0, 1], 1), [9, 8])` is `[[1, 9], [3, 8]]`), and throws `Dimension mismatch ([2, 1] > [2, 2])` for a replacement that does not fit, as mathjs. An index that selects one entry takes one value only: an Array replacement throws `TypeError('Scalar expected')`. An assignment at or after the end of an axis grows the matrix, as the mathjs `_fit`: `matrix([1, 2, 3]).subset(index(5), 60, 7)` is `[1, 2, 3, 7, 7, 60]` with size [6], and `set([2, 2], 9, 5)` of a 2 x 2 matrix gives a 3 x 3 matrix; a new entry gets the default value of `subset` or `set` (0 when it is not given). Before, the data grew and the size did not (`subset(index(3), 60)` of `[1, 2, 3]` kept size [3]), and a 2-D growth threw a raw `TypeError`. A negative index throws `Index out of range (-1 < 0)`, a non-integer index throws `Index must be an integer (value: 1.5)`, `set` with fewer indices than axes throws `Dimension mismatch (1 < 2)`, and `get` checks each index against the size (`get([4])` of `[1, 2, 3]` throws `Index out of range (4 > 2)`; before, it returned `undefined`). `reshape` uses the core `reshape` and `processSizesWildcard` helpers, so `-1` in a size is read and a wrong number of entries throws `Dimension mismatch`. As the mathjs `DenseMatrix.reshape`, the method changes its matrix and returns it (`a.reshape([4]) === a`), and with `copy` it returns a new matrix; the `reshape` function does not change its input. The sparse matrix has a `reshape` method (mathjs `SparseMatrix.reshape`: two axes, row-major order, one -1). `diag(matrix([2, 4]))` gives `[[2, 0], [0, 4]]`; before, each diagonal entry was the whole vector. Shape change: a scalar index next to a range drops its axis, so `subset(d2, index([0, 1], 1))` has size [2], not [2, 1], and an expression such as `A[2, :]` gives a vector of size [2], as in mathjs 15.2.0. A `subset` assignment does not change the replacement Array of the caller; mathjs 15.2.0 adds axes to that Array in place. (Refs #1155)
- **`resize` and `zeros` keep every axis (#1279):** `MathJSDenseMatrix.resize` (`functions/src/factories/matrix-bridge.ts`) rebuilt the matrix as a 2-D `DenseMatrix` and read only the first two entries of the new size, so `matrix([]).resize([1, 0, 0])`, `zeros([1, 0, 0], 'dense')`, `zeros(1, 0, 0)` and `zeros(2, 3, 4)` lost every axis after the second. It now resizes a copy of the nested data with the core `resize` helper and keeps the whole size, as mathjs `DenseMatrix.resize`: `resize(d2, [2, 2, 2])` pads the new axis with 0, `resize(matrix([1, 2]), [2, 2])` gives `[[1, 0], [2, 0]]`, and a smaller size cuts the data. With `copy` the method returns a new matrix and leaves this one as it is; without `copy` it changes this matrix and returns it, which the factories (`zeros`, `ones`, `matrixFromFunction`, `kron`) rely on. The dense and the sparse `resize` methods take a matrix size (`resize(matrix([3, 3]))`), and `resize([])` gives the first entry of the matrix (`resize(matrix([[1, 2], [3, 4]]), [])` is 1), as in mathjs. The `resize` function does not change its input. `kron([[[1]]], zeros(0, 0))` keeps size [1, 1, 0], as in mathjs 15.2.0 (the size [1, 0, 0] in the issue is not what mathjs gives). (Refs #1102)
- **`sparse()` of a ragged nested array (#1273):** `MathJSSparseMatrix._fromDenseArray` (`functions/src/factories/matrix-bridge.ts`) took the column count from the first row and read a 1-D input from its first element only, so the entries of a longer later row were lost: `sparse([[1], [2, 3]])` had size [2, 1] and no 3, `sparse([[], [1]])` size [2, 0] and no 1, and `sparse([[1], 2])` threw `Matrix must be two dimensional (size: [2, 1, 1])`. It now follows mathjs `SparseMatrix`: the column count is the length of the longest row, a value that is not an Array is a row of one entry, and a short row is read as zero after its last entry. `sparse([[1], [2, 3]])` gives size [2, 2] and `[[1, 0], [2, 3]]`, `sparse([[1, 2], [3, 4, 5], [6]])` size [3, 3], `sparse([[], [1]])` size [2, 1] and `sparse([[1], 2])` size [2, 1] (`[[1], [2]]`). `matrix(data, 'sparse')`, compat `sparse` and `new SparseMatrix(denseMatrix)` use the same code. A rectangular input, a 1-D input (a column) and the `Matrix must be two dimensional` RangeError of an input with 3 or more axes are unchanged. The dense side of this issue (`matrix([[1], [2, 3]])`) is fixed with #1092.
- **`matrix()` of a ragged nested array (#1092, #1273):** the MathJSDenseMatrix constructor (`functions/src/factories/matrix-bridge.ts`) took the size from the first element of each axis and did not check the other rows, so `matrix([[1], []])`, `matrix([[1, 2], [3]])` and `matrix([[1], [2, 3]])` kept rows of different lengths under one size, and `fft(matrix([[1], []]))` failed later with a `multiplyScalar` TypeError. The constructor now calls the core `validate`, as the mathjs DenseMatrix does, so these inputs throw the mathjs RangeError (`Dimension mismatch (0 != 1)`, `(1 != 2)`, `(2 != 1)`; a value where a row is expected gives `(1 < 2)`, a row where a value is expected `(2 > 1)`). This covers `matrix()`, `create()`, the factory `createDenseMatrix`, compat `matrix`, the expression `matrix([[1], [2, 3]])` and the factories that build a matrix from an Array. Only data of unknown shape is validated. Every producer that builds a result of known shape (`add` and the other element-wise operations, `multiply`, `pinv`, `random`, `clone`, `fromNative`, `createDenseMatrix(opts)`) passes `{ data, size }`, which is not validated (as in mathjs), so these paths do no extra work. The constructor also copies Array data, as in mathjs, so `matrix(d).set([0, 0], 9)` does not change `d`.
- **`matrix([1, 2])` of the matrix package (#1013):** `readNestedMatrix` in `matrix/src/types/DenseMatrix.ts` read `nested[0]` as a row, so `matrix([1, 2])`, `DenseMatrix.fromArray([1, 2])` and `new DenseMatrix([1, 2])` threw `DenseMatrix nested array must be a non-empty rectangular array of numbers`; mathjs gives a vector of size [2]. A DenseMatrix has only `rows` and `cols`, so a 1-D array of numbers now gives a 1 x n row matrix (`matrix([1, 2])` has `rows` 1, `cols` 2, `toArray()` `[[1, 2]]`), the orientation of mathjs broadcasting (`add(matrix([1, 2]), [[1, 2], [3, 4]])` adds the vector to each row). An empty array and `[[]]` still throw `non-empty`, a mix of numbers and rows (`[1, [2]]`, `[[1], 2]`) throws `rectangular`, and a non-number element throws `numbers`. The first parameter of `fromArray`, of the constructor and of `matrix` is widened to `number[][] | number[]`. 2-D input is unchanged.
- **`symbolicEqual` is `true` for an exact polynomial identity (#1178, #1014 item 3):** `symbolicEqual('(x+1)^2', 'x^2+2*x+1')`, `('1/3+sqrt(2)-sqrt(2)', '1/3')`, `('sqrt(2)/3+1/3', '(sqrt(2)+1)/3')` and `('(x+1/3)*sqrt(3)', 'sqrt(3)*x+sqrt(3)/3')` were `false`: the difference folds to a decimal with a rounding residue, and `simplify` does not expand a power of a sum. The new `cas/exact-identity.ts` compares both sides as polynomials over their variables and function calls with integer arithmetic, and only when the caller gives no options. mathjs 15.2.0 gives `false` for these pairs: the difference is deliberate. A matrix, a string, a call of `random`, a constant without a finite value and an input above the size limits stay with `simplify`. A coefficient of more than 4096 bits also stays with `simplify`: without that limit `symbolicEqual('(x+1e300)^300', '(x+1e300)^300')` took 12 s.
- **`rationalize`, `simplify` and `variables` differences from mathjs (#1177):** `rationalize('(2/5+x*x - x)^4')` did not finish; a one-variable expression with more than 8 expanded terms is now read with exact polynomial arithmetic (`(1+x)^6` is exact; `(1-x)^5` threw `Invalid ^ placing` after 30 s). `rationalize('x^2/3+1/3')`, `(x+1)^2/3` and `log(2)*x^2 + 1/3` threw `Operator / invalid`; they return the mathjs texts, and `(2/5+x)^2` ends with `0.16000000000000003`. `simplify('factorial(5)/7')` and `atan2(1,1)*x` gave a 64-digit BigNumber; they give `120 / 7` and `0.7853981633974483 * x`. `simplify('det([1,2;3,4])*x')` stayed unevaluated and now gives `-(2 * x)`; `simplify('size([1,2])')` threw and now gives `[2]`. `variables('1e3*x')` returned `['e3', 'x']` and now returns `['x']`. Items 3 (`complex(2,0)*x`) and 6 (`log(8,2)/3`) were already correct and are pinned. `rationalize('(x+1)*(x-1)')` threw `Invalid - placing` and `rationalize('x^2+3*x+2')` threw `Invalid + placing`: `simplify` applied its factored form after the rules of `rationalize`, so the expanded polynomial was factored again. The factored form now applies to the default rules only, and the results are the mathjs texts (`x ^ 2 - 1`, `x ^ 2 + 3 * x + 2`). `rationalize('(x+1)^5-(x+1)^5')` did not finish; the exact reader now returns `0` for a polynomial that cancels. A division by a constant that is no power of 2 can differ from mathjs in the last digit of a coefficient, because the first rules of `rationalize` turn the division into a float factor and distribute it before the exact reader runs, and the sums then round in another order than in mathjs: `rationalize('(x+1)^3*(x+2)/3')` gives `2.3333333333333335 * x`, and mathjs gives `2.333333333333333 * x`. On main this input threw `Operator / invalid`.
- **`simplify` printed a decimal as a ratio of large numbers (#1175):** `simplify('66079.39738442015')` printed `6.977852205e+9 / 1.05598e+5` (also `22026.465794806718*3`, `exp(10)*3` and `59760.92063816244 + x`). `_exactFraction` accepted a number when a MathTS Fraction reproduces it, and that class reproduces more doubles than the `fraction.js` class that mathjs asks. It now asks `fraction.js` (an existing dependency), so a decimal with no small exact fraction stays a decimal, and `simplify('1e-7')` prints `1 / 1e+7` as in mathjs (it printed `1e-7`). A number with a small exact fraction is unchanged (`0.1+0.2` is `3 / 10`). For 2000 values of `exp(12*u)`, 307 results differed from mathjs 15.2.0 before the change and none differs after it.
- **Four small CAS and LaTeX defects (#1014 items 1, 2, 4, 5; item 3 is fixed with #1178):** `factor('x^2/2-1/2')` returned the input; it gives `(x - 1)*(x + 1)/2` now (the integer polynomial of the common denominator is factored and divided by it), and the content path of `factor` no longer cuts a number literal (`2*x/3-2/3` gave `2*(x/3 + -/3)`, `2^3*x+4` gave `2*(^3*x + 2)`, `4*x+2.5*y` gave `2*(2*x + .5*y)`, all wrong values) and writes `x - 1`, not `x + -1`. `symbolicPartialDerivative('x^2*y', 'x')` returned the placeholder `d/dx(x^2*y)`; it gives `2 * y * x` (the derivative of the tree) when the term reader leaves a placeholder. `realRoots([1, -3, 2])` returned `[0.49999999999272404, 1.0000000000218279]`; Newton steps inside the bisection bracket give `[0.5, 1]` (the documentation now states the ascending coefficients, `tol` and the order of the roots). The LaTeX of `not true` was `\negtrue`; a space now separates a command (`\neg`, `\cdot`, `\wedge`, `\mod`) from an operand that starts with a letter (`\neg true`, `2\cdot true`).
- **`simplify` of `gcd` and `lcm` of constants (#1321):** `simplify('gcd(4,6)')` gave `1`, `simplify('gcd(12,18)+x')` threw `JSON.stringify cannot serialize BigInt`, and `simplify('lcm(1/2,1/3)*x')` stayed unevaluated. The Fraction signature of `gcd` called `Fraction.gcd()`, which takes no argument and returns `1n`; the Fraction signature of `lcm` called a method that `Fraction` does not have. Both now use the fraction.js definition (`functions/src/arithmetic/fraction-gcd.ts`), and the results are the mathjs texts `2`, `x + 6` and `x`. `replacer` now tags a bigint as `{"mathjs":"bigint","value":"5"}`, as mathjs does, and `simplify` uses the same replacer, so `simplify('2*x+3*x')` with `number: 'bigint'` gives `5 * x`. `reviver` reads the bigint tag back as a bigint.
- **A result matrix takes its size from the operands (#1337):** the nested data of a matrix with a zero dimension does not show its size: `toArray()` of a 0 x 3 matrix is `[]`, and `arraySize([])` is `[0]`. Each site that made a matrix from the nested data of its result lost the second dimension, so `multiply`, `add` and `subtract` of 0 x 0 matrices gave a matrix of size `[0]`. Each site now states the size from its operands through one constructor (`denseOfSize`, `sparseOfSize`), and reads the size of a matrix through one reader, `matrixSize` of `@danielsimonjr/mathts-core/internal`. The reader replaces the local size reads of eleven sites in `functions` and `compat`, the public `size` function among them. `sparse(zeros(0, 3))` and `matrix(zeros(0, 3), 'sparse')` keep the size 0 x 3 (they gave 0 x 0, so `det` of the result was 1), and compat `matrix(x, format)` of a native 0 x 3 matrix keeps its size (a CSR source threw `TypeError`). `freqz` throws `RangeError: freqz: b must be a vector (size: [0, 3])` for a coefficient matrix that is not a vector; it returned a 512 x 0 response. Compat `divide` of two native `DenseMatrix` operands gives a native `DenseMatrix`, as `inv` and `sqrtm` do; it gave the boxed class. `concat` and `diag` of 0 x 0 matrices give the size `[0]`, as mathjs 15.2.0 does, so they do not change. Differences from mathjs 15.2.0, where mathjs loses the size or throws: `multiply(zeros(2, 0), zeros(0, 2))` is a 2 x 2 matrix of zeros (mathjs `TypeError`); `pinv(zeros(3, 0))` is 0 x 3 and `pinv([[]])` is `[]` (mathjs `RangeError`); `random(matrix([0, 3]))`, `add(matrix([]), zeros(0, 3))` and `mod(zeros(0, 3), [])` are 0 x 3 (mathjs `[0]`); `sparse(zeros(0, 3))` is 0 x 3 (mathjs 0 x 0). `divide(2, A)` of a 3-D A throws the mathjs `RangeError: Matrix must be two dimensional`.
- **`expand` of a polynomial with more than 10000 terms (#1176):** the polynomial reader of the CAS bounded the degree (1000) but not the number of terms, so `expand('(a+b+c+d+x)^21')` (12650 terms) took seconds, `(a+b+c+d+x)^40` took 28 s and `(a+b+c+d+x)^60` did not end in 100 s. `polyMul` now combines the terms as it makes them and throws a `PolynomialSizeError` (a `RangeError`, limit `MAX_POLYNOMIAL_TERMS` = 10000, in `functions/src/cas/polynomial-limits.ts`) as soon as a partial product holds more than 10000 distinct terms; `expand` reports `expand: the polynomial has more than 10000 terms, the most that the CAS builds`. The degree error still comes first. `(a+b+c+d+x)^19` (8855 terms) and a dense univariate product give the same result as before. The package exports `PolynomialSizeError` next to `PolynomialDegreeError`, so a caller can test `instanceof`.
- **`expand` of an input that is not a polynomial keeps the parentheses of a product and of a square (#1167):** the fallback of `expand` (an input with a function call such as `sin(x)`, or a purely numeric product) wrote the sum of a distributed product without parentheses, so a factor, a divisor, an exponent or a minus sign bound to one term only: `expand('2*(1+2)*(3+4)')` had the value 24 (42), `expand('(1+2)*(3+4)/2')` 17 (10.5) and `expand('(1+2)*(3+4)^3')` 141 (1029). The rewrite of `(s)^2` to `(s)*(s)` also changed the value of `1/(1+2)^2`, `(1+2)^2^2` and `(a+b)^23`. The fallback now puts the sum in parentheses when the product has a neighbour, and leaves a product unchanged when it follows `/` or `^` or precedes `^`. `expand('(a+b)*(c+d)')` gives the same text as before. The split of a factor into its terms also cut a sign after an operator and the sign of an exponent literal: `expand('(1-2)*(3-4)*(5+6)')` gave the text `1**5 ...` and `expand('(2e-3+1)*(3+4)')` gave `2e*3 ...`, and neither text parses. A minus is now a cut only after an operand and outside a number literal.
- **Matrix 2-norm of a non-finite entry, `corr` near `Number.MAX_VALUE` and BigNumber `eigs` of a pair at 1e200 (#1285):** (1) `norm(matrix([[bignumber(NaN), 0], [0, 1]]), 2)` returned 1, because the NaN entry was dropped. The 2-norm of a matrix with a NaN entry is now NaN, and with an infinite entry it is Infinity (NaN first), for the factory `norm` and for the public typed `norm`; the result is a BigNumber when an entry is a BigNumber. `eigs` of a non-finite matrix still throws a RangeError (#1243). Two results change: the 2-norm of a number matrix with an infinite entry was NaN and is now Infinity, and the 2-norm of a matrix of BigNumber or Complex entries with a non-finite entry threw the RangeError "eigs: matrix entries must be finite" and is now NaN or Infinity. mathjs 15.2.0 gives 1 for a number NaN entry, a mathjs defect that this package does not copy. (2) `corr([MAX, MAX / 2, MAX / 4], [1, 2, 3])` returned NaN because the mean overflowed. A list with an entry above 2^500 is now divided by an exact power of 2 before the mean, which does not change the correlation. (3) `eigs` of the BigNumber matrix `[[0, -1e200], [1e200, 0]]` returned NaN: a complex eigenvalue is held in numbers, and the discriminant -4e400 is not a number. A BigNumber matrix whose entries have a decimal order above 150 or below -150 is now divided by an exact power of 10 before the solve. (4) The 2-norm of `[[3e-10, 1e-10], [2e-10, 4e-10]]` is 5.12e-10 since #1268; a test pins it.
- **`eigs` of a Matrix of numbers (#1179):** the native solver served an Array of numbers only (`isNumericSquare`), so `eigs(matrix(A))` ran the general factory solver. That solver threw "The eigenvalues failed to converge" for the matrix of #1238 and gave eigenvectors that fail `A v = lambda v` for complex eigenvalues (`eigs(matrix([[0, -1], [1, 0]]))`). A Matrix of numbers now takes the same native solver. `values` is a Matrix and each eigenvector is a Matrix (`matricize: false` gives Arrays). The value order does not change: |lambda| ascending, then real part descending, then imaginary part descending. A matrix of numbers and Fractions (an Array or a Matrix) also takes the native solver, because the factory solves it in numbers (`coerceTypes`): the eigenvector residual of `[[-2.28, -4.27, -4.75], [-2.03, 3.95, -0.25], [-3, -0.76, 1.39]]` with Fraction entries was 2.3e-6 and is now below 1e-13. The values of a matrix with a Fraction entry keep the factory order (|lambda| ascending), as in mathjs 15.2.0. A Matrix with a BigNumber or Complex entry takes the factory solver as before. compat `math.eigs(math.matrix(A))` has a test.
- **Factory `eigs` of a defective BigNumber or Complex matrix with small entries (#1242):** `findEigenvectors` solved the null space with `usolveAll`, which tests the right-hand side of a row with an absolute tolerance (about 1e-15). A coupling of 8.7e-19 read as zero, so `[[s, s], [0, s]]` with s = 2^-60 had two eigenvectors, and one of them failed `A v = lambda v` (relative residual 1); the 3x3 Jordan blocks of the issue had the same defect. The new `nullSpaceUpper` (`complexEigs.ts`) tests a row relative to the row: the residual must be at most `prec / 20` times the largest entry of that row of `U` times the largest component solved so far, and a consistent row sets its component to an exact zero. The limit lies below the coupling of 1e-13 that #1202 keeps as a coupling. A dense matrix with a double eigenvalue (`P diag(2, 2, 5) P^-1`) keeps its three eigenvectors at the scales 2^-60, 1 and 2^40, and `[[1e20, 0, 0], [0, 1, 1], [0, 0, 1]]` keeps its two. The limit is a trade for a dense matrix with a double eigenvalue. Of 20 seeded dense BigNumber matrices `P D P^-1` per scale (order 3 to 5, a double eigenvalue), 20, 20 and 19 keep every eigenvector at the scales 1, 2^40 and 2^-60. A count can change between runs, because inverse iteration starts from a random vector. A lost eigenvector is a missing one, not a false one. `usolveAll` is no longer a dependency of `eigs`.
- **Factory `eigs` of a BigNumber or Complex matrix with a complex conjugate pair (#1238):** `complexEigs` iterated the QR algorithm with the single corner shift, which a real shift cannot use to separate a complex pair, so a general 4x4 matrix (`[[1.552, -1.952, 1.325, 4.959], ...]`) and some 6x6 matrices threw "The eigenvalues failed to converge" (on `main`, 7 of the 40 random 6x6 BigNumber matrices of the test and 5 of 40 with Complex entries). A real matrix now takes a Francis double-shift step (`M = A^2 - sA + tI`, `Q` from the QR of `M`, `A' = Q^T A Q`) when the trailing 2x2 block has a complex pair. A Complex matrix takes the Wilkinson shift. The exceptional shift of #1202 stays on every tenth step. `eigenvalues2x2` also scales a block with entries above 2^500 or below 2^-500 by an exact power of 2, because the square of such an entry left the number range and gave NaN.
- **`eigs` and `eig` of a number matrix with a complex pair beside a huge entry (#1240):** `eigs([[1e20, 0, 0], [0, 0, 1], [0, -1, 0]])` returned real eigenvalues, and `eigs([[1e20, 0, 0], [0, 1e-5, 1], [0, -1, 1e-5]])` returned real eigenvalues, not the pairs +-i and 1e-5 +- i. There were two causes. (1) The Hessenberg QR of `eigGeneral` (`matrix/src/operations/eig.ts`) took the norm of the whole matrix as the scale of a pair of zero diagonal entries (`if (s === 0.0) s = norm`), so a coupling of size 1 beside a huge entry read as zero and the 2x2 block split into two real values. The scale is now the sum of the neighbouring sub-diagonal entries, as in LAPACK dlahqr. (2) The functions `eigs` (`native-accel.ts`) read an eigenvalue as real when `|im| <= 8 n eps max|A|`, a tolerance of the whole matrix that is above 1 beside an entry of 1e20. The tolerance now uses the largest entry of the rows whose Gershgorin disc holds the eigenvalue (`makeIsReal`). (3) An entry of 1e15 that couples the pair to an isolated eigenvalue (`[[0, 1, 1e15], [-1, 0, 0], [0, 0, 3]]`) still made the pair real, and an entry of 1e10 below the diagonal (`eig([[3, 0, 0], [1e10, 0, 1], [0, -1, 0]])`) gave 52.9, -49.9 and -0.0011. The matrix `eig` now balances the matrix before the QR iteration (`balanceForEig`, a new export: the permutation and the power-of-2 scaling of EISPACK `balanc`, LAPACK `dgebal`), and `makeIsReal` reads the Gershgorin rows of the same balanced active block. The eigenvectors are scaled and permuted back. The order of the values of `eig` can change for a matrix that the permutation reorders. (4) The Francis step tested `x === 0` for every k; at the first k, `x` holds the shift, so a shift of exactly 0 skipped the step and `eig([[3, 1e-8, 0], [1e-8, 0, 1], [0, -1, 0]])` threw "QR iteration did not converge" (couplings 1e-13 to 1e-8). The test is now inside the bulge branch, as in EISPACK `hqr2`. On 200 seeded block-triangular matrices in a random order with couplings 1 to 1e20, `eigs` finds every value. The BigNumber and Complex paths did not have the defect.
- **`sqrtm` of a matrix with large or small entries (#1158):** The Denman-Beavers loop in `functions/src/matrix/sqrtm.ts` stops at an absolute step size of 1e-6 and returned its last iterate without a check. A root with entries above about 2^33 never reaches that step size, so `sqrtm` threw `iterative method could not converge` for about 3 in 10 random SPD matrices times 2^k, for k from 70 to 300. A matrix with entries near 2^-19 is inside the scale window and stopped early (`[[4, 1], [1, 3]] * 2^-19` had a relative residual of 4.5e-8). A result of plain numbers is now kept only when its normalised residual `max|X·X - A| / (n · max|X|²)` is at most 1e-9. Otherwise `sqrtm` runs again on a copy scaled so that its largest entry is in [1, 4), which gives a relative residual of 1e-16. A matrix that Denman-Beavers solves keeps its value bit for bit. The third item of the issue (a span of 1e200 to 1e-200) was fixed in #1122 and is pinned by a test. Tests: `functions/tests/dogfood-1158-1163-1170-sqrtm.test.ts`.
- **`sqrtm` and `matrixSqrtm` of a singular matrix with a real root (#1163):** For the 4x4 singular matrix of the issue, `sqrtm` returned a value with a relative residual of 0.458, and `matrixSqrtm` threw `complex eigenvalues detected`. The Schur form of a singular matrix holds rounding noise in place of the zero eigenvalue (here -6.5e-17), and the Björck recurrence read it as a negative eigenvalue. A negative 1x1 Schur entry within 64 times the machine epsilon of the largest entry is now read as a zero eigenvalue, and the root built on it is kept only when it squares back to T to 1e-12. `sqrtm` falls back to this Schur method when Denman-Beavers does not give a root, so both functions return the SciPy root (residual 2.2e-15). A matrix with no real root, such as `[[0, 1], [0, 0]]`, still throws; for `sqrtm` the message is now `iterative method could not converge` (it was `Cannot calculate inverse, determinant is zero`). Tests: `functions/tests/dogfood-1158-1163-1170-sqrtm.test.ts`, `matrix/tests/dogfood-1163-sqrtm-zero-noise.test.ts`.
- **`sqrtm` of a singular matrix with a real root (#1170):** Denman-Beavers inverts each iterate, so `sqrtm([[0, 0], [0, 0]])`, `sqrtm([[1, 2], [2, 4]])` and `sqrtm([[2, 1], [2, 1]])` threw `Cannot calculate inverse, determinant is zero`. When Denman-Beavers does not give a root, `sqrtm` now takes the Schur method of `matrixSqrtm`, which does not invert an iterate. The three matrices return the SciPy roots (zeros, `[[0.4472, 0.8944], [0.8944, 1.7889]]` and `[[1.1547, 0.5774], [1.1547, 0.5774]]`), and a Matrix input returns a Matrix. `matrixSqrtm` of a singular symmetric matrix built its root from the eigenvectors of `eig` after Gram-Schmidt. The eigenvectors of the repeated zero eigenvalue are not orthogonal, so the root missed the matrix by 1e-9, and `sqrtm` refused it: 25 of 130 random positive semidefinite matrices of size 5 to 12 and rank 2 to 4 threw `iterative method could not converge`. When that root does not square back to the matrix to 1e-12, `matrixSqrtm` now also forms the root from the real Schur form and returns the better root (0 of 130 throw; the largest residual is 1.4e-12). Tests: `functions/tests/dogfood-1158-1163-1170-sqrtm.test.ts`, `matrix/tests/dogfood-1163-sqrtm-zero-noise.test.ts`.
- **`matrixLogm` of a singular matrix with large entries (#1174):** The Schur path checked a small eigenvalue only at or below an absolute 1e-14. The rounding noise of a zero eigenvalue is about 1e-16 times the largest entry, so from a scale of 2^10 up it passed that check, and `matrixLogm` returned a finite matrix for a matrix with no logarithm (the Laplacian of a triangle `[[2, -1, -1], [-1, 2, -1], [-1, -1, 2]]` times 2^10, 2^30 and 2^60 gave a diagonal of -4.83, 9.04 and 29.8). Each eigenvalue at most 1e-8 times the largest diagonal entry of the Schur form is now confirmed on a second Schur form of an exact similarity copy `D·A·D⁻¹` (`D = diag(2^(i mod 2))`). Noise changes between the two forms, and an eigenvalue that is resolved does not, so `matrixLogm` throws `non-positive eigenvalue detected` for the singular matrix and keeps a small eigenvalue that is resolved. A non-positive 1x1 entry of the Schur form now throws at once: before, it sent the matrix to the Newton path, which read the same matrix with its own noise. A 2x2 block of the Schur form takes the same three checks on the modulus of its complex pair, because the noise of two or more zero eigenvalues can form such a block: 22 of 4,500 random rank-deficient positive semidefinite matrices returned a finite matrix without these checks, and 0 of 4,500 with them. A small eigenvalue must also be at least 2 times the backward error of the Schur form: the noise of a zero eigenvalue passed the second form by chance in 16 of 16,000 rank-deficient matrices, always with a ratio near 1, and 0 of 16,000 pass now. A matrix with an infinite eigenvalue throws `eig: matrix has a non-finite entry`, as before. When a small positive eigenvalue is at the rounding noise of the Schur form, the matrix is within that noise of a singular matrix, and no float64 test can tell the eigenvalue from 0. This error has the name `MatrixLogmNumericallySingularError`, and its message tells the user to shift the spectrum (`A + δI`). An eigenvalue that is exactly 0 or negative keeps the plain error. Tests: `matrix/tests/dogfood-1174-logm-singular-large.test.ts`, `matrix/tests/dogfood-logm-finite-guard.test.ts`.
- **`matrixSqrtm`, `matrixLogm` and `matrixSchur` of a matrix with a 2x2 block with complex eigenvalues (#1171):** The Schur deflation test (`matrix/src/operations/schur.ts`) compared the subdiagonal entry with the diagonal only. It split the block `[[10, -1e14], [1e-12, 10]]` (eigenvalues 10 ± 10i) into two 1x1 blocks, so `matrixSqrtm` gave `[[3.1623, -1.5811e13], [0, 3.1623]]` (SciPy: `[[3.4743, -1.4391e13], [1.4391e-13, 3.4743]]`) and `matrixLogm` gave a diagonal of 2.2969 (SciPy: 2.6492). The test now also reads the superdiagonal entry (LAPACK `dlahqr`, Ahues and Tisseur). `matrixSqrtm` and `matrixLogm` find the blocks with the same test, so they read the blocks that Schur left. `matrixLogm` of a real matrix with a complex-conjugate eigenvalue pair now returns its real principal logarithm; it threw `complex eigenvalues detected` before. It takes the square roots of the 2x2 blocks in real arithmetic, after a power-of-2 balance of each block. The balance uses the difference of two logarithms, so a block such as `[[1, -1e160], [1e-160, 1]]` does not give a NaN matrix, and the 2x2 root has no absolute cutoff, so `[[1, -1e70], [1e-70, 1]]` (eigenvalues 1 ± i) does not throw. `matrixLogm` throws when a finite matrix gives a result that is not finite. The Padé step of `matrixLogm` made one elimination for each column of each quadrature node, which is O(n^4), and the new path made that cost reachable for matrices that threw before. It now makes one elimination of `[I + tX | X]` for each node. Each result is identical bit for bit; a matrix of size 100 took 13.1 s and now takes 0.3 s. Tests: `matrix/tests/dogfood-1171-schur-deflation.test.ts`, `matrix/tests/dogfood-1171-extreme-block-ratio.test.ts`, `matrix/tests/dogfood-logm-pade-one-solve.test.ts`; `logm.test.ts` cases 17 and 18 now pin the SciPy values.
- **`peakWidths` returns the widths of `scipy.signal.peak_widths` (#1153):** the walk started at the peak and stopped at the first sample at or below the reference height. It did not stop at the base of the peak, it tested the neighbour of each sample, and it did not check `relHeight`. `peakWidths([1, 3, 1], [0])` returned `[2]` (now `[0]`: an edge sample has no prominence). `peakWidths([5, 1, 3, 1, 5], [2], 1.5)` returned `[4]` (now `[2]`). `peakWidths([0, 1, 2, 3, 4], [2])` returned `[2]` for a sample that is not a peak (now `[0]`). A negative `relHeight` returned a negative width and now throws `RangeError`; a NaN `relHeight` returned `[NaN]` and now throws `RangeError` (SciPy returns `[0]` for NaN). The 19 oracle rows of SciPy 1.16.3 pass to the last bit. Tests: `functions/tests/dogfood-1153-peak-widths.test.ts`. The `prominence` option of `findPeaks` gives the same peaks, except for a signal that holds NaN: a NaN sample now ends the prominence walk, as in SciPy, so `findPeaks([0, NaN, 3, 4, 0], { prominence: 3 })` returns `[]` (it returned `[3]`). An `Int32Array` of peaks returned truncated widths (`[1]` for `peakWidths([0, 1, 5, 1, 0], new Int32Array([2]))`) and now returns the array `[1.25]`.
- **`unwrapPhase` equals `numpy.unwrap` and takes O(n) time (#1147):** the old code subtracted 2π from the difference to the previous unwrapped value one turn at a time, up to 2^20 turns for each sample, so 2000 samples that alternate between 0 and 6e6 took 2812 ms. The new code takes the wrapped step from the raw difference of two neighbours (`numpy.unwrap`, period 2π, discontinuity π, `npy_divmod` modulo) and adds the corrections in one pass: 0.2 ms for the same input. The results equal NumPy 2.3.5 to the last bit and differ from the old results by up to about 3e-11 in relative terms for large steps. The three pins of `dogfood-979-nonfinite-hangs.test.ts` moved to the NumPy values (`[0, 1e300]` is now `[0, 0]`). A Matrix now throws `TypeError: unwrapPhase: phase must be an array or a typed array` (it threw `phase is not iterable`), and a nested array now throws `TypeError` (`[[0, 4], [8, 1]]` returned a string entry). The cost test runs 200,000 samples. A step below π does not run the modulo, so a phase that is already continuous costs no more than before. Tests: `functions/tests/dogfood-1147-unwrap-numpy.test.ts`.
- **Signal functions on a Matrix and on degenerate input (#1145):** `dct`, `idct`, `dst`, `idst`, `hilbertTransform` and `spectrogram` of a Matrix returned `[null]`, `[]` or threw a `RangeError` about `NaN`. Each now throws `TypeError: <name>: signal must be an array or a typed array`. `fftshift` and `ifftshift` of a Matrix or a typed array threw `arr.slice is not a function`; they now return a plain array. A nested array or a 2-D Matrix is now shifted along every axis, as NumPy does: `fftshift([[1, 2], [3, 4]])` returned `[[3, 4], [1, 2]]` (the first axis only) and now returns `[[4, 3], [2, 1]]`. `fftshift` and `ifftshift` of an odd length were swapped with respect to NumPy (`fftshift([0, 1, 2, 3, 4])` returned `[2, 3, 4, 0, 1]`, now `[3, 4, 0, 1, 2]`), and `fftshift-parity.test.ts` pinned the wrong values. `welchPSD` with a Hann window of length 2 (`welchPSD([5, 6])`) returned `NaN` and now throws `RangeError`. `periodogram([5, 6])`, `csd([5, 6], [5, 6])` and `coherence([5, 6], [5, 6])` returned `NaN` for the same window and now throw `RangeError` too. `spectrogram([5, 6])` and `spectrogram([5, 6, 7, 8], { windowSize: 2 })` returned a magnitude of all zeros for the same window and now throw `RangeError` too. `medfilt` and `findPeaks` of a Matrix returned `[null]` and `[]`; each now throws `TypeError` that names the function. `medfilt` now pads the signal with zeros at both ends, as `scipy.signal.medfilt` does, so the edge values change: `medfilt([0, 1, 5, 1, 0])` returned `[1, 1, 1, 1, 1]` and now returns `[0, 1, 1, 1, 0]`, and a window size that is not a positive integer throws `RangeError`. `fftshift` and `ifftshift` of a ragged nested array returned a ragged result and now throw `DimensionError`, as `rfft` does. The JSDoc of `multiTaperPSD` now states the result for an `nfft` smaller than the signal (the mean of the periodograms of non-overlapping frames of `nfft` samples). `multiTaperPSD` did not zero-pad each taper to `nfft`: it returned `[6.6, 13.2, 6.6, 0, 0]` for `[1, 2, 3, 4, 5]`, and for n = 5000 with the default `nfft` of 8192 every bin from 2501 up was 0. The result now equals the NumPy periodogram of the tapered signal. An `nfft` or a `K` that is not a positive integer returned `NaN` bins or a PSD of zeros (`multiTaperPSD([1, 2, 3, 4, 5], { nfft: 2.5 })`) and now throws `RangeError`. `spectrogram([])` returned 129 frequencies and now returns none. `welchPSD` and `bartlettPSD` with an odd `frameLength` returned the last bin at half of its value, because only an even frame ends on the Nyquist bin; the JavaScript path now doubles that bin. The `welch_psd_f64` and `bartlett_psd_f64` kernels of the WASM package (rebuilt) return an empty array for a frame length that is not a power of two, because they zero-pad each frame to the next power of two; the bridge sends them only a power-of-two frame. Tests: `functions/tests/dogfood-1145-signal-degenerate.test.ts`, `functions/tests/signal/fftshift-parity.test.ts`, `assembly/tests/signal.test.mjs`.
- **FFT entry points: measured table and steer (#933):** `fft` of a `number[]` returns a `Complex[]` and takes 1.15 times the time of `fft.js` 4.0.4 at 2^16 samples and 1.61 times at 2^20 (plan built per call). `parallelFFT` of a `Float64Array` takes 0.89 and 1.02 times. `docs/performance.md` has a new section "FFT: pick the entry point" with the table, the host, the method and the result shapes. The root README and `functions/README.md` steer a real `Float64Array` on a latency path to `parallelFFT`. `fft.js` with a plan and arrays that it reuses is faster than every entry point (0.41 and 0.52 times). The tool is `tools/benchmark/functions/fft-entry-points.bench.mjs`; it reads the path of `fft.js` from `FFTJS_MODULE`.
- **`mannWhitneyTest` and `wilcoxon` p-values differ from SciPy (#1148):** `mannWhitneyTest` used the normal approximation with no tie correction and no continuity correction, and it chose the exact distribution when `n1 * n2 <= 400` (SciPy: when a sample has 8 or fewer values and there are no ties). So `mannWhitneyTest([1, 9, 3], [2, 9, 4])` gave p = 0.6625 (SciPy 0.8248), 9 values against 9 gave the exact p = 4.1e-5 (SciPy, normal approximation: 4.12e-4), and 5 values against 100 gave the normal p = 1.7e-4 (SciPy, exact: 2.07e-8). The p-value now follows `scipy.stats.mannwhitneyu` with its defaults: the exact distribution when there are no ties and a sample has 8 or fewer values, otherwise the normal approximation with the tie term in sigma and the continuity correction. The exact count is a truncated Gaussian binomial that costs `min(n1, n2) * (U + 1)` steps, so 8 values against 1,500 take no grid of tables. `wilcoxon` always used the normal approximation with a continuity correction, so `wilcoxon([1, 9, 3, 4], [2, 3, 1, 5])` gave p = 0.5807 (SciPy 0.625). It now follows `scipy.stats.wilcoxon` with its defaults (`zero_method='wilcox'`, `correction=False`, `method='auto'`): the normal approximation for more than 50 differences, the exact distribution for no zeros and no ties, the permutation distribution of the 2^n sign assignments for 13 or fewer differences with zeros or ties, and otherwise the normal approximation. When every difference is zero, `wilcoxon` gives the statistic 0 and p = 1 for 2 to 13 differences and p = NaN for more, as SciPy does (it threw); one zero difference still throws, as SciPy raises. Tests: `functions/tests/dogfood-1148-mw-wilcoxon-scipy.test.ts` (SciPy 1.16.3 values; 740 random Mann-Whitney cases and 829 random Wilcoxon cases agreed to 1e-14 relative).
- **Silent results on NaN and Infinity in `signTest`, `moodMedianTest`, `cummax`, `cummin`, `ecdf`, `medianSelect`, `wassersteinDistance` and `fisherExact` (#1146):** a NaN failed every comparison, so `signTest([1, NaN, 2, 3])` dropped it (statistic 3, p 0.25), `moodMedianTest` of a group with a NaN gave p = 0.465 (SciPy `median_test`: nan), `cummax([1, NaN, 2, 3])` gave `[1, 1, 2, 3]` (NumPy: `[1, nan, nan, nan]`), `ecdf` kept a NaN as a step point (SciPy raises) and `medianSelect([1, NaN, 2, 3])` gave 1.5 (`median` gives NaN). These return NaN as SciPy and NumPy do, and `ecdf` throws a `RangeError`. `wassersteinDistance([Infinity], [Infinity])` gave 0 because the sweep merges equal values; SciPy takes `Infinity - Infinity = NaN`, so an infinite value that occurs twice now gives NaN. An infinite value with the weight 0 also gives NaN, as in SciPy: each CDF is the running weight divided by the total weight in sorted order, so it ends at 1 exactly. `signTest` summed binomial coefficients that overflow above 1,029 values, so 1,100 values gave NaN and `signTest` of 1,030 values with 400 positive gave 0 (SciPy `binomtest`: 7.79e-13); it now calls `binomialTest` above 1,000 values. For up to 1,000 values, `signTest` sums the binomial coefficients directly, so `signTest([Infinity, -Infinity, 1, 2])` gives 0.625 exactly (the log-gamma sum gave 0.6250000000000006). `fisherExact` summed the probability of every table of the hypergeometric range, so a table of 1e6 counts took 9.4 s and 1e9 counts did not end. It now walks from the mode table in both directions and keeps each probability as a product of exact neighbour ratios, with an exact power-of-two rescale. So the time grows with the square root of the counts, the result needs no log-gamma (a log-gamma sum is wrong by 1.3e-5 at counts of 1e9), and a p-value that a double can hold is not 0 (`[[738, 88], [41, 838]]` gives 2.75e-318). A table counts when its probability is at most the observed one times 1 + 1e-14, as in SciPy; the tolerance was 1e-7, so `[[999968, 1e6], [1e6, 1e6]]` gave 0.98803 (SciPy 0.98723). `fisherExact` throws a `RangeError` when the walk needs more than 400,000,000 steps (counts above about 1e14 in each cell), or when the sum of the entries is not finite. `theilSen` was not a defect: the issue compared `theilSen(x, y)` with `theilslopes(x, y)`, and SciPy takes the response first, so `theilSen(x, y)` equals `theilslopes(y, x)` for infinite input; two tests pin both orders. Tests: `functions/tests/dogfood-1146-nonfinite-silent.test.ts`.
- **Unvalidated `bootstrap` count in `chiSquareTest`, `kolmogorovSmirnovTest`, `mannWhitneyTest` and `shapiroWilkTest`, and float entries in `fisherExact` (#1154):** each test read `bootstrap` as a count with no check, so 2.5 ran 2 resamples, NaN ran none, the string `'3'` ran 3 and `1e12` ended in an engine error. The four tests now throw a `RangeError` when `bootstrap` is not a non-negative integer or is above 10,000,000 (a `TypeError` for a non-number), before any early return. `chiSquareTest` also throws when `bootstrap` times the total count is above 200,000,000 draws (about 18 s), so `chiSquareTest([1e9, 1e9], [1e9, 1e9], { bootstrap: 2 })` no longer runs without end. `kolmogorovSmirnovTest`, `shapiroWilkTest` and `mannWhitneyTest` throw a `RangeError` when `bootstrap` times the sample size is above 20,000,000, 100,000,000 and 300,000,000 (pooled size) respectively: each limit is 5 to 23 s of work on the build machine, depending on its load. `chiSquareTest` with a NaN statistic gives NaN for `pValueEmpirical`, `bootstrapMean` and `bootstrapStd`, and B NaN statistics, as `mannWhitneyTest` does for a NaN sample (it gave 0). `chiSquareTest`, `kolmogorovSmirnovTest` and `shapiroWilkTest` started one promise for each resample, which gave no concurrency and held about 350 bytes each (1,000,000 resamples of `kolmogorovSmirnovTest` took 346 MB, and 5,000,000 did not end in 250 s); the resamples now run in a plain loop with the same seeded results. `fisherExact` took a float entry (`[[3.7, 1.2], [2.9, 5.5]]`) and gave a number with no meaning; it now throws a `RangeError`. Tests: `functions/tests/dogfood-1154-bootstrap-fisher.test.ts`.
- **`lup` and `linsolve` of a matrix near 1e-100 (#1169):** `lup` compared each entry with the absolute tolerance of `larger` and `equalScalar`, so every entry of `[[3e-100, 1e-100], [4e-100, 2e-100]]` read as zero: no row swap and no multiplier (`L = [[1, 0], [4e-100, 1]]`), and for a sparse input `L` was the identity and `U` had no entries (the sparse accumulator `Spa` also dropped every small entry). `linsolve` tested its pivot against the absolute value 1e-15 and threw `linsolve: singular matrix`. The number path of `lup` (`functions/src/algebra/decomposition/lup.ts`), its sparse path and `Spa` now compare numbers exactly (`>` and `=== 0`); an entry of another type (BigNumber, Fraction, Complex) keeps the tolerance rule. The pivot test of `linsolve` (`solvePivoted` in `functions/src/typed/numeric.ts`) is now relative to the largest term that the elimination subtracted from the pivot entry (`|L[i][k] * U[k][i]|` for `k < i`), with the floor `8 * n * eps`. A pivot that no term cancelled is valid at any size, so the test does not change when a row or a column is multiplied by a constant: `linsolve([[1e12, 1e-5], [1e12, 2e-5]], [1, 2])` gives `[0, 1e5]`. A rank-deficient matrix such as `[[-0.8, -0.9, 0.4], [0.2, 0.3, 0.1], [-0.44, -0.5700000000000001, 0.01999999999999999]]` still throws. `lup` gives `L = [[1, 0], [0.75, 1]]` and `p = [1, 0]`, `linsolve(A, [1e-100, 2e-100])` gives `[0, 1]`, `[[1e10, 0], [0, 1e-7]]` still solves, and `[[1, 2], [2, 4 + 1e-15]]` still throws. The test `upt-n5-least-squares` that pinned `diag(1e-16, 1)` as singular now pins its solution `[1e16, 1]`, the solution `[0, 1]` of `[[1e-16, 1], [0, 1]]` and the singular `[[1, 1], [1, 1 + 2^-52]]`. `lup` and `qr` build their number fast-path operations with one shared `createNumberFieldOps` (`functions/src/utils/typed-impl.ts`), because the removal of `larger` and `equalScalar` from the `lup` set made the two copies identical. Test: `functions/tests/dogfood-1169-lup-linsolve-relative-pivot.test.ts`. `lsolve`, `usolve` and the pivot search of `slu` (`functions/src/algebra/sparse/csLu.ts`) had the same defect and now also compare numbers exactly (shared `isZeroEntry` in `functions/src/utils/isExactZero.ts`): `lusolve(matrix([[2, 1], [1, 3]]), [[1e-16], [2e-16]])` returned zeros and now returns `[[2e-17], [6e-17]]`, and `slu(sparse([[1e-110, 1e-100], [1e-100, 1e-100]]), 1, 1)` took the first row as the pivot (multiplier 1e10) and now takes the largest entry (multiplier 1e-10). Tests: `functions/tests/dogfood-1287-lusolve-tiny-right-side.test.ts`, `functions/tests/dogfood-1169-slu-pivot-scale-invariant.test.ts`. The diagonal test of `lsolve`, `lsolveAll` and `usolveAll` (`functions/src/algebra/solver/`) had the same defect: `lsolve([[2e-100, 0], [1e-100, 3e-100]], [[1], [2]])` threw "singular", and `lsolveAll` and `usolveAll` returned `[]`. A number diagonal entry is now zero only when it is exactly 0, as in `usolve`, and the answer is `[[5e99], [5e99]]`. The P7-11 test that pinned a throw for `diag(1e-16, 1e-16)` (determinant 1e-32) now pins its solution `[[1], [1e16]]`. Test: `functions/tests/dogfood-1169-lsolve-tiny-diagonal.test.ts`.
- **`rank` and `nullspace` with a cutoff relative to the matrix (#1157):** both used the absolute pivot cutoff 1e-10 (`functions/src/typed/numeric.ts`), so `rank([[1e-6, 0], [0, 1e-11]])` and `rank([[0.5, 0], [0, 5e-11]])` gave 1, and the rounding residue of a large low-rank matrix (a 3 x 3 product of rank 2, scaled by 2^34) gave rank 3. `rank` and `nullspace` of the same matrix could disagree: the product at 2^20 had rank 2 and no null vector. `rank` of a matrix of finite numbers is now the number of singular values above `max(S) * max(m, n) * eps` (NumPy `matrix_rank`), and `nullspace` takes at most that many pivots, each above the same cutoff, so it has `n - rank(A)` vectors. An explicit `tol` of `rank` and a matrix with a NaN or infinite entry keep the old elimination. A Householder QR with column pivoting decides the rank when two bounds on the singular values keep a factor 2 from the cutoff; the SVD runs only for a matrix with a singular value near the cutoff, so `rank` of a random 100 x 100 matrix takes 9 ms (the SVD alone: 139 ms on the same loaded machine). The wall-clock gate `rank-vs-svd` (`tools/test/wall-clock-gates.json`) holds the ratio below 0.25. Tests: `functions/tests/dogfood-1157-rank-nullspace-svd-cutoff.test.ts`, `functions/tests/dogfood-1157-rank-qr-certificate.test.ts`.
- **`inv` of a matrix with entries from 1e-300 to 1e300 (#1162):** `inv([[1e300, 1e-300], [0, 1e300]])` returned a zero matrix. The unscaled determinant overflows, the scaled run (`withPow2Scale`) flushes 1e-300 to zero, and the finite unscaled result was kept without a check. `inv` (`functions/src/matrix/inv.ts`) now passes `accept` to `withPow2Scale` and keeps the unscaled result only when the scaled run throws or is not finite. It gives `[[1e-300, 0], [0, 1e-300]]`, as NumPy does; `inv([[1e300, 0], [0, 1e-300]])` and a singular matrix give the same result as before. Test: `functions/tests/dogfood-1162-inv-wide-range.test.ts`.
- **`slu` and `lusolve` with the pivot threshold 0 (#1277):** `csLu` (`functions/src/algebra/sparse/csLu.ts`) prefers the diagonal entry when `|x[col]| >= max * threshold`. For the threshold 0 this reads `0 >= 0`, so a zero diagonal entry became the pivot although the column had a nonzero entry: `slu(sparse([[0, 1], [1, 0]]), 0, 0)` returned an `L` with `Infinity` and a `U` with `-Infinity`, `lusolve` of it threw the singular-matrix error, and `slu` of `[[1, 2, 3], [0, 0, 0], [4, 5, 7]]` returned factors with a zero pivot instead of throwing. A zero diagonal entry is now never preferred. `lusolve(sparse([[0, 1], [1, 0]]), [[1], [2]], 0, 0)` gives `[[2], [1]]`, and the singular matrix throws the singular-matrix error of #1235. Test: `functions/tests/dogfood-1277-slu-zero-threshold.test.ts`.
- **`owensT` of a large `a`, and a panel budget for `quad` and `nintegrate` (#1100):** `owensT(1, 1e4)` and `owensT(1e-3, 1e12)` returned 0 (SciPy: 0.07932762696572854 and 0.24980052889304447), because the quadrature over `[0, a]` missed the peak of the integrand near 0, so `skewNormalCDF` of a large shape was wrong too. For `a > 1`, `owensT` (`functions/src/stats/distributions-extra.ts`) now uses the identity of Owen (1956), `T(h, a) = (Phi(h) Phi(-ah) + Phi(ah) Phi(-h)) / 2 - T(ah, 1/a)`, and the symmetry of `T` for a negative `a` or `h`. `nintegrate(x => Math.sin(1 / x), 0, 1)` took 19 to 37 s, because every panel near 0 was bisected to the depth limit. `quad` (`functions/src/numeric/adaptive-quad.ts`) has a new option `maxPanels` (default 100000, also for `nintegrate`): after that many panels, no panel is bisected, so the integrand is called at most 15 times `maxPanels + maxDepth` times. This integral now throws `RangeError` after 0.25 s, and `quad` returns `converged: false`. Every other integral of the test suite needs fewer than 2000 panels. A `maxPanels` that is not a positive integer or `Infinity` throws a RangeError. Test: `functions/tests/dogfood-1100-owens-t-nintegrate-budget.test.ts`.
- **`owensT` of a large `h` (#1294):** `owensT(30, 1)` returned 2.4488e-198; the closed form `T(h, 1) = Phi(h) Phi(-h) / 2` gives 2.4534e-198 (relative error 1.9e-3). The integrand carries the factor `exp(-h^2 / 2)`, so at `h = 30` its values were near 1e-196, and each panel of `quad` met the absolute floor 1e-14 with no bisection. `owensT` (`functions/src/stats/distributions-extra.ts`) now takes `exp(-h^2 / 2)` out of the integral. For `h` from 5 to 37 the relative error against the closed form is below 1e-10. Test: `functions/tests/dogfood-1294-owens-t-large-h.test.ts`.
- **`tTestPower` with `solveFor: 'nobs'` is about 3 times faster:** the bisection did 200 steps, and its interval was two adjacent doubles after 70 steps. Each step evaluates the noncentral t CDF, so one call took 8 to 13 s on a loaded machine, and the test `gap-stats-breadth-oracle` timed out at 5 s on main too. The bisection (`functions/src/stats/power-analysis.ts`) now stops when the midpoint equals an end. The result is the same double.
- **`lusolve` pivot test relative to the terms that cancelled in the pivot (#1287):** `isBadLuFactorPivot` (`functions/src/algebra/solver/pivot-tolerance.ts`) compared each pivot with one scale of the whole factor, so `lusolve([[1e10, 0], [0, 1e-7]], [1, 1])` threw `Linear system cannot be solved since matrix is singular` (the exact solution is `[1e-10, 1e7]`, and mathjs 15.2.0 returns it). The pivot is now compared with the largest term that the elimination subtracted from the pivot entry (`|L[i][k] * U[k][i]|` for `k < i`), with the floor `8 * n * eps`, taken from `L` and `U` (`functions/src/algebra/solver/validate-u-pivots.ts`). `linsolve` uses the same rule and the same floor (`pivotTolerance`). On 3,720 systems of order 2 to 10, judged against an exact rational solution, `lusolve` of an Array returned an answer with no correct digit 8 times (19 before) and refused a system that plain elimination solves to 1e-6 once (239 before, 200 of them systems with graded rows and columns). It works for an Array, a DenseMatrix, a SparseMatrix (with `lup` and with `slu`) and a factorization from `lup`. `[[1, 2], [2, 4]]` and `[[1, 2], [2, 4 + 1e-15]]` still throw. Tests: `functions/tests/dogfood-1287-lusolve-row-relative-pivot.test.ts`, `functions/tests/dogfood-1287-pivot-test-rank-deficient.test.ts`.
- **`quantileSeq` with a BigNumber probability or BigNumber, Fraction or Unit data, with a dimension and a method, and with a NaN probability (#1130):** `quantileSeq` used the NumPy `method` only when the probability and every value were numbers. Any other input went to a second code path that knew five methods and read each other method as `linear`: `quantileSeq([1, 2, 3, 4], bignumber(0.1), 'inverted_cdf')` gave 1.3 and `quantileSeq([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], bignumber(0.25), 'closest_observation')` gave 3.25 (NumPy gives 1 and 2), and BigNumber data gave 1.3 for `inverted_cdf` at 0.1. One plan, `quantilePlan` in `functions/src/statistics/quantile-numpy-methods.ts`, now gives the two order statistics and the weight for every type, and the mode switch of `quantileSeq.ts` is gone. A BigNumber probability uses exact BigNumber arithmetic: for the values 1 to 100 at the probability `bignumber('0.07')` and `inverted_cdf`, the index is exactly 6 and the result is 7, while the number 0.07 gives 8 (NumPy gives 8, because 100 * 0.07 is 7.000000000000001). Every dimension form accepts a method, an options object, and `sorted` with a method: `quantileSeq([[5, 2], [9, 1]], 0, 'hazen', 1)` threw `Too many arguments` and now gives `[2, 1]`. The expression language had the same gap: `quantileSeq(A, 0.1, 'lower')` threw an error that the method name cannot be converted to a number. Its transform now passes the method and the options object and keeps the one-based `dim`. A NaN probability gives NaN (a BigNumber NaN for a BigNumber) and no longer gives `undefined`; NumPy raises `ValueError` and mathjs gives `undefined`. A probability outside 0 to 1 in a list now throws for every type of value.
- **`quantileSeq` with an infinite end or an overflowing difference (#1131):** The NumPy blend `_lerp` gave NaN when both ends of a blend were the same infinity, when the right end was infinite at weight 0, and when `right - left` overflowed: `quantileSeq([1, Infinity], 0)` and `quantileSeq([-Infinity, 1, 2], 0, 'hazen')` gave NaN, `quantileSeq([-1.7e308, 1.7e308], 0)` gave NaN, and the same values at 0.5 gave `-Infinity` (the median is 0). One rule now applies to every method. When `right - left` is finite, the blend is NumPy `_lerp`. Otherwise the result is the left end at weight 0 or when both ends are equal, the right end at weight 1, and `left * (1 - gamma) + right * gamma` between. So `quantileSeq(x, 0)` is the minimum, `quantileSeq(x, 1)` is the maximum, and the result never decreases when the probability increases (one case stays NaN: the blend of the neighbours `-Infinity` and `Infinity` at a weight between 0 and 1, as the median of those two values). Five test pins moved from NaN to the end value: `[1, Infinity]` at 0 gives 1, `[Infinity, Infinity, 2, 3]` at 0.75 gives `Infinity`, `[-Infinity, -Infinity]` at 0.5 gives `-Infinity`, and `[-Infinity, 1, 2]` at 0 with `hazen` and `[-Infinity, 1]` at 0.25 with `weibull` give `-Infinity`. NumPy gives NaN for these inputs.
- **`quantileSeq` and `median` of BigNumber data depended on the input order (#1292):** The selection and the scan for the left order statistic compared values with `compare`, which reads values within the config `relTol` as equal. `quantileSeq([bignumber('1.0000000000002'), bignumber(2), bignumber('1.0000000000001'), bignumber(1)], bignumber('0.5'))` gave 1.0000000000001, and the sorted input gave 1.00000000000015; `median` of the same values also changed with the order. Both functions now select with one exact order (`exactOrder` in `functions/src/statistics/numeric-data.ts`): numbers and BigNumbers compare exactly, and Fraction and Unit data keep `compare`. A test checks every permutation of the four values against the sorted result.
- **`partitionSelect` took quadratic time on equal values (#1293):** Each pass sent every value that equals the pivot to the right part, so a range of equal values became smaller by one value per pass. `partitionSelect(new Array(20000).fill(5), 10000)` took 41.8 s, and `quantileSeq` of 2000, 4000 and 8000 equal BigNumbers took 8.2 s, 28.9 s and 142.8 s. Each pass now splits the range into values less than, equal to and greater than the pivot, and stops when k is in the equal part. Tests count the passes (one for 2000 equal values, was 1001) and the comparator calls (at most 20 n on equal values and on two distinct values).
- **`quantileSeq` of 1e6 numbers was 40 to 67 times slower than `median` (#1005):** `quantileSeq` sorted a copy of the values with a JavaScript comparator, to read one or two order statistics. It now reads the values into one `Float64Array` in one pass (a flat array is not flattened first) and finds the two order statistics by selection, as `median` does. On 1e6 numbers, `quantileSeq(a, 0.9)` took 1685 ms (minimum 1538 ms) and takes 37 ms (minimum 24 ms) on the same machine, where `median` takes 25 ms. A list of probabilities or an N reads the values and scans for NaN once. A selection costs about 18 ms per probability and one native sort about 460 ms at 1e6, so from 24 probabilities the values are sorted once (the break-even is near 15 probabilities for 1e3 and 1e4 values and near 26 for 1e5 and 1e6 values). The gate `quantile-vs-median` (`tools/test/wall-clock-gates.json`) fails when `quantileSeq` is more than 2 times `median`, and a test counts sort calls (none). For a range of more than 64 values, the pivot is the median of three pseudo-random positions and, after a budget of passes (twice the depth of a balanced split plus 8), the rest of the range is sorted, so the cost of a selection from numbers is O(n log n) on any input. A fixed pivot (first, middle, last) made a sorted array that was rotated by a third quadratic: `quantileSeq(a, 0.9)` took 19 s for 1e6 values, against 47 ms now (a test bounds the element operations of the selection on rotated, organ-pipe and sorted input; the gate `quantile-rotated-vs-random` bounds the time). `median`, `quickSelect`, `medianSelect`, `minSelect` and `maxSelect` use the same selection (`quickSelectInPlace` in `functions/src/utils/median-numbers.ts`); the four typed functions had a copy of the fixed pivot, and `quickSelect` of 1e5 values that were sorted and rotated by a half took 4.3 s at k = 9e4, against 65 ms now.
- **Matrix 2-norm, `qr`, `std`, `corr` and BigNumber `eigs` of very large or very small values (#1257):** each squared the values without scaling, so a square left the exponent range when the result did not: with `BigNumber.config({ precision: 20, minExponent: -300, maxExponent: 300 })`, `norm([[3e200, 0], [0, 4e200]], 2)` gave Infinity, `std([1e200, 3e200])` Infinity, `std([1e-200, 3e-200])` 0, `corr` NaN, the first `qr` R entry NaN (or the input for small values) and `eigs` NaN; the number paths of `std`, `corr` and the factory 2-norm had the same defect at the double range (`corr` of numbers of order 1e100 gave 0, because the product of its two sums of squares was infinite). Each now scales by an exact power of 2 (numbers) or 10 (BigNumber) when the plain result is out of range (`functions/src/utils/real-scale.ts`), so these inputs give 4e200, 1.4142135623730950488e200, 0.98198..., 5e200 and the eigenvalues; in-range results are unchanged, and `std` of out-of-range values is the `std` of the same digits at order 1 times the scale, so `std` of equal numbers stays 0 at every scale. mathjs 15.2.0 gives Infinity, 0 or NaN for these inputs.
- **`slu(A, 2, threshold)` of a square sparse matrix with a dense row (#1239):** order 2 threw `TypeError: Cannot set properties of undefined` when `csAmd` dropped a row of A. `csAmd` drops each row with more than `min(n - 2, max(16, 10 * sqrt(n)))` entries: most 1 x 1 to 4 x 4 matrices have such a row, and so does a larger matrix with a full row (measured at sizes 5 to 200). `csAmd` (`functions/src/algebra/sparse/csAmd.ts`) dropped the dense columns of A' in place but left the index and value arrays at full length, so the next `transpose` built wrong column pointers. `csAmd` now truncates both arrays, and sparse `transpose` (`functions/src/matrix/transpose.ts`) counts entries up to the last column pointer, not the array length. Orders 0, 1 and 3, and order 2 of a matrix with no dense row, are unchanged. A singular matrix with a dense row now throws the singular-matrix `Error` of #1235 at order 2. Sparse x sparse `multiply` is #1271.
- **`sparse()` of an input that is not two dimensional (#1263):** the SparseMatrix constructor (`functions/src/factories/matrix-bridge.ts`) read any nested Array as rows and columns, so `sparse([[[1], [2]], [[3], [4]]])` (also `matrix(a3, 'sparse')` and `sparse({ data: a3 })`) built an invalid matrix and a later `lusolve` threw from `equalScalar`; `sparse(5)` (also a boolean, a bigint and `sparse({ data: 5 })`) returned an empty or invalid matrix. Each now throws `RangeError: Matrix must be two dimensional (size: [...])`, as `lup`, `qr` and `det` do. A string (`sparse('number')`) still builds the empty matrix. `sparse()` of a DenseMatrix or a SparseMatrix now builds the sparse copy and keeps the datatype (both built a matrix whose `size()` threw). A plain object with a `_data` field throws `TypeError: Unsupported type of data (Object)`, as in mathjs. Valid 2-D and 1-D inputs give identical results. A ragged Array is #1273.
- **`matrix()` of a scalar, a boolean, a string other than a format, or a malformed object (#1252, #1272):** `matrix(5)` (also of a BigNumber or a Complex) built a DenseMatrix with no size, so `qr`, `lup`, `det`, `inv`, `lusolve`, `eigs` and the other decompositions threw `Cannot read properties of undefined`; `matrix(0)`, `matrix(null)`, `matrix(false)` and `matrix('')` returned an empty matrix; `matrix({ size: [2] })` and `matrix({ data: 5, size: [1] })` built a matrix with invalid data. Each now throws a `TypeError`, as in mathjs 15.2.0 (`Unexpected type of argument in function matrix`, or `Unknown matrix type "false".` for a string or a boolean). `matrix()`, an Array, a Matrix, `'dense'`, `'sparse'`, `'default'` and the `{ data, size }` and CSC storage objects are unchanged. **BREAKING:** `matrix(0)`, `matrix(NaN)`, `matrix(null)`, `matrix(false)`, `matrix('')` and `matrix('foo')` returned an empty matrix (also with `'sparse'` as the second argument) and now throw; use `matrix()` or `matrix('sparse')` for an empty matrix. The functions that pass a format to `matrix` used the dense format for an unknown format string and now throw `Unknown matrix type`: `zeros(2, 2, 'foo')`, `ones(2, 'foo')`, `identity('foo')`, `rotationMatrix('foo')`, `matrixFromFunction([2, 2], 'foo', f)`. mathjs throws for each of these calls.
- **BigNumber `hypot`, `norm` and `distance` overflow or underflow (#1255):** functions `hypot`, the vector 2-norm, `'fro'` and `distance` squared each BigNumber, so since the #1204 exponent bounds a value of order above about 4.5e15 gave `Infinity` and a tiny one gave 0 (`hypot(3e5000000000000000, 4e5000000000000000)`). New core `BigNumber.hypotN(values)` shifts each value by a power of ten without rounding it, sums the squares with 10 guard digits and rounds the root once; core `hypot` and the functions paths call it. The last digit of an ordinary result can change: it is now the correctly rounded root (0 of 3000 seeded random vectors differ from an exact reference; before the fix 240 differed in typed `hypot` and `norm`, and 861 in the factory `hypot`). `norm(v, p)` for p other than 2 and the 2-D and 3-D point-to-line `distance`, for numbers and BigNumbers, now scale when the plain result overflows or underflows (`norm([1e200, 1e200], 3)` was `Infinity`). The p-norm scale is the largest entry for a positive p and the smallest for a negative p, and a number sum below 2^-969 is also scaled (`norm([1e-107, 1e-107], 3)` was `1.2590858e-107`, now `1.2599210e-107`). A number beside a BigNumber is converted before the squares, so `norm([bignumber('0.1'), 0.2])` changes from the 17th digit. The factory `hypot` of a BigNumber and a number that is not finite threw, and now returns `NaN` or `Infinity`. The subnormal point-to-line `distance` result also changed: `distance([3e-160, 4e-160], [0, 1e-160, 0])` is now `4e-160` and was `3.99998e-160`. Matrix 2-norm, `qr` and `std` are #1257; `hypot(Infinity, NaN)` is #1259.
- **Core `BigNumber.toBigInt()` of a large exponent (#1245):** `toBigInt` built the digits followed by `exponent` zeros as a string and passed it to `BigInt`, so each call built and parsed a string as long as the value (`1e100000000`: a 100 MB string and 85 s; `1e323000000`: a `SyntaxError` after seconds of work, although the value is below the bigint limit). It now multiplies the coefficient by a power of ten (truncating division for a negative exponent), with the cached power for an exponent below 2048. Measured on Node 26: most values with a small exponent are 4 to 40 times faster (`1e20`: 4.1 to 0.45 microseconds per call; a value below 1 or a 60-digit coefficient with 30 decimals takes the same time), `1e5000000` takes 1.5 s (before 2.6 s) and `1e100000000` takes 59 s (before 85 s). A value with 323231232 digits or more is certainly above the V8 limit of 2^30 bits and throws a `RangeError` before any work (the old code threw `RangeError: Invalid string length` from about 5.4e8 digits). No value that the old conversion returned now throws, and no result changes.
- **compat `math.import` of a math instance (#1222):** importing a compat instance (`math.import(create(all))`, with or without `override` or `silent`) threw one of three unrelated errors, depending on the target and on the options (`Signature "Array" is defined twice`, `Factory, Object, or Array expected`, `Cannot import "Chain": already exists`). It now throws `TypeError: import of a math instance is not supported; import its functions (an object of functions or factories) instead` before anything is imported, also for an instance inside an array or a plain object and for an instance from a second copy of the package (a `Symbol.for` brand). mathjs 15.2.0 also rejects every such import. The check reads property descriptors, so no user getter runs.
- **`lusolve` of an Array A that is not two dimensional (#1247):** the number fast-path test of `lusolve` (`functions/src/algebra/solver/lusolve.ts`) recursed into nested arrays, so a 3-D or 4-D Array of numbers was solved as 2-D (`lusolve([[[2], [0]], [[0], [1]]], [1, 2])` gave `[[0.5], [2]]`). It now throws `RangeError: Matrix must be two dimensional (size: ...)`, as `lup` and `qr` do, also for `[[[]]]` and `[[[]], [[]]]` (they gave "singular" and "must be square"); an A of mixed depth such as `[[2, 0], [0, [1]]]` throws the jagged-array `TypeError`. The number fast path is unchanged. `sparse()` of a 3-D Array is #1263.
- **`complex` of a Complex, string, object or BigNumber, and `eigs` of Complex entries (#1220):** the factory scope `complex` (`functions/src/factories/scope.ts`), which is also the public `complex`, was `(re, im) => new Complex(re, im)`. `complex(z)`, `complex('2+i')`, `complex({ re, im })` and `complex(bignumber(3))` put the whole argument into `re`, and `eigs` read each Complex entry as its modulus (`eigs([[complex(2, 1)]])` gave 2.236). `complex` now follows mathjs: no argument or `null` gives 0, a Complex is cloned, and a number, BigNumber, Fraction, bigint, boolean, string, `{ re, im }`, `{ r, phi }`, `{ abs, arg }`, Array or Matrix converts. The two-argument form accepts a number, BigNumber, Fraction, bigint, boolean or numeric string for each part. A part of another type, a single argument of another type (`complex(undefined)`, a function, a Unit) and a third argument throw a `TypeError`. `complex(1, undefined)` returned 1 and now throws, as in mathjs. Two differences from mathjs stay: the parts of an object convert to numbers (mathjs stores them unchanged), and `complex(fraction, fraction)` converts (mathjs throws). The call shape `(value, index, collection)` converts the value, so `[1, 2].map(complex)` gives 1 and 2 (it gave 1 and 2+i; mathjs throws). A string still goes to `Complex.parse` of the core package, which does not reject invalid text. The compat `complex` delegates to the functions `complex` and still returns `COMPLEX_ZERO` for no argument and the same instance for one Complex; `complex(z, 5)` returned `z` and now throws a `TypeError`, and a third argument throws.
- **`slu` of a singular sparse matrix (#1235):** `csLu` returns null when a column has no usable pivot, and `slu` (`functions/src/algebra/decomposition/slu.ts`) read `f.L` on it, so `slu` and `lusolve(sparse, b, order, threshold)` threw `TypeError: Cannot read properties of null (reading 'L')`. `slu` now throws `Error: Linear system cannot be solved since matrix is singular`, the error of the dense `lusolve`, when no column pivot is nonzero. `csLu` keeps its null return. `lusolve` of a zero matrix already threw the singular error. Order 2 has the same fix where it reaches the factorization (a zero matrix, `[[1,0,0],[0,0,0],[0,0,1]]`); for other matrices it fails earlier, in `csAmd` (#1239).
- **Factory `pow`, `sqrtm`, `expm`, `sylvester` and `kron` of a 0 x 0 or empty matrix (#1233):** the factory `pow` (`factory_pow`) and `sqrtm` of `[]` or a 0 x 0 matrix threw (`pow` read the size as `[0]`; `sqrtm` reached Denman-Beavers), `expm([])` and `expm(sparse([]))` threw from `DenseMatrix.fromArray`, and `sylvester` threw from `schur`. Each now returns `[]` for an Array and a 0 x 0 matrix for a Matrix (sparse in, sparse out for `pow` and `sqrtm`); `pow(A, 0)` of a 0 x 0 matrix is the 0 x 0 identity; `sylvester` also solves the m x 0 and 0 x n cases and throws `RangeError: Dimension mismatch` for a wrong-size C (a C of `[]` is the 0 x n right-hand side). A 0 x n or n x 0 Matrix is not square: `factory_pow` and sparse `expm` throw the square error for it. `kron` of a Matrix with a zero dimension now has the size of the Kronecker product (`kron(zeros(0, 2), [[1, 2]])` is 0 x 4, was 1 x 0; mathjs 15.2.0 gives 1 x 0); an operand of three or more dimensions is unchanged (#1279). The root `pow` export and compat `pow` are the typed `pow` and still throw (#1278). Related: #1264, #1265.
- **BREAKING (compat): `create(all)` no longer exposes internal names of the functions package (#1216):** the 0.6.0 instance had 1406 own keys, including 64 `factory_*` names and 16 internal constants (`ARRAY_WORKER_THRESHOLD`, `GPU_MIN_ELEMENTS`, `GL4_A`, ...); they could be read, overwritten and resolved in `math.evaluate`. These 80 names, listed in the generated `compat/src/internal-names.generated.ts` (checked in CI), are now hidden from the instance, from `for...in` and `in`, from the `MathInstance` type and from the expression scope (`createInstanceEvaluator` takes the hidden list). `math.parser()` now evaluates with the evaluator of its instance: it used the module scope of the functions package, so it resolved the internal names, did not resolve a name from `math.import` and ignored the instance config. They stay importable from `@danielsimonjr/mathts-functions`. A name is hidden only when its value is the one the functions package exports, so a user factory passed to `create()` keeps every name (#1250). `EARTH_RADIUS_KM` stays on the instance.
- **`qr` of an input that is not two dimensional (#1217, #1251):** the entry guard of `_denseQR` (`functions/src/algebra/decomposition/qr.ts`) tested only for a zero size and read only the first two sizes. `qr([[[]]])` returned `Q = [[1]]`, `qr([[[]], [[]]])` a 2x2 identity `Q`, a non-empty 3-D input threw an internal `TypeError` from `multiplyScalar`, and `qr([1, 2])` threw `TypeError: row.some is not a function`. Each now throws `RangeError: Matrix must be two dimensional (size: ...)`, as `lup`, `det` and `inv` do. `qr([])`, `qr(matrix([]))`, `qr([[]])` and the m x 0 and 0 x n results of #1205 are unchanged. Related: #1252 (0-d input), #1247 (`lusolve` of a 3-D Array).
- **`eigs` of a symmetric matrix with small or graded entries, and of a non-finite matrix (#1243):** the Jacobi method of `functions/src/matrix/eigs/realSymmetric.ts` stopped when the largest off-diagonal entry was below an absolute `precision / N`, so a symmetric matrix scaled by 2^-60 or 1e-18 returned its diagonal (`eigs([[2e-14, 1e-14], [1e-14, 2e-14]])` gave 2e-14, 2e-14). The stop test is now relative to the matrix scale, and a second phase rotates every pair with `|a_ij| > precision * sqrt(|a_ii a_jj|)` above rounding noise, so the small eigenvalues of a graded matrix are accurate (`diag(1, [[1e-12, 1e-13], [1e-13, 1e-12]])` gives 0.9e-12 and 1.1e-12, was 1e-12 twice), for number and BigNumber. No tolerance is below the rounding error of one rotation, so a subnormal matrix and a `precision` of 0 terminate. The solver runs for a `Matrix` input and for BigNumber entries; a plain number Array uses the native solver and does not change. For a matrix with large entries the eigenvalues are unchanged and the eigenvectors stop at the same relative tolerance as at scale 1 (relative residual up to 3.1e-13 at scale 1e200, was 3.9e-15). Behaviour change: `eigs` of a `Matrix`, BigNumber or Complex input with a NaN or infinite entry now throws a `RangeError`, for a symmetric and for a general matrix; it returned meaningless values (1, 2 for a NaN entry and -Infinity, Infinity for an infinite entry, as mathjs 15.2.0 does). A plain number Array already threw (#989).
- **Core `BigNumber` with very large or very small exponents (#1204):** `toString` wrote every exponent out in zeros, so `BigNumber.parse('1e100000000').toString()` was a 100000001-character string and `1e9000000000000000` threw `RangeError: Invalid string length` in `toString` and `valueOf`. `valueOf` now converts without a string, and `toString` uses exponential notation when the order is at least `toExpPos` or at most `toExpNeg` (new `BigNumberConfig` fields, default 1e6 and -1e6, so every string shorter than 1 MB is unchanged). The declared `minExponent` and `maxExponent` were never read, and exponent sums above 2^53 were rounded (the cube of `3e4503599627370497` gave `2.7e+13510798882111492`). They are now enforced on every result (overflow gives Infinity, underflow gives 0), with new defaults of -9.007e15 and 9.007e15 so that every value main computed exactly is unchanged; `config()` rejects a bound above 2^53 - 2^31 with a `RangeError`. A parsed order between 9.007e15 and 2^53 - 1 was finite and is now Infinity or 0. The bounds apply to the result of a function, not to its inner steps: `exp`, `ln`, the trigonometric and hyperbolic functions, `pow`, `hypot` and the constants run their inner steps with the widest bounds, so `sin(1)` keeps all 64 digits with bounds of -5 and 5. `hypot` scales its operands by a power of ten before it squares them, so a result in range does not depend on the range of the squares, and `asinh` of a value whose square is above 2^53 - 2^31 is `ln(2x)` (it threw an out-of-memory `RangeError`). The typed bitwise functions (`bitAnd`, `bitOr`, `bitXor`, `bitNot`, the shifts) read a BigNumber integer with `toBigInt`, so an integer with an order of 1e6 or more is still accepted. `toBigInt` of a huge value is #1245.
- **`lusolve` with an Array `A` and Complex, BigNumber or Fraction entries (#1219):** `lusolveFromNested` in `functions/src/algebra/solver/lusolve.ts` solved every Array system on a packed Float64 path that converted each entry to a number. `lusolve([[complex(0, 1), 0], [0, 1]], [1, 1])` returned `[[1], [1]]` instead of `[[-i], [1]]`, a Complex `b` lost its imaginary part, and BigNumber and Fraction entries came back as numbers with rounding error. An Array system with any entry that is not a number now goes to the typed dense solver after the same shape checks as the number path (empty system, ragged or 1xn `b`, an Array entry in `b`, ragged or non-square `A`), with the same errors. The results match mathjs 15.2.0. A 1-D `A` with such an entry throws the `TypeError` of a 1-D number `A`. A `bigint` system now solves (a bigint in `A` threw "Cannot convert a BigInt value to a number", and a bigint only in `b` threw "Cannot mix BigInt and other types, use explicit conversions"). Number input, DenseMatrix and SparseMatrix `A` and factor objects are unchanged. A numeric string entry is still read as a number, as in mathjs. Other entries that are not numbers also take the typed solver, with the results of mathjs 15.2.0: a string that is not numeric throws `Cannot convert "x" to a number` (it threw the singular-matrix error); `null`, `undefined` or an object in `A` throws a `TypeError` from `abs` (it threw the singular-matrix error); `undefined` in `b` is read as 0 and an object in `b` throws a `TypeError` (each gave `NaN`). A 3-D Array `A` with an entry that is not a number throws `RangeError: Matrix must be two dimensional`; a 3-D Array `A` of numbers is unchanged.
- **`eigs` of a BigNumber or Complex cyclic matrix (#1202):** `eigs` of the 3x3 cyclic permutation matrix with BigNumber or Complex entries threw "The eigenvalues failed to converge" at scales 2^0, 2^-20 and 2^40, and returned 0, 0, 0 at 2^-40 and 2^-60; a number matrix (which uses a separate solver) was correct. Two causes in `functions/src/matrix/eigs/complexEigs.ts`: the QR shift of a cyclic matrix is 0, so the iteration never changed the matrix, and every tolerance was absolute, so entries below 1e-12 counted as zero. The QR loop now applies the EISPACK exceptional shift every 10th step without convergence (the iteration limit is unchanged). Deflation uses the LAPACK `dlahqr` test, relative to the neighbouring diagonal entries; the symmetry and realness tests in `eigs.ts` compare each entry pair with its own magnitude; and the eigenvector solves compare against the scale of the matrix. The cyclic matrix now gives s times the cube roots of 1 at every scale s, and 4x4 and 5x5 cyclic matrices give the 4th and 5th roots of 1. A small block beside a huge entry keeps its complex pair (`[[1e20,0,0],[0,1e-5,1],[0,-1,1e-5]]` gives `1e-5 ± i` and `1e20`). Routing change: with the default precision, or a precision given as a number, a BigNumber or Complex matrix whose pairs differed by 1e-14 to 1e-12 went to the general solver; it now goes to the symmetric solver when each pair differs by at most `precision` times its own size, as it already did for a precision given as a BigNumber. For `[[1,2],[2+1e-13,3]]` the eigenvalues move by 4.4e-14, and a Complex matrix whose imaginary parts are within `precision` of the entry sizes returns numbers, not Complex values. Related: #1238 (some general 4x4 and 6x6 BigNumber matrices still fail to converge), #1220 (a Complex diagonal entry is returned as its modulus), #1242 (a defective matrix with small entries returns false eigenvectors), #1243 (a symmetric BigNumber matrix with small entries returns its diagonal).
- **`lusolve` with an Array `A` and a right-hand side that is not one column (#1231):** `rhsToNumberVector` in `functions/src/algebra/solver/lusolve.ts` read only the first column of `b` and did not check its shape. `lusolve([[2, 1], [1, 3]], [[1, 2], [3, 4]])` returned `[[0], [1]]`, the solution for the first column only, for an Array, DenseMatrix or SparseMatrix `b`; a ragged `b` (`[[5], [10, 1]]`) returned `[[1], [3]]`; and `lusolve([[2]], [[4, 5]])` returned `[[2]]`. Each now throws `RangeError: Dimension mismatch`, as a DenseMatrix or SparseMatrix `A` already did and as `lsolve`, `usolve` and mathjs 15.2.0 do. A `b` with an Array entry throws the same error: `[5, [10]]`, `[[[5]], [[10]]]` and a 3-D DenseMatrix `b` returned `[[1], [3]]`, and `[[5], 10]` and `[[5], []]` returned `[[NaN], [NaN]]`. A 1-D DenseMatrix `b` of the wrong length and a 1xn row DenseMatrix `b` threw a plain `Error` (`luSolve: right-hand side length ...`); they now throw the same `RangeError`. A 1xn row Array `b` already threw it. A single-column `b` (1-D or n x 1) solves as before.
- **`slu` of a non-square sparse matrix (#1226):** `slu` runs the CSparse LU, which needs a square matrix, but it checked only for an empty input. A wide input (2x3, 1x3) threw `Cannot read properties of null (reading 'L')` at orders 0, 1 and 3, a tall input (3x2, 3x1) threw `Unexpected type of argument in function divideScalar`, and order 2 threw `Cannot set properties of undefined (setting '0')`. `slu` now throws `RangeError: Matrix must be square (size: [m, n]); use lup for a rectangular matrix` after it checks the order and the threshold; an empty input keeps the empty factorization of #1209. `lusolve(A, b, order, threshold)` with a non-square sparse `A` threw the same internal errors; it now checks the shape before it calls `slu` and throws the square-matrix error of `lusolve(A, b)` with a sparse `A`, with the `lstsq` hint. In that call the shape is now checked before the order and the threshold, so `lusolve` of a 1x3 matrix with order 7 or threshold 5 reports the shape. The order 2 error is not a result of the shape: `slu(A, 2, threshold)` throws the same `Cannot set properties of undefined` error for a small square matrix (1x1, 2x2, 3x3, a full 6x6), and that result is unchanged. A larger non-square input at order 2 (6x9, 9x6) threw the errors of the other orders. Related: #1235 (`slu` of a singular matrix).
- **`identity(0)`, and `inv` and `det` of empty matrices (#1230):** `identity(0)`, `identity(0, 0)` and `identity(0, 'sparse')` threw "Parameters in function identity must be positive integers"; they now return a 0x0 matrix of the requested storage (a negative or fractional size still throws, and the message now says "non-negative integers"). `identity(0, 3)` and `identity(3, 0)` threw the same error; they now return an empty matrix of that size. `inv([])` and `inv(matrix([]))` threw "Matrix must be square (size: [0])", and `inv` of a 0x0 DenseMatrix or of `sparse([])` threw the identity error; `inv([])` now returns `[]` and the others return a 0x0 matrix of the same storage, as `lup(matrix([]))` does. `det` of a 0x0 DenseMatrix or of `sparse([])` threw `TypeError: Cannot read properties of undefined (reading '-1')`; it now returns 1, as `det([])` did. `det([[]])` and `det(matrix([[]]))` returned 1 for a 1x0 matrix, and so did every Matrix with rows and no columns (`zeros(3, 0)`, dense or sparse); they now throw `RangeError: Matrix must be square (size: [1, 0])` with the size of the input. mathjs 15.2.0 throws for `identity(0)` and `inv([])`. `sqrtm` of a 0x0 matrix still throws: a DenseMatrix now gives "Cannot calculate max of an empty array" and `sparse([])` gives "Dimension mismatch (1 != 2)"; `pow`, `expm` and `sylvester` of a 0x0 matrix are unchanged (#1233).
- **`lusolve` of an empty system (#1227):** `lusolve([], [])`, `lusolve(matrix([]), [])`, `lusolve(sparse([]), [])` (also with an order and a threshold) and `lusolve` of the result of `lup(matrix([]))` or `slu(sparse([]), order, 1)` threw "Linear system cannot be solved since matrix is singular". `lusolve(lup([]), [])` threw `RangeError: Matrix must be two dimensional (size: [0])`; it now returns the same empty solution. The equilibration step in `functions/src/algebra/solver/lusolve.ts` read a matrix with no entries as a zero matrix. A 0x0 system has the empty solution: an Array `A` now returns `[]`, and a Matrix, SparseMatrix or factor object returns a DenseMatrix of size [0, 1]. A non-square empty `A` (`[[]]`, 1x0, 0x1) throws the square-matrix error of the non-empty path for that input kind. For a factor object, `L` is checked before `U`: `lusolve(lup(zeros(3, 0)), b)` throws `Matrix must be square (size: [3, 0])` as before, and `lusolve(lup(zeros(0, 3)), [])` throws `Matrix must be square (size: [0, 3])` in place of "singular". An Array with an empty row and a non-empty row (`[[], [1]]`) is not an empty system and keeps its earlier errors. A right-hand side with rows or columns (size [1, 0] or [0, 2]) throws `Dimension mismatch`. Related: #1230 (`inv` and `det` of empty matrices), #1231 (an Array `A` drops the second column of `b`).
- **`lup` of an empty or non-2-D dense matrix (#1211):** `lup(matrix([]))` returned `L` of size `[0, NaN]` and `U` of size `[NaN, undefined]`, and an input with rows but no columns (`[[]]`, `zeros(3, 0)`) returned an `L` whose `size()` kept the row count (`[1, 0]`, `[3, 0]`) while its data was `[]`, so the Array result had `L` `[]`. Both came from `_denseLUP` (`functions/src/algebra/decomposition/lup.ts`): it read the column count from a size that a 1-D matrix does not have, and it created the rows of `L` and `U` inside the column loop, which never runs for zero columns. `matrix([])` now gives a 0x0 factorization, and an m x 0 input gives `L` with m empty rows (`[[]]` for `[[]]`). A dense input that is not 2-D, other than `[]`, throws `RangeError: Matrix must be two dimensional (size: ...)`, the error that `det` and `inv` throw for a 3-D input (for a 1-D input they throw `Matrix must be square`): `lup(matrix([1, 2]))` returned `L` of size `[2, NaN]` and `U` of size `[NaN, undefined]`, `lup([1, 2])` returned `{ L: [], U: [], p: [0, 1] }`, and a 3-D input threw an internal `equalScalar` `TypeError`. Every non-empty 2-D input gives the same `L`, `U` and `p` as before.
- **`slu` of an empty sparse matrix (#1209):** `slu(sparse([]), 1, 1)` and every other input with no columns threw the internal error `Cannot transpose a 2D matrix with no columns` at order 1, 2 or 3, because the column ordering ran before any size check. A 0x3 input threw an internal error at every order. `slu` now returns an empty factorization for an input with a zero dimension, with the shapes that `lup` gives: for m rows, n columns and k = min(m, n), `L` is m x k, `U` is k x n, `p` is the identity on m rows and `q` is the identity on n columns (`null` at order 0). At order 0 an input with no columns returned 0x0 factors and an empty `p` whatever its row count; it now returns the same shapes as the other orders. Related: #1226 (non-square `slu`), #1227 (`lusolve` of an empty system reports "singular").
- **Breaking: the compat `create(all)` instance keeps only the mathjs names as own keys, so V8 keeps it in fast mode (#1200).** The instance had 1406 own properties. V8 keeps an object in fast mode only up to about 1020, so every `math.<name>` read was a dictionary lookup: 13-27 ns per read, and the `compat-add` wall-clock gate (#1198) ran at a median of 1.48-1.70 against main. The 317 names that mathjs 15.2.0 `create(all)` also has stay own keys of the instance. The other 1089 names sit on prototype levels of at most 900 names each, with permanent getters, and every level stays fast after creation, after reading every name, after `import`, after `config`, and when the instance is sealed or not extensible. A read now costs 2-10 ns on Node 22 and 26, and the `compat-add` median is 0.49-0.57. `math.<name>`, `name in math`, `for...in`, `chain` and `evaluate` see all 1406 names as before. What changes: `Object.keys`, `Object.entries`, `Object.values`, `Object.getOwnPropertyNames`, `Object.hasOwn`/`hasOwnProperty`, spread, `Object.assign` and `JSON.stringify` see only the 317 own names; `Object.getPrototypeOf(math)` is no longer `Object.prototype`; `delete math.<name>` of an inherited name does nothing. Use `for...in`, `in` or `math[name]` instead. `create(m)` with an instance as input and the factory `import` (`functions/src/core/function/import.ts`) now read inherited names too. Assignment to any name of a frozen instance throws a `TypeError`; before, a lazy name such as `det` changed on a frozen instance. A sealed or non-extensible instance still accepts assignment to every name. The own-name list is generated from mathjs (`compat/scripts/gen-parity-names.mjs`, checked in Compile & Lint), and `tools/test/compat-fast-instance.test.mjs` pins fast mode and the level sizes. The name list adds to the bundle: `compat/dist/index.js` (unminified) goes from 19438 to 26821 bytes (`tools/test/bundle-budget.json`). Related: #1222 (importing one instance into another fails before and after; the message is now `Cannot import "Chain": already exists`, and with `silent` and `override` the import copies only the own names of the other instance), #1224 (85 mathjs names that compat does not expose).
- **`qr` entry types (#1206):** `qr` of a BigNumber or Complex matrix returned plain numbers inside Q and R: Q started as a number identity, R got a plain `0` below the diagonal, and a skipped Householder step left them. Every entry now has the type of the input: BigNumber for a BigNumber matrix, Complex for a matrix with any Complex entry. A BigNumber in a matrix with a Complex entry is converted to Complex, as `det` does, so it keeps about 16 significant digits. A number matrix is unchanged bit for bit. For a number matrix with a Complex entry the number cells now go through Complex arithmetic, so the parts of Q and R can differ from the earlier result by a few units in the last place (at most 7.8e-16 absolute on the 8×8 test matrix). mathjs 15.2.0 returns the mixed types.
- **`qr` of an empty matrix (#1205):** `qr` of `[]`, `[[]]`, an m×0 or a 0×n matrix returns Q and R instead of throwing an internal error. Q is the m×m identity (0×0 when m is 0) and R is a copy of the input, as NumPy `qr(mode="complete")` gives.
- **`hessenbergForm` at any scale (#1199):** the Householder step used the absolute tests `normX < 1e-15` and `normV < 1e-30`, so a matrix scaled by 2^-60 came back unreduced (reconstruction error 0.61 for the random 6×6 matrix of the test file), a matrix at 2^1000 gave NaN, and a tail of size 1e-20 or less under entries of size 1 was lost. Each Householder vector is now built from its column divided by the largest absolute entry of that column, and a step is skipped only when that part of the column is exactly zero. The reconstruction error of that matrix is about 5e-16 from 2^-1014 to 2^1020.
- **`BigNumber.sqrt` and `cbrt` round once (#1208):** Newton ran at precision + 10 and the result was rounded again to the target precision, so a root just below a power of ten rounded up to it: `sqrt(0.99999999999999999999)` at precision 20 gave `1`. Both functions now take the exact integer root of the scaled coefficient, add a sticky digit when the root is inexact, and round once in the configured mode. Over 2808 comparisons in all nine rounding modes the results equal decimal.js. `sqrt(2)` at precision 10000 takes 27 ms instead of 10.5 s.
- **`qr` of a small or large Complex, BigNumber or Fraction matrix (#1188):** the Householder step was skipped when `isZero(alpha)` held, an absolute 1e-15 test, so a nearly dependent column of a small non-number matrix was lost (reconstruction error 5e-11 for `[[1,1,1],[1,1+3e-10,1],[1,1,1+3e-10]]·2^-19`), and a Complex matrix at 1e-150 or below gave a wrong R, at 1e300 NaN. Complex and Fraction matrices are now scaled by an exact power of 2, as number matrices are since #1168, and other storage skips a step only on an exact zero. Reconstruction error is now at rounding level (1e-16 to 2e-15) for every type; number matrices are unchanged. BigNumber below about 1e-150 is tracked in #1201.
- **`BigNumber.sqrt` and `cbrt` outside the double range (#1201):** both seeded Newton with `Math.sqrt(this.valueOf())` / `Math.cbrt(this.valueOf())`, which is 0 or Infinity when the value is outside the double range, so `bignumber('1e-330').sqrt()` and `bignumber('1e310').sqrt()` returned Infinity, and an exponent near 1e9 did not finish. The seed now takes the double root of the mantissa only and scales it by an exact power of 10, so `sqrt(1e-400)` is `1e-200` and `cbrt(8e600)` is `2e200` at every precision. Values inside the double range are unchanged. `toString` of a huge exponent is tracked in #1204.
- **`eigs` small and tiny complex pairs (#1186):** a complex pair was rounded to a real value when its imaginary part was below an absolute 1e-10, so `eigs([[0,-1e-150],[1e-150,0]])` returned `0, 0` instead of `±1e-150i`, and a genuine pair such as `[[1,-1e-12],[1e-12,1]]` came back real. The pair is now rounded only when `|im| <= 8·n·eps·max|A|`, the rounding level. A repeated real eigenvalue whose copies come out with an imaginary part of rounding size is real, and the two copies now get independent eigenvectors (before, a rounded pair got the same vector twice). Matrix input takes another path and is tracked in #1179.
- **`eig` `isSymmetric` result field (#1191):** the field was `true` for a matrix whose asymmetry was at most 1e-10 relative to its largest entry, so `[[1,1e-12],[0,1]]` and `[[1e150,1e140],[0,2e150]]` were reported symmetric. The field is now `true` only when every `|a_ij - a_ji|` is at most `8·n·eps·‖A‖_F`, that is symmetric up to the rounding of the input, at every scale. The `repeatedEigenvalues` report uses the same test. Eigenvalues and eigenvectors do not change; a matrix computed as `Q·D·Qᵀ` is still reported symmetric.
- **`eig` of a zero matrix (#1192):** the deflation test in the QR iteration was `|h| < eps·s`. For a zero matrix `s` is 0, so the test read `0 < 0`, nothing deflated, and `eig` and `eigvals` threw "QR iteration did not converge" for an n×n zero matrix with n ≥ 3. A 2×2 zero matrix gave `NaN` eigenvectors. The test is now `|h| <= eps·s`, so an exactly zero sub-diagonal always deflates. A sub-diagonal exactly equal to `eps·s` now also deflates. For such an input the eigenvalues can differ in the last bits and in order, and the eigenvectors of a repeated eigenvalue can be a different valid set. For `[[1,0,0],[2^-51,1,0],[0,3,2]]` the eigenvalues change from `[0.9999999999999998, 2, 1]` to `[1, 1, 2]`; the residual stays at rounding level.
- **`qr` of a small matrix (#1168):** for an all-number matrix with a largest entry in [2^-20, 1), the Householder step read a nearly dependent column as zero and skipped its reflection, so `Q·R` missed `A` by up to 5e-11 relative. The matrix is now scaled by an exact power of 2 into [1, 2) before the factorization, and `R` is scaled back. The repro error falls to 3e-16. Other all-number inputs give the same factors. Complex, BigNumber and Fraction inputs are not scaled; they have the same defect, which is #1188.
- **`eig` defective count for a small coupling (#1180):** `repeatedEigenvalues` counted the eigenvectors of a repeated eigenvalue with a fixed rank tolerance of `sqrt(eps)·‖A‖_F` (about 2e-8 for unit entries). So `[[1,1e-9],[0,1]]` and `[[1,1e-12],[0,1]]` reported 2 independent eigenvectors and `defective: false`. The tolerance now follows the measured spread of the computed copies, with `8·n·eps·‖A‖_F` as its lower bound and the old value as its upper bound. A gap test drops any rank entry that does not stand clear of the entries below it, so rounding noise in an ill-conditioned matrix is not read as a coupling. The report also decides by itself whether the matrix is symmetric enough to skip the rank count, so `[[1,1e-12],[0,1]]` is no longer skipped. A coupling near `8·n·eps·‖A‖_F` or below stays unresolved.
- **`eig` at tiny scale (#1107):** three defects in matrix `eig`. (1) The symmetry test used an absolute tolerance of 1e-10, so a non-symmetric matrix at 1e-200 was called symmetric and its `repeatedEigenvalues` report gave 2 independent eigenvectors for a defective block. The test is now relative to the largest entry, so the result is the same at every scale; a matrix of ordinary scale with a small asymmetry relative to its largest entry can change classification. (2) The Hessenberg reflectors were stored at the scale of the column, which keeps only about 37 bits at subnormal scale and gave `Infinity` and `NaN` eigenvectors for `[[1,4e-323,0],[4e-323,4,4e-323],[0,4e-323,9]]`. Each reflector is now applied to the eigenvector basis as it is formed, from the unscaled vector; eigenvectors are finite and match NumPy to about 1e-16. Eigenvectors of other matrices can change in the last bits. (3) `maxIterations` must be a positive integer or `Infinity`; `NaN`, `null`, 0, negatives, fractions and strings throw a `RangeError`.
- **`eigs` complex eigenvectors (#978):** for a complex eigenvalue, `eigs` on a plain number array returned only the real part of the eigenvector, which is not an eigenvector (residual up to 1.4 on `[[0,-1],[1,0]]`). The vector now has `Complex` entries and a residual of 0. As in mathjs, when any eigenvalue is complex, every eigenvector has `Complex` entries; a real eigenvalue then gets zero imaginary parts. A spectrum with only real eigenvalues still gives plain number vectors. The `EigResult` doc comment in matrix now states that `vectors` and `vectorsIm` hold one eigenvector per row.
- **Test setup (#1181):** `nonfinite-inputs.test.ts` no longer bundles all of `functions/src` with esbuild in its `beforeAll`, which ran past the 120 s hook limit under load so that its 44 tests never started. The sweep now runs against the built `functions/dist`. A preflight fails loudly when that build is missing or older than the source, or when its exports differ from the source exports. `loadWasm` is left out of the sweep, because a non-finite argument loads the WASM module and changed the path of every later call.
- `functions`, `matrix`: `eigs` returns one eigenvector for each independent direction of a defective eigenvalue (#926). For `[[2,1,0],[0,2,0],[0,0,3]]`, `values` is still 2, 2, 3, but `eigenvectors` now has two entries, not three, as in mathjs 15.2.0: `eigenvectors` is shorter than `values` for every defective input. A repeated eigenvalue that is not defective keeps all its vectors. Each matrix `RepeatedEigenvalue` entry has a new field `indices`: the positions of its copies in `values`.
- `matrix`: `WASMBackend.qrDecomposition`, `luDecomposition` and `inverse` scale a matrix whose largest entry is outside [2^-3, 2^400] by an exact power of 2, so `[[3e-100,1e-100],[4e-100,2e-100]]` has a regular LU and its inverse, and `qr` near 1e200 gives `Qᵀ·R = A`. The JS path now tests the last pivot: `luDecomposition` and `inverse` report `singular: true` with a zero inverse when it is below 1e-14, as the AssemblyScript path does. 217 of 1,500 ordinary matrices change from regular to singular on the JS path, each with a reciprocal condition number below 1e-13, and `[[1,0],[0,1e-15]]` is singular on both paths (#1172). A matrix with a largest entry below 2^-3 that was singular can now be regular (Fixes #1123).
- `matrix`: `matrixSqrtm` and `qr` compare with cutoffs relative to the largest entry below 1. `matrixSqrtm` of 10 non-symmetric matrices of 1,820 with a small negative eigenvalue and a largest entry below 1 now throws `negative eigenvalue` (the result was wrong by up to 4e-3; SciPy gives a complex root). The eigenvalue tolerance of `matrixSqrtm` is never below 1e-13 of the largest entry, so 5 of 320 scaled symmetric matrices above 1e5 that threw now return the root. `matrixLogm` accepts a small positive eigenvalue that is 1e8 times above the backward error of the Schur form: `matrixLogm(diag(1, 1e-20))` and `matrixLogm([[1e-20,1],[0,1]])` return a value instead of throwing. The 16-point Gauss-Legendre constants of `matrixLogm` were wrong by up to 1e-8 and are now exact, so a Schur-path logarithm has an error of about 1e-15 instead of 1e-11 (910 of 1,820 results are closer to mpmath, none further than 2.1 times). For a large matrix with Schur residue, `matrixLogm` keeps the Newton result when it agrees with the Schur result to 1e-8. `matrixLogm` of a singular matrix of large entries still returns a finite matrix (#1174) (Fixes #1125).
- `matrix`: `matrixSqrtm` of a non-symmetric matrix of large entries reads Schur residue below its quasi-diagonal as a 1×1 block, so `matrixSqrtm(G·2^52)` scaled back equals `sqrtm(G)` and `G·2^300` is no longer NaN (Fixes #1127).
- `functions`: `simplify` and `derivative` no longer throw `Cannot convert Complex number to Node` when a constant call such as `exp(1)`, `log(2)` or `sin(1)` folds to a real number: `simplify('exp(1)*x')` is `2.718281828459045 * x` and `derivative('2^x', 'x')` is `0.6931471805599453 * 2 ^ x`. `simplify('2^(1/2)*2^(1/2)')` is `2.0000000000000004`, not a huge ratio, and a fraction next to an irrational constant folds to a decimal, as in mathjs, also inside a matrix (`simplify('[1/3,2]*sqrt(2)')`). `symbolicEqual` follows: `symbolicEqual('1/3+sqrt(2)-sqrt(2)', '1/3')` is now `false`, as in mathjs (#1178). `simplify('sqrt(2)')`, `derivative('sqrt(2)*x', 'x')` and `derivative(symbolicIntegral('1/(x^2+1)', 'x'), 'x')` already worked; tests now guard them (Fixes #986).
- `functions`: `expand` keeps a constant call whole and no longer glues a function name to its argument: `expand('sqrt(2)*(x+1)')` is `sqrt(2)*x + sqrt(2)`, not `sqrt2*x + 2*1`, and one call written with different spacing collects (`expand('sqrt(2)*(x+1)+sqrt( 2)*x')` is `2*sqrt(2)*x + sqrt(2)`). `pi` and `e` distribute and collect as constants (`expand('(pi+x)^2')` is `pi^2 + 2*pi*x + x^2`). An input that is not a polynomial in its constants, such as `sin(x)*(x+1)` or `sin(1+2)^2`, is returned unchanged. A polynomial in its variables and constants comes back in the canonical form (`expand('x*e')` is `e*x`), and each constant counts as one more variable for the size of the result (Fixes #987).
- `core`, `functions`: BigNumber `add`, `subtract` and `multiply` round to `config.precision` (#1118). They use the configured rounding mode, as decimal.js and mathjs do. Before, the square of a 64-digit value had up to 128 digits, and a stage value inside a BigNumber `solveODE` step had 515 digits. An integer `pow` uses guard digits and rounds once. `mod` is exact and does not round. The factory `mod` adds the divisor to the exact remainder, so the factory `mod` and `gcd` stay exact for integers longer than the precision. `xgcd`, `invmod` and `isPrime` raise the precision for their integer steps. `lcm`, the factory `combinations` (with `composition` and `catalan`), `bellNumbers`, `factorial` and the integer `gamma` use guard digits and round one time, so a result that fits the precision is exact. `log1p`, `asinh`, `acosh`, `atanh` and `acos` keep a small argument and a result near 0: `log1p(bignumber('1e-40'))` is 1e-40, and `asinh(bignumber('-1e25'))` is finite, where it was `-Infinity`. The `engineering` notation keeps every digit of a value. A precision of `1e9` or `Infinity` no longer builds `10^precision`. Integer arithmetic beyond the precision loses digits, as in mathjs: `add(1e30, 1)` at precision 20 gives 10^30. A 10,000-term sum at precision 64 runs at about 0.85x the time of decimal.js; a new wall-clock gate (`bignumber-sum`) holds it below 1.5x.
- `functions`: `qr`, `sqrtm`, `inv`, `rank` and `nullspace` scale a matrix of plain numbers whose largest entry is outside their window by an exact power of 2, so `qr` and `sqrtm` near 1e200 are no longer NaN, `inv` near 1e200 is no longer all 0, and `rank` of a matrix near 1e-20 is no longer 0. `sqrtm` above 2^400 keeps a finite unscaled result and scales only when that run fails (Fixes #1122).
- `matrix`: `lstsq` keeps the small entries of a right-hand side that spans more than the double range: `lstsq(I, [1e100, 1e-300])` is `[1e100, 1e-300]`, where it was `[1e100, 0]` (Fixes #1124).
- `matrix`: the `svd` family keeps an unscaled kernel run only when its singular values agree with those of the scaled run, so `pinv` of `diag(1e200, 1, 1e-200)` is `diag(1e-200, 0, 0)` and `singularValues` keeps its small values (Fixes #1129).
- `functions`: `expToTrig` keeps the value of its input: it pairs the parentheses, so `exp(i*(x+1))` gives `(cos((x+1)) + i*sin((x+1)))`, and it rewrites `exp(2*i*x)` and `exp(x*i)`. `expToTrig` now leaves these as written: a call with a second argument (`exp(i*x, y)`), an exponent with a word operator (`exp(i*x mod 2)`), a matrix or a string (`exp(i*[1, 2])`), and an expression with `%` directly before `'`. In `trigToExp` and `expToTrig`, these stay as written: a call after a name and a space or after an index (`x sin(y)`), a method call (`x.sin(y)`), and text in a string or a comment. `trigToExp` leaves `sin()` and `sin(x, y)` as written (Fixes #1087).
- `core`, `functions`: a Fraction converts to a BigNumber as numerator / denominator at the configured precision, not through a 16-digit number (`BigNumber.fromFraction`). `add(fraction(1, 3), bignumber(1))` keeps 64 digits, and `quantileSeq` of fractions with a BigNumber count gives exact outer quantiles (#1117).
- `functions`: `bignumber()` gives 0; `bignumber(undefined)`, a Complex, a plain object, another value with no BigNumber form (a boxed Number, a Date, a function, an object with `valueOf`) and a second argument throw a TypeError, as mathjs. `bignumber` stays a callback: `map(x, bignumber)`, `matrix.map(bignumber)` and `[1, 2].map(bignumber)` convert. `bignumber` reads `0b`/`0o`/`0x` strings with a fraction, a binary exponent (`'0x1p3'` is 8) and a word size (`'0xFFi8'` is -1), rounded to precision; a huge word size (`'0xFFi999999999'`) no longer throws a RangeError. A sign applies after the word-size conversion (`'-0xFFi8'` is 1; mathjs gives -1) (#1119).
- `functions`: `solveODE` `RK23`/`RK45` with a BigNumber `tspan` or `y0` uses the first-step heuristic of the number path (y' = -y on [0, 1] gave 1/3 in 2 steps) and rounds t, y and the step to the BigNumber precision at each accepted step, so the digits do not grow (a result had 42457 characters). A number state near 1e160 no longer gives a NaN first step (`RK23`, `RK45`, `Rosenbrock` and `RODAS` did not return); every other number-path result keeps the same bits (#1120).
- `functions`: `rankdata`, `spearman`, `spearmanr`, `wilcoxon`, `kruskalWallis`, `mannWhitneyTest`, `friedmanTest`, `wassersteinDistance`, `unwrapPhase` and `kolmogorovSmirnov2Test` return on NaN or Infinity input instead of running forever. `kendallTau`, `theilSen` and `rankBiserial` return NaN for NaN input instead of a finite value. `fisherExact` and `peakWidths` throw a `RangeError` for an entry or a peak index that is not valid, where they ran forever or returned a wrong value. `fisherExact` also throws for a row or column total above 2^53 - 1, where the loop did not end (Fixes #979).
- `functions`: `fft` of one element gives a Complex bin (also for a BigNumber or a Fraction), `ifft` takes `n`, and a NaN (number, Complex or BigNumber) makes every bin NaN in both parts at every length (Fixes #1010).
- `functions`: `rfft`/`irfft`/`fftn` accept a Matrix and reject a ragged array, `periodogram` takes any positive integer `nfft` and crops as SciPy, `multiTaperPSD` handles 0 and 1 samples, `fft2d` keeps an empty shape and rejects 1-D, 3-D and ragged input, a matrix of 3 or more axes records and walks every axis (`dotDivide` keeps an empty inner axis), and `conj(matrix)` returns a Matrix (Fixes #1090).
- `functions`: `discreteLog` returns a small answer for a modulus above 2^48, where it threw a `RangeError` (Fixes #1136).
- `functions`: the `discreteLog` baby-step table uses typed arrays: peak memory at the 2^24 limit falls from about 1,058 MB to about 331 MB (a process that loads this function alone), and a base of small order returns at once (Fixes #1135).
- `core`: `pairwiseSum`, `sumSquaredDeviations` and the other stable sums throw a `TypeError` naming the function for a non-array, a string or a bad `length` (Fixes #1011).
- `parallel`: `parallelMean`, `parallelVariance` and `parallelStd` throw that `TypeError` for a non-array on the sequential path, where `parallelMean(1)` returned `0` (#1011).
- `functions`: statistics and signal functions that take a vector throw a `TypeError` for a number or a string, where `zscore(5)` returned `[]` and `skewness(5)` returned `NaN` (Fixes #1083).
- `matrix`: the Householder reflector is orthogonal when a column is a negative multiple of e1, so `svd`, `pinv`, `cond` and `norm(A, 2)` are correct: `norm([[-3, 0], [0, 1]])` is 3, was 9 (Fixes #1082, #995).
- `parallel`: `parallelEvery` and `parallelForEach` run on workers; a closure still works on the sequential path (Fixes #1027).
- `parallel`: `ComputePool.workerCount` is 0 after `terminate()`, and `liveWorkerCount` gives the live worker count (Fixes #1016).
- `autograd`: the docs state that `binaryCrossEntropy` takes logits and does not reduce (Fixes #1017).
- `functions`: `discreteLog` solves `g^x = h (mod p)` when `g` and `p` share a factor (Fixes #1114).
- `wasm`: the WASM Bessel and polynomial kernels use the JS order limits and NaN exits, and the bridge sends only orders the kernel matches JS on (Fixes #1113).
- `functions`: every NumPy `quantileSeq` method matches NumPy 2.3.5 at low and high probability for number input; `closest_observation` ties follow Hyndman-Fan type 3 (Fixes #1110).
- `matrix`: decompositions scale a matrix with an extreme largest entry by a power of 2 (Fixes #1104). `schur`, the `qr` family, `qrPivoted`, the `svd` family, `sqrtm`, `logm` and `condest` each have a window for the largest entry (2^±128 for `schur`, 2^-400 to 2^128 for the `svd` family, 2^-20 to 2^128 for `logm`, 2^-20 to 2^400 for the `qr` family and `sqrtm`, 2^±400 for `qrPivoted` and `condest`). Inside it the result is bit-identical (except `sqrtm` of a non-symmetric matrix above 2^256, whose inner Schur step now scales); outside it the input goes to the top of the window or to [1, 2), and the result is scaled back. A matrix with a NaN or infinite entry is never scaled, and the unscaled result is kept when the scale would lose a nonzero entry and that result is finite. `schur([[1, 1e160], [1e160, 1]])` no longer returns NaN. `normFro`, `DenseMatrix.norm`, `SparseMatrix.norm` and `norm(A, 'fro')` no longer overflow at 1e200 or flush to 0 at 1e-200, and `lstsq` keeps the ratio of the scales of `A` and `b` in range.
- `functions`: `bignumber` converts arrays, matrices and units, so `quantileSeq` with a BigNumber N and `solveODE` with BigNumber input work (Fixes #1112). A Fraction converts at the BigNumber precision, a bigint converts without loss and `bignumber(null)` returns 0. `compat`: `bignumber([1, 2])` returns BigNumbers (it returned -Infinity).
- `functions`: recurrences and special functions return their saturated value or throw instead of looping for a huge order (Closes #989). `besselJ(MAX, MAX)`, `legendreP(MAX, 0.5)`, `discreteLog(2**53 - 1, ...)`, `gaussQuad(x => x, 0, 1, 1e10)` and `gaussHermiteIntegrate(x => x, 1e9)` never returned or ran out of memory; they now throw a `RangeError` at once. Each recurrence stops at its first `NaN` or `Infinity`; `hermiteH` and `besselK` have no order limit. `besselJ(n, x)` with a small `x` returned 0 or `NaN` where the value is representable; it now gives the value to about 1e-13 (`besselJ(10, 1e-10)` is `2.69e-110`). `discreteLog` finds a small order of `g` first, `zipfPMF` uses an Euler-Maclaurin tail above `n = 1e8`, `binomialTest` sums only its non-zero terms and returns a `NaN` p-value at once for `p` outside (0, 1), `expn` with a tiny `x` exits its recurrence at once, and `siegelZ` returns its `NaN` at once. BREAKING: orders above 2.5e9 for `besselJ`, `besselY` and `legendreP`, 4e9 for `chebyshevT`, 1e9 for `jacobiP`, `gegenbauerC`, `ferrersP` and `laguerreL`, 1.2e9 for `expn`, 1.8e9 for `sphericalBesselJ/Y/I/K`, a `besselJ` downward sweep above 1.2e9, `besselJZeros` counts above 7e6, `rootsLegendre` above 14000, `rootsJacobi` above 1300, `rootsHermite`/`rootsLaguerre` above 500, `polygamma` shifts above 2e9, `gaussQuad` above 8e8 intervals, `binomialTest` above 1e11, and `discreteLog` with a large `p` and a base of order above 2^24 throw a `RangeError`.
- `functions`: `quantileSeq`, `ptp`, `iqr` and `histogram` follow the NaN policy of `mean` and `median` (Fixes #1098). NaN propagates by default; `{ skipNaN: true }` or `{ skipna: true }` omits it and keeps `±Infinity`, also with BigNumber data or probabilities. `quantileSeq` interpolates as NumPy `_lerp`, so `quantileSeq([-Infinity, Infinity, 2, 3], 0.25)` is `-Infinity`. `histogram` throws on NaN without the option and always throws on `±Infinity`. A last argument that is not an object is ignored, so `rows.map(ptp)` works as before.
- `functions`: integer sequences and number-theory functions return their saturated value or throw instead of looping for a huge argument (Refs #989). `lucasL(1e308)`, `partitions(1e6)`, `harmonicNumber(1e15)`, `divisors(1e308)`, `mertens(1e9)` and `pellSolve(2 ** 53 - 1)` never returned before. Saturated values: `lucasL`, `subfactorial`, `doubleFactorial`, `partitions`, `motzkin`, `schroder`, `pell`, `tribonacci`, `delannoy`, `lahNumber`, `narayana`, `eulerianNumber` and `bernoulli` (an even `n` from 652 returned `NaN`). `prime` and `primePi` use a segmented sieve up to a limit of 1e9, `divisors` and `divisorSigma` throw when `sqrt(n)` is above 2e9, `mertens` uses a linear sieve up to 1e8, `primorial` uses a product tree up to 1e7, `integerSqrt` floors a finite number and always returns a bigint, `pellSolve` tests the continued-fraction denominator, and `risingFactorial` and `fallingFactorial` read the sign of the remaining factors after an infinity. `harmonicNumber(n)` above 100 uses the asymptotic series. `combinations` returns `Infinity` once the product overflows (`catalan(2e7)` returned `NaN`), `eulerNumbers(n)` above 188 fills `NaN` and 0 as before, and `bernoulliPolynomial` and `eulerPolynomial` above degree 10000 return `NaN`. BREAKING: the factory `combinations` for an `n` that is not a safe integer (`composition(1e308, 3)`), `integerPartitionsGen(n)` above 70, `fareySequence(n)` above 5773, `pellSolve(d)` above 100000 continued-fraction steps and `egyptianFraction(p, q)` above 1e7 whole terms throw a `RangeError`.
- `functions`: windows, frequency grids, special matrices, random samples, filter and FIR orders, `format` precision and signal arguments check their size before they allocate (Closes #990). Before, `fftfreq(1e9)`, `hilbertMatrix(1e6)`, `butter(1e9, 0.2)` and `format(1e9, 1e9)` aborted with heap out of memory; now each throws a RangeError in milliseconds. A result of more than 100000000 elements throws a RangeError from the window functions (`windowFunction`, `getWindow`), `fftfreq`, `rfftfreq`, `freqz`, `random(size)`, `randomInt(size)`, the special matrices, `dirichletSample` and `mvnSample`. Typed arrays stay accepted by the signal and curve-fit functions. A BigNumber `bellNumbers` uses the Bell triangle (`bellNumbers(bignumber(1100))` about 2.5 s), and a number `stirlingS2` stops at `Infinity` (`stirlingS2(3.3e7, 2)` 3 ms). BREAKING: `format` and `print` throw above precision 10000000; `butter`, `cheby1` and `cheby2` above order 1000; `kaiserWindow` above `n = 1000000`; `firls` above `numtaps = 3001`; `pascalMatrix` above `n = 2000`; `invHilbertMatrix` above `n = 1000`; `pickRandom` and `quantileSeq` above 10000000; a BigNumber `stirlingS2` above 300000 for `(n + 1) * (k + 1)`, and it returns BigNumber 1 on the diagonal; a number, Matrix, string, `Set`, `BigInt64Array` or array-like signal argument throws a TypeError (`must be an array or a typed array`).
- `matrix`: `eig` and `eigvals` scale the matrix by a power of 2 before the QR iteration, so entries above about 1e154 or below about 1e-146 give correct eigenvalues (Refs #989). Before, `eig` of `[[1,1e154,0],[1e154,4,1e154],[0,1e154,9]]` and `mathieuA(3, 1e200)` never returned, and the nonsymmetric matrix at that scale gave a silent NaN. A non-finite eigenvalue throws a RangeError, and the QR iteration throws a RangeError after its iteration limit for one eigenvalue (1000). `EigOptions.maxIterations` sets that limit; it was ignored before. `eigs` throws the RangeError of the native solver for a non-finite entry, where it returned NaN or never returned. Trade: `eigvals([[1e300,0],[0,1e-300]])` gives `[1e300, 0]`, not `[1e300, 1e-300]`.
- `functions`: `zeros`, `ones`, `identity`, `range`, `resize`, `hadamardMatrix`, `stirlingS1`, `stirlingS2` and `bellNumbers` throw a RangeError before they allocate more than 100000000 elements (Refs #990). Before this fix, `zeros(100000, 100000)` stopped the process with "heap out of memory", and `range(0, 1e12)`, `identity(1e6)` and `stirlingS1(1e6, 1e6)` ran out of memory in the same way. A size with a zero dimension (`zeros([1e9, 0])`), a string resize (`resize('ab', [1e9])`) and bigint bounds (`range(0n, 10n ** 12n)`) also throw. Breaking: a dense result above the limit throws (a sparse result is not limited); `resize` and `matrix.resize` throw above the limit; `stirlingS1` with `n >= 10000` throws; `stirlingS2` throws when `(n + 1)(k + 1)` exceeds 100000000; `hadamardMatrix(16384)` and larger throw, and a non-safe-integer `n` is not a power of 2; `bellNumbers` with a BigNumber `n` above 2000 throws; `bellNumbers(n)` returns `Infinity` for a number `n > 218`.
- `functions`: `nintegrate` and `integrate(fn, a, b)` throw a RangeError when the integral does not converge (#998). They also throw when the result is not finite, so a NaN integrand, a caller-limited `maxDepth` that leaves unresolved error, and a convergent `x^-p` on `[0, 1]` for `p` above about 0.67 at the default `maxDepth` now throw; a larger `maxDepth` resolves the last case. A NaN limit throws `a limit is NaN`. `QuadResult` gains `converged`: `quad`, `dblquad` and `tplquad` report it and never throw for convergence, and `tanhSinh` reports `false` for a NaN or infinite integrand. The `nintegrate` type is now `opts?: { tol, maxDepth }` in place of `tol?: number`.
- `functions`, `statistics`: `describe` gives NaN in every field except `nobs` when the input holds a NaN (#1004). Before, the result depended on where the NaN was: `describe([1,NaN,2,3])` gave min 1, max 3, q25 NaN and q75 2.25. `nobs` is the input length, as `scipy.stats.describe` with `nan_policy='propagate'`. The new option `{ skipNaN: true }` (or `{ skipna: true }`) gives `describe` of the values that are not NaN; `Infinity` is kept, as in `numpy.nanmean`. Options that are not a plain object, and unknown options, throw `TypeError`.
- `core`, `functions`: four compat calls no longer hang (#1002). `BigNumber.isInteger()` returned true for NaN, so `gcd(NaN, bignumber('0.1'))` and `lcm(...)` entered the BigNumber Euclid loop and never ended; it is now false, and BigNumber `gcd` and `lcm` of a value that is not an integer throw the mathjs error. `gcd` and `lcm` of a number that is not an integer (NaN, Infinity, 2.5) also throw it, where they returned NaN or a snapped value. `nthRoot` of a BigNumber with root 0 throws `Root must be non-zero`. `permutations(n, k)` counts k factors instead of looping to n, so it ends above 2^53; `permutations(n, 0)` is 1 for every n, a deliberate difference from mathjs, which returns n when `n + 1 === n`, and each factor above 2^53 now has one rounding (`permutations(2**53 + 2, 1)` was 2^53). Because a BigNumber NaN is no longer an integer, `pow(bignumber(-2), bignumber(NaN))` is Complex NaN and `gamma` and `factorial` of a BigNumber NaN are Infinity, as in mathjs. `gcd` and `lcm` of two Fractions now throw the integer error; they returned 1e-16 before, and mathjs returns a Fraction (#1096).
- **`solveODE` checks `tspan` for every method, throws on a non-finite derivative, and rejects a non-finite trial step (#991).** Rosenbrock, RODAS, BDF and Radau read only `tspan[0]` and `tspan[1]`, so `solveODE(f, [1, 0, 0], [0, 40], { method: 'Radau' })` hung. Every method now throws a `TypeError` for a bad `tspan` shape and a `RangeError` for a NaN or Infinity entry. The contract for non-finite data is the same in all six methods: a NaN or Infinity in `y0` throws a `RangeError` before `f` is called; a non-finite `f` at an accepted point, the start point included, throws `solveODE <method>: the derivative is not finite at t=<t>`; a non-finite trial step is rejected and the step shrinks, so `y' = -sqrt(y)` on [0, 1.9] now reaches its true end value 0.0025; when the step cannot shrink further, the run throws `step size underflow at t=<t>`. Behaviour changes: a non-finite `y0` and an Infinity from `f` throw; a bad `events` entry throws a `TypeError` before `f` runs; `stiffODESolver` rejects a non-finite `y0`; `solveODESystem` throws a `TypeError` for a `tspan` that is not a finite numeric pair; `solveParabolicPDE` rejects `T = Infinity` (it hung); BDF and Radau use the common underflow text in place of "Required step size is less than spacing between numbers".
- `functions`: `multinomial` no longer loops over the sum of the counts (#1001). `multinomial([1e9, 1e9])` did not finish and `multinomial([1e7, 1e7])` took about 0.75 s. A shared exact kernel (`functions/src/probability/multinomial-exact.ts`) multiplies BigInt binomials and returns Infinity once the product reaches 2^1024, after about 1024 steps at most. The value is exact for every result that fits a double. The `parse()` path used a separate factory copy that returned NaN above 170!; it now uses the same kernel for plain-number entries, so `parse('multinomial([1e9, 1e9])').evaluate()` is Infinity, as `evaluate` is. BigNumber and boolean entries keep the generic path.
- `functions`: empty input no longer overflows the stack (#988). `fft([])`, `ifft([])`, `rfft([])` and `fftn([])` threw `RangeError: Maximum call stack size exceeded`, because the recursive transform had no length-0 base case. They now return an empty result, as `fft(new Float64Array(0))` does. An input with a zero-length dimension keeps its shape (`fft([[]])` is `[[]]`, `fft(zeros(3, 0))` has size `[3, 0]`), and a jagged nested array throws a `DimensionError` (before, `fft([[1],[]])` overflowed the stack and `fft([[1,2],[3,4,5]])` returned a 2x2 result). `irfft(spec, 0)` and `rfftfreq(0)` return `[]` instead of `[NaN]`, and `closestPair` of a Matrix throws a `TypeError` instead of overflowing.
- `expression`, `functions`: `trigToExp` output evaluates (#1025). The default evaluator binds the imaginary unit `i`; `+ - * / ^`, unary minus, `exp`, `sin`, `cos`, `tan`, `sqrt`, `cbrt`, `abs` and `log` take a complex value, and `mod` and `nthRoot` throw a `TypeError` on one, as in mathjs. Before, `evaluate(trigToExp('sin(x)'))` threw `Undefined symbol "i"`. `trigToExp` now matches nested parentheses and puts parentheses around each argument and result, so `sin(x+1)`, `cos(x)^2`, `1/sin(x)` and `sin(cos(x))` keep their value, and `asin` and `sinh` pass through unchanged.
- `functions`: the sparse matrix `forEach` and `map` visit every element by default, column by column, as mathjs does (#985). Before, both skipped the implicit zeros, so `prod(sparse([1,0,2]))` was 2 (mathjs 0), `matrixFromFunction(size, fn, 'sparse')` returned zeros without calling `fn`, and `log10`, `log2`, `bitNot`, `factorial` and `not` of a sparse matrix left the zero cells at 0. `map` does not store a result that equals zero (number, boolean, bigint, string, BigNumber, Complex, Fraction).
- `functions`: `cov` of a 1-D array gives the sample variance, as NumPy `np.cov` does (#980). Before, `cov([1,2,3,4])` returned `[]`, because the 1-D array took the matrix branch and each number row read as empty. `cov` now scales by the reciprocal of `n - ddof`, as NumPy does, so `cov([1,2,3,4])` is `1.6666666666666665` and `cov(x, y)` matches `np.cov(x, y)[0, 1]` in the last bit more often.
- `functions`: `summation` and `symbolicProduct` reject a non-integer bound with a `RangeError` (#1000). Before, `summation('i','i',1.5,3)` stepped from 1.5 and returned 4. A bound beyond 2^53 - 1 in magnitude also throws, because the index cannot step there; such a call never returned before.
- `functions`: a factory function takes a DenseMatrix of the matrix package (#1035). The factory boundary converts the DenseMatrix to the mathjs matrix form. A dense result of numbers converts back (dense in, dense out). Before this change, 13 factory functions such as `factory_abs` called themselves until the stack overflowed, and 8 more threw on the missing `size()` or `datatype()`. `factory_cumsum` of a 2-D array and `factory_pow` of a square matrix also work now. Before this change, both functions held the scalar `add` and `multiply` stubs and threw.
- `functions`: typed functions that evaluate puts in scope now give the mathjs 15 result on arrays and matrices (#1034). `bitNot`, `nthRoot` and `not` map each entry. Before this change, `not([0, 1])` gave `false`. `hypot` and `multinomial` take a matrix and a nested array. `gcd` takes a vector. `pinv` takes a `matrix()` input and a scalar (`pinv(2.5)` is 0.4). `permutations` of a non-integer is gamma(n + 1). The default `norm` of a matrix is the 2-norm, as in mathjs, not the Frobenius norm. `random` and `randomInt` take a size and return an array of that size. `pickRandom` picks one entry of a nested array or a matrix; before this change, `pickRandom` gave a row. The element-wise functions keep a DenseMatrix of the matrix package; before this change, these functions overflowed the stack on that class.
- **The bundle budget names a stale nested install instead of drifting.** On one machine every inlined bundle measured about 45 KB over the budget that CI passed (`functions/evaluate` 1,265,111 bytes against 1,219,503), so `--write` there would record wrong numbers. The cause was 12 nested `typed-function` copies (`core/node_modules/typed-function` and 11 more) left by an old git-sourced install. `bun.lock` names none of them and `bun install` does not remove them. esbuild inlined two copies of the same version. `check-bundle-budget.mjs` now reads esbuild's metafile and fails with the folder names when a bundle inlines one package from two install folders at one version (`duplicateInstalls`). With the copies removed, the local check matches CI: 56 files, 27 tree-shake entries and 6 bundles. Two new tests in `tools/test/check-bundle-budget.test.mjs`.
- **`bin`, `hex` and `oct` format a BigNumber exactly, and take a non-integer, as mathjs does.** The `functions` path refused any non-integer BigNumber and read the value through `toNumber()`. So `bin(bignumber(2.5))` threw, and an integer above 2^53 lost its low digits: `hex(bignumber(2^60 + 1))` gave `0x1000000000000000`. The path now calls core's BigNumber formatter, which also handles the word size in BigNumber arithmetic. Core's radix formatter (`toBinary`/`toOctal`/`toHexadecimal`) cut a non-terminating fraction at 1,100 digits. It now rounds half-up to the configured precision, counted in significant radix digits, in one exact bigint step, so a carry crosses the point (`0.999…` gives `0x1`). One result differs from mathjs on purpose: an integer above the precision keeps every digit, where mathjs rounds it (`bin(bignumber(2^70 + 1))` loses the `+ 1` in mathjs). The three private bigint `gcd` copies (`fraction.ts`, `unit/exact-scale.ts`, the new formatter) are now one, `core/src/types/bigint-gcd.ts`. 11 new tests in `functions/tests/bin-hex-oct-bignumber.test.ts` and `core/tests/types/bignumber-radix.test.ts`.
- **`number`, `string` and `boolean` follow mathjs.** The three were bare `Number(x)`, `String(x)` and `Boolean(x)` wrappers. So `boolean('false')`, `boolean('0')` and `boolean(bignumber(0))` gave `true`, `number('abc')` gave NaN with no error, `number(unit('5 cm'), 'mm')` gave NaN, and no function mapped an array or a matrix. Now `boolean` reads `'true'`/`'false'` in any case, reads any other string as a number (an empty or non-numeric string throws), and treats a zero BigNumber, Fraction or bigint as false. `number` throws for a non-numeric string (`'NaN'` gives NaN) and converts a unit to a valueless unit. A unit alone gives the same unit with a number value. All three, and `bigint`, map arrays and matrices through one shared helper. 23 of 24 probe cases are byte-equal to mathjs. The 24th is `boolean(fraction(0, 1))`: it gives `false`, where mathjs has no Fraction signature and throws. `functions/tests/conversions-mathjs-parity.test.ts` adds 18 tests.
- **`fraction` takes a decimal or ratio string and a BigNumber, as mathjs does.** `new Fraction(x)` sent a string and a BigNumber to `BigInt(x)`, which throws for any non-integer. So `fraction('0.5')`, `fraction('1/3')` and `fraction(bignumber(0.5))` threw "cannot be converted to a BigInt". The constructor now reads a string with `Fraction.parse`, and a BigNumber (marked `isBigNumber === true`) from its plain decimal text. Both paths are exact. `Fraction.parse` also reads exponent notation (`1e-3`, `2.5E2`). `fraction(bignumber('1e-30'))` gives the exact 1/10^30, where mathjs throws. `core/tests/types/fraction-string-bignumber.test.ts` adds 18 tests.
- **`bigint` rounds a non-integer, half away from zero, as mathjs does.** `bigint(x)` sent every value to `BigInt(x)`, so `bigint(2.5)`, `bigint(bignumber('2.5'))` and `bigint(fraction(5, 2))` threw. A large BigNumber went through a float: `bigint(bignumber('1e30'))` gave 1000000000000000019884624838656n. A BigNumber and a Fraction now convert exactly, with no float step; an array or a matrix converts element-wise. The overloads keep the `bigint` return type for a scalar. `functions/tests/bigint-rounding.test.ts` adds 19 tests.
- **The typed functions give a BigNumber result for a BigNumber input, as in mathjs.** `arg`, `expm1`, `log1p`, `nthRoot(x)`, `nthRoot(x, n)` with a BigNumber `n`, `round(x, n)` and `log(x, base)` had no BigNumber signature. So core converted the BigNumber to a number, and the result was a double. Each now has its BigNumber signature. The typed `log`, `log10` and `log2` of a negative BigNumber gave NaN. They now give the Complex logarithm, as the factory functions and mathjs do, and with `predictable` the result stays a BigNumber. The typed and the factory `round(x, n)` share one kernel (`roundBigNumberDecimals`). The implicit BigNumber-to-number conversion of core stays, because its removal would make every number-only call with a BigNumber throw.
- **The studentized range distribution with an infinite number of groups returns the correct limits.** `studentizedRangeQuantile(0.5, Infinity, 2)` gave 1.4e-14 after about 1.5 s. The range integrand was NaN, and the CDF clamp kept the NaN. The bisection reads a NaN as "not below p", so it collapsed to 0. With `k` = Infinity, `studentizedRangeCDF` now gives 0 at a finite `q` and 1 at `q` = Infinity, and `studentizedRangeQuantile` gives Infinity with no integration. The quantile now throws when the CDF gives NaN, instead of a wrong value. The quantile also checks `k` itself. The non-finite input sweep, which has a budget of 10 s per call, failed on this call under full-suite load.
- **The O(n log n) check of the `wassersteinDistance` sweep is a wall-clock gate, not a vitest test.** The test timed n and 4n points inside `bun run test`, where about 48 package processes share the CPU. Under that load, the test measured a ratio of 15.8 against a limit of 10. The gate `wasserstein-sweep` (`functions/tests/helpers/wasserstein-sweep-perf-gate.mjs`, limit 2) runs in its own Node process. The baseline arm runs n points 4 times and the candidate arm runs 4n points once, so O(n log n) gives about 1.1 and O(n²) about 4. The read-count test of the inputs stays in vitest. `CLAUDE.md` no longer states the number of gates, because the gate list holds it.
- **A consumer install of the packed packages has a bounded npm fetch timeout.** npm's default `fetch-timeout` is 300000 ms, the same as the limit of the slowest consumer test (#697). So one stalled registry request used that whole limit (a CI run hung for 324 s; the test usually takes 11 to 16 s). `installInto` in `tools/test/consumer-env.mjs` now gives npm `--fetch-timeout=60000` and `--fetch-retries=4`. `MATHTS_CONSUMER_NPM_FETCH_TIMEOUT_MS` and `MATHTS_CONSUMER_NPM_FETCH_RETRIES` replace the limits, and a bad value fails. `consumer-typecheck.mjs` now installs through `installInto` instead of its own copy of the npm command.
- **The exported BigNumber constants and the π of the exact unit scales hold the digits of the default precision.** `BIGNUMBER_PI`, `BIGNUMBER_E`, `BIGNUMBER_LN2` and `BIGNUMBER_LN10` were 51-digit literals, and the default precision is 64. The constants now hold 100 digits from the bigint series of `BigNumber.piAt()`, `eAt()`, `ln2At()` and `ln10At()`. `eAt()` is new. A BigNumber unit value with a π scale (for example `deg`) now converts with `piAt()` at the configured precision.
- **The typed `pow` of a BigNumber base follows mathjs.** Before the change, a non-negative base with a non-integer exponent gave a double, and a negative base gave NaN. The typed `pow` and the factory `pow` now share one BigNumber kernel (`powBigNumberWith`) with the `predictable` option. A non-negative base or an integer exponent gives a BigNumber. A negative base with a non-integer exponent gives a Complex. The public type of `pow(BigNumber, ...)` is now `BigNumber | Complex`.
- **`transpose` accepts a matrix or a nested array, and `diag` of a sparse matrix returns its diagonal (#1034).** The public `transpose` was only the flat kernel `transpose(data, rows, cols)`, so `transpose(sparse(...))`, `transpose([[1, 2], [3, 4]])` and `evaluate('transpose(A)')` threw `data length ... !== rows*cols (NaN)`. With one argument, `transpose` now calls the matrix function, and the result keeps the storage of the input. A matrix of the matrix package keeps its class. The kernel form is unchanged. A typed array with no `rows` and `cols`, or `rows` with no `cols`, throws a `TypeError` that names the two forms. The compat `math.transpose` takes a sparse matrix too. `diag(sparse(...))` threw `x.diagonal is not a function`, because the sparse matrix of the factory layer had no `diagonal` method. That method now returns the k-th diagonal as a sparse column of size [n, 1], as in mathjs. A `k` that is not an integer throws, as in mathjs, and a `k` out of range gives an empty column.
- **The typed `sqrt` of a negative BigNumber returns a Complex, as the factory `sqrt` and mathjs do.** Before the change, the typed `sqrt` of a negative BigNumber returned a NaN BigNumber. The typed and the factory `sqrt` now share one scalar kernel (`sqrtNumberWith`, `sqrtBigNumberWith`), which takes the `predictable` option. With `predictable`, the result stays real. The public type of `sqrt(BigNumber)` is now `BigNumber | Complex`.
- **The public types of `variance` and `std` give `number` for an array of Complex values (#1049).** A Complex deviation counts as its squared magnitude, so the runtime result is a real number. The public type was `unknown`, so a caller needed a cast.
- **`mean`, `variance` and `std` with an options object accept exact data (#1050).** `variance([1n, 2n, 3n], { skipNaN: true })` and `variance(bignumbers, { ddof: 0 })` threw `an options object needs number data`. `ddof` divides the sum of squared deviations by `n - ddof`, and gives NaN when the divisor is not positive. `skipNaN` drops the values that `isNaN` reports. The dimension form reduces each slice and keeps the exact type.
- **The public types of `mean`, `variance`, `std`, `median`, `mad` and `mode` give the exact element type for an array of exact values (#1049).** An array of Fractions, BigNumbers, Complex values or bigints matched only the `unknown` overload, so `const x: Fraction = mean(fractions)` did not compile without a cast. The generated overloads now have one element-typed overload per measured runtime result. For example, `mean` of `Fraction[]` is a Fraction, `std` of `Fraction[]` is a number and `median` of `bigint[]` is a Fraction. Number data keeps the `number` overloads. `variance` and `std` of Complex data keep `unknown`, because the runtime result is a number. A matrix of exact values has no public type. The public matrix types hold numbers, and `matrix()` returns `unknown`.
- **Every typed array with number elements reaches a Float64Array signature, and `sum`, `mean`, `variance` and `std` take separate values (#1046).** `min(new Float32Array([1, 2]))`, `sum(new Int32Array([1, 2]))` and every other public call with an `Int32Array`, `Uint8Array`, `Int16Array` or another number typed array threw `Unexpected type of argument` where the function declares only `Float64Array`. Core has no conversion between the typed-array kinds. Core now has one type, `NumericTypedArray`, for every number typed array except Float64Array, with one conversion to Float64Array, which holds each value exactly. A sweep called every public export with Float32, Int32, Uint32 and Uint8 arrays in four argument positions. The sweep changed 456 calls from a throw to the Float64Array result and changed no other result. `BigInt64Array` and `BigUint64Array` do not convert. The public types accept the same kinds (`NumberTypedArray`). `sum(1, 2, 3)`, `mean(1, 2, 3)`, `variance(1, 2, 3)` and `std(1, 2, 3)` give the array result, as in mathjs; an exact scalar type stays exact. The overload generator now puts a union element of a rest parameter in parentheses.
- **The factory functions accept typed arrays (#1045).** `factory_sum(new Float64Array([1, 2]))` returned the typed array, and `factory_mean`, `factory_min`, `factory_max`, `factory_variance` and `factory_std` threw `Unexpected type of argument` for a typed array. The type list of the factory layer has no typed-array type, so a typed array matched no `Array` signature. For a function that declares `Array`, the factory `typed` wrapper now gives a plain array copy of each typed-array argument. The copy includes typed-array rows in a plain array. A function that declares a typed-array type, such as `median`, gets the typed array unchanged when the matched signature names that type. Thus `median(new Float64Array([3, 1, 2]), 0)`, `mad(typed, 1)` and `mode(typed, 1)`, which threw or gave NaN, now give the plain-array result.
- **The README stats test has the 120 s limit of the other subprocess tests in its file.** The test spawns a Node process that takes 3.4 s on an idle machine. In a full test run, the test went past the 5 s default.
- **core, functions: BigNumber works in the factory layer, and its functions are correct to the configured precision (#1043).** The factory layer comes from mathjs and calls decimal.js names on core's BigNumber. core's class did not have most of these names, so `factory_norm`, `pow`, `gcd`, `lcm`, `expm1`, `log1p`, `nthRoot`, `round`, `sign` and `unaryMinus` threw for BigNumber input (`x.gte is not a function`). The typed `norm` and `hypot` returned a double. The changes:
  - BigNumber has the decimal.js names `gte`, `lt`, `lte`, `eq`, `cmp`, `isInt`, `isNeg`, `isPos`, `minus`, `plus`, `neg`, `dividedBy`, `toDecimalPlaces` and `log(base)`, and the statics `atan2` and `precision`. Each one calls the method with the long name.
  - `pow` takes a BigNumber exponent and a fractional exponent. Before, `pow` read a fractional exponent as an integer: `2 ** 0.5` gave 1.
  - As in decimal.js, `toDecimalPlaces()` with no argument returns the value unchanged, and `log(8, 2)` returns exactly 3. A negative base takes an integer or an infinite exponent: `(-2) ** 3` gives -8 and `(-2) ** Infinity` gives Infinity.
  - The methods compute pi, ln 2 and ln 10 to the configured precision. The 51-digit literals were used at the default precision of 64, so `ln`, `log10`, `log2` and the trigonometric functions were wrong after digit 50.
  - The transcendental methods and `sqrt` compute with 10 guard digits and round once. Each series rounds its terms to the working precision, and a series stops when a term no longer changes the sum. Results agree with mpmath to the last digit at precision 64, 100 and 300. `ln` at precision 64 takes about 2 ms.
  - `nthRoot` raises the precision by 2 digits and restores it, in place of the decimal.js `clone`. The factory 2-norm uses `sqrt`.
  - The typed `norm` of an array with an exact entry uses the factory norm. The typed `hypot` takes BigNumber arguments and arrays. Number input gives the same doubles as before.
  - `sin`, `cos` and `tan` reduce a large argument with all digits of its integer part. Before, `sin(1e300)` returned a 300-digit number.
  - `exp` reduces its argument by a multiple of ln 10. Before, `exp(1e300)` took about 17 s and then threw. Now it returns Infinity, and `exp(1000)` returns 1.97007111401704699388887935224e+434.
  - `tanh` uses `expm1` of a negative argument. Before, `tanh(1e300)` returned NaN. Now `tanh(1e300)` returns 1.
  - The typed `nthRoot(BigNumber, n)` computes the exponent 1/n as a BigNumber, so `nthRoot(8, 3)` returns 2. Before, `nthRoot(8, 3)` returned 1. A negative base with an odd root gives the negative real root: `nthRoot(-27, 3)` returns -3.

- **functions: the number-only statistics and signal functions reject exact scalar data (#1042).** `cumprod`, `fsum`, `ptp`, `gmean`, `hmean`, `sem`, `kurtosis`, `skewness`, `trapz`, `wilcoxon`, `weightedMean` and more than 70 other functions read a `Complex` as its magnitude and a `Fraction` or `BigNumber` as a double. They returned a wrong number (`cumprod([3+4i, 6+8i])` gave `[5, 50]`). The functions are the vector functions of `descriptive-stats`, `numeric-extra`, `hypothesis-extra`, `regression-extra`, `linalg-extra`, `timeseries-extra`, `signal-filter-extra`, `stats/*` and six `signal/*` files, plus `trapz`, `fsum`, `clamp` (its bounds too) and `sigmoid`. Each file had its own copy of a conversion helper that did no check. One shared check, `numberVector`, now replaces the 19 copies. It throws a `TypeError` that names the public function, the type and the index (and the row, for a matrix). A BigInt typed array is rejected too. Number arrays and `Float64Array` give the same results as before. `clamp` and `sigmoid` take a number or a number array only, so a typed array now throws there. `iqr` keeps its exact path through `quantileSeq`, with nested and `BigNumber` input.

- **A matrix of a second copy of `@danielsimonjr/mathts-matrix` works in every public function (#1041).** Two copies load when a package manager fails to dedupe. Each copy has its own classes, so `instanceof` fails across the copies. Before, `multiply` and `add` of two sparse matrices of a second copy threw `unexpected type`, because the operand guard tested `instanceof Matrix`. `SparseMatrix.add`, `subtract` and `multiply` with such an operand took the dense path. The compat `matrix`, `transpose`, `det` and `add` shims rejected the matrix or took the wrong path. `Matrix`, `DenseMatrix` and `SparseMatrix` now carry a `Symbol.for` brand on their prototype, as the core scalar classes do (#1033). `isDenseMatrix` and `isSparseMatrix` read the brand, and the new `isNativeMatrix` tells if a value is a matrix of this package. Every `instanceof DenseMatrix`, `instanceof SparseMatrix` and `instanceof Matrix` test in matrix, functions and compat uses these tests. Typed dispatch was already safe across copies, because it reads the `type` field. The test helper `tools/test/second-core-copy.mjs` is now `tools/test/second-package-copy.mjs`, and it loads a second copy of any workspace package.
- **`multiply` and `pinv` of a matrix with a Complex entry no longer throw (#1040).** The dense matrix product sent every 2-D array to the numeric backend, which holds numbers only. So `multiply([[1+i]], [[2]])` threw `DenseMatrix nested array must contain numbers`, and so did `pinv`. A product with a Complex, Fraction or BigNumber entry now uses a generic product with the scalar `add` and `multiply`. The entry can be in an array or in a boxed matrix. A product of numbers stays on the backend. The typed `pinv` sends a matrix with a non-number entry to the mathjs rank-factorization `pinv`: `pinv([[1+i, 0], [0, 2]])` returns `[[0.5 - 0.5i, 0], [0, 0.5]]`. The `rcond` option needs a matrix of numbers, and `pinv` throws a `TypeError` instead of ignoring the option. `inv` tested a determinant or pivot for zero with `=== 0`, so a Complex zero passed and `inv([[1, i], [1, i]])` returned NaN instead of throwing. `inv` now uses an exact zero test for each scalar type: `=== 0` for a number and the exact `isZero()` method for a Complex, Fraction or BigNumber. The tolerance of the `isZero` function does not apply, so `inv([[1e-16]])` still returns `[[1e16]]`. So `pinv([[1, i], [1, i]])` returns `[[0.25, 0.25], [-0.25i, -0.25i]]` (mathjs 15 returns Infinity entries). A ragged matrix with a Complex entry throws the rectangular-shape error of the number path.
- **`sqrt`, `median` and `corr` of a Fraction no longer return a Complex (#1044).** The typed `sqrt` and the factory `sqrt` had no Fraction signature, so typed-function converted a Fraction to a Complex. Both `sqrt` functions now use the number path: `sqrt(new Fraction(1, 4))` returns `0.5`, and a negative Fraction returns a Complex, as for a negative number. `corr` of Fractions now returns a number. The `median` helpers did not accept a Fraction either, so the mid value went through Complex. `median([1/3, 1/6])` now returns the exact Fraction `1/4`. mathjs throws for all three calls.
- The docs test `tests/docs/async-samples.test.ts` timed out (5 s) under the full forced test run, while it takes about 0.3 s alone. It now scans the tracked Markdown only (`git ls-files`: 305 files, listed in 66 ms instead of a 357 ms tree walk of 361 files that included untracked scratch). The scan keeps a 60 s limit for the CPU contention of about 48 parallel package processes.

- **`min` and `max` of a Float64Array propagate NaN, as the Array path, mathjs and NumPy do (#1048).** Before, `min(new Float64Array([NaN, 2, 1]))` gave `1`, but `min([NaN, 2, 1])` gave `NaN`. The sequential and the parallel `ComputePool.minMax`, the workerpool `minMax` and its workers skipped NaN too. The workerpool sequential path even started from `data[0]`, so its result depended on where the NaN was. Every path now uses one rule: a NaN gives `NaN` for both values, at the index of the first NaN. The new core primitive `extrema(xs, start?, end?)` holds the rule. The workers keep a copy, `_workerExtrema`, and a parity test pins the copy to core.

- **Every function checks a dimension argument the same way (#1047).** `sum`, `cumsum`, `mapSlices`, `concat` and the core `reduce` call the new core helper `validateDimension(dim, ndims)`. A dim that is not an integer throws `TypeError('Integer number expected for dimension')`. Before, `sum([[1, 2]], 1.5)` and `sum([[1, 2]], NaN)` returned `[,]`. A dim out of range throws an `IndexError` that states a true relation, as in mathjs: `sum([[1, 2]], 5)` throws `Index out of range (5 > 1)`. Before, `sum([[1, 2]], 5)` threw `Dimension mismatch (5 < 2)`. The expression parser reports the dim one-based: `cumsum([[1, 2], [3, 4]], 9)` throws `Index out of range (9 > 2)`. `mapSlices` no longer takes the unused `isInteger` dependency.

- **The typed `dot` keeps exact types and follows mathjs (#1039).** Before, `dot` cast each value to a number, so `dot([3+4i, 6+8i], [1, 1])` gave 15 instead of 9 - 12i. Fraction and BigNumber results lost their exact value. `dot` now conjugates its first argument on every path, sparse included. Exact data, bigints and Matrix input go to the exact dot; number arrays keep the pairwise kernel and its bits. Two Matrix vectors no longer give 0, and a sparse vector with a dense one no longer crashes. A matrix reads its data type from its values, as in mathjs, so a matrix of Complex values no longer reports `number`. Vectors of different length and empty vectors throw the mathjs `RangeError`. A sum of -0 terms is -0, in `dot` and in the fixed-size `vec2Dot`, `vec3Dot`, `mat3Multiply` and `mat3MulVec` kernels. bigints give an exact Fraction, where mathjs gives a number. In core, a typed-function argument that is a 1-D Matrix keeps its shape in the conversion to an Array. The old conversion gave n empty rows. The placeholder DenseMatrix to SparseMatrix conversion is gone. New core export: `pairwiseDotChecked`.
- **The typed `mean`, `variance` and `std` keep exact types (#1039).** They cast each value to a number, so Fraction, BigNumber, bigint and Complex data lost its exact value. Exact data now goes to the exact path; number data stays on the number kernel with the same bits. Complex variance is the real mean of |z - mean|², as in NumPy. Numeric strings convert as in `sum` (`mean(['1','2'])` is 1.5). An exact sparse matrix along a dimension no longer comes back empty. A 1-D `sparse([1,2,4])` has size [3,1] as in mathjs, and 3-D number data reduces along a dimension instead of throwing. Along a dimension, exact data comes back as a plain array, the container of the number path. An options object still needs number data. New core export: `sumSquaredDeviationsChecked`.
- **The typed `min` and `max` keep exact types and follow mathjs (#1039).** They cast each value to a number. So a Fraction or BigNumber result lost its exact value, a Complex value went by its magnitude, and a nested array or a Matrix gave NaN. Now an array of numbers, at any depth, stays in the number loop, and other data uses the exact factory functions. A dimension argument works. Two arguments of different types return the winning argument itself: `max(1, fraction(1, 3))` is the number 1 and `min(1n, 2)` is `1n`. Equal values keep the first one, so `min([0, -0])` is 0. A NaN makes the result NaN, also next to a Fraction, where the factory `min` and `max` threw. An empty array still gives Infinity or -Infinity. On 1e6 numbers the new loop takes the same time as the old one.
- **A string argument converts to a number first (#1039).** The conversion list of the core `mathTyped` put `string` to `Complex` first. So typed-function sent a string to a `Complex` signature when one existed: `larger('3', '2')`, `compare('3', '2')` and `max(['3', '12'])` threw "no ordering relation is defined for complex numbers". The string conversions now come in the mathjs order: number, BigNumber, bigint, Fraction, Complex. The string to number conversion also reads the whole string with `Number()`, as mathjs does. Before, `parseFloat` read `'3abc'` as 3. Now `'3abc'` throws, and `'0x1F'` gives 31.
- **The typed `sum` keeps exact types and sums nested data (#1039).** `sum` of a Complex, BigNumber or Fraction array, or of a mixed array, cast each value to a number. So a Fraction sum lost its exact ratio, a BigNumber sum lost its digits, and a Complex sum lost its imaginary part. `sum` of a nested array concatenated its rows as strings (`'001,23,4.5'`), and `sum` along a dimension was missing. Number data still runs in the pairwise kernel. A nested number array or a 2-d Matrix gives the same bits as its flat form. Such data no longer loses accuracy (relative error 2.9e-16, where a naive nested sum gives 1.3e-11 on a 1000x1000 grid). Other data uses the exact factory `sum`, which follows mathjs. `pairwiseSumChecked` (core) is `pairwiseSum` with a number check in its leaf loop, so the typed `sum` makes no separate pass over the data. `pairwiseSumChecked` returns `undefined` for an element that is not a number.
- **More functions accept a value of a second copy of core (#1033).** These sites tested with `instanceof` and now use the brand tests: `zpk2sos` read a Complex root as its magnitude and gave a wrong denominator; `compareNatural` ordered a Complex, Fraction or BigNumber of another copy by type name; `format` dropped the digits of a BigNumber; the `bignumber` helper of the factory scope rounded a BigNumber to a number; the `sum` dummy-index guard missed the imaginary unit; `validateDimensionVector` rejected Fractions; the compat `complex`, `fraction` and `bignumber` shims wrapped the value again; and `Unit#toString` printed a Fraction value as a decimal. `compareNatural` also compares two BigNumbers, two Fractions or two bigints exactly: a cast to number made values that differ past 2^53 compare as equal. `registerNativeTypes` no longer carries the `isComplex`, `isFraction` and `isBigNumber` branches, because the class modules set those markers.
- **A value from a second copy of core works in typed dispatch (#1033).** `isComplex`, `isFraction`, `isBigNumber` and `isDual` used `instanceof`, so a `Complex`, `Fraction`, `BigNumber` or `Dual` from another copy of `@danielsimonjr/mathts-core` failed typed dispatch (`add: unexpected type`), and `Complex#add` computed a wrong value from it. Each class now carries a read-only, non-enumerable `Symbol.for` brand on its prototype. The four type tests check `instanceof` first and the brand second, so they accept a value of another copy and still reject a mathjs object. `Complex`, `Fraction` and `BigNumber` also carry the mathjs marker (`isComplex`, `isFraction`, `isBigNumber`), so `core/src/is.ts`, which follows the mathjs convention, recognises them. The guard of typed `add` and `multiply`, the scalar arithmetic of core, and the operand checks of the `Complex`, `Fraction` and `BigNumber` methods use the type tests.
- **Tests:** every package `vitest.config.ts` now excludes `*.browser.test.ts`, as the root and functions configs do. The Node vitest step collected the matrix and gpu browser files and skipped their tests without any gate.
- **matrix GPU:** `SyncManager.downloadDoubleBuffered` mapped its whole staging buffer, which is rounded up to a power of two and reused, so a 6144-byte read returned 2048 floats, part of them stale. It now maps and reads only the requested bytes. `GPUBackend.scale` has a test that fails without its readback fix, the browser suite covers add and scale at 33x47, and a define sentinel proves that the CI gate constant reaches the browser.
- **matrix GPU:** `transpose`, `scale` and `SyncManager.batchTransfer` returned extra elements, or threw, when a result did not fill its pooled buffer. The buffer pool rounds each buffer up to a power of two, and the readback read the whole buffer. A readback now reads only the bytes of the result. The browser suite found this when it first ran the transpose test on a 32x48 matrix.
- **The GPU operations suite runs in the browser and fails in CI without an adapter.** Four tests sat in a `describe.skip` block in `matrix/tests/gpu/operations.test.ts`, so they never ran. They now live in `matrix/tests/gpu/operations.browser.test.ts`, which the browser config collects. Inputs come from a seeded mulberry32 generator, and results compare under a relative tolerance. With no WebGPU adapter, the suite skips locally; in CI (`CI` set) it fails. The `test` and `test:coverage` scripts of `matrix` ignore `*.browser.test.ts`, and the `@danielsimonjr/mathts-matrix` skip budget is 0.
- **functions tests:** the Node vitest run no longer collects the 8 `*.browser.test.ts` files. These files ran under Node and skipped 53 tests. The Browser job runs them. The functions skip baseline is now 0.
- **The perf-gate self-test sizes its injected slowdown from the measured ratio.** It used a fixed 12x for `median-vs-sort`. After the flat median kernel, median runs so far below sort that 12x stayed under the 0.25 limit, and the self-test failed on the release PR. The test now measures the real ratio first and injects 3 x limit / ratio, with `selfTestScale` as the floor.
- **The factory functions accept the public `SparseMatrix` (#949).** The functions that come from the mathjs port read a compressed-column matrix; the public `SparseMatrix` is compressed-row. A probe of the signatures with a `SparseMatrix` argument showed 131 of 196 calls failing with `size is not a function`, `density is not a function` or `Cannot perform operation on Pattern Sparse Matrix and Scalar value`. A function that declares a matrix type now converts a public `SparseMatrix` argument on entry. The return class follows mathjs: two sparse operands give a public `SparseMatrix`; a number added to a sparse operand, and a comparison with a number, give a dense matrix. A boolean result of two sparse operands is a `SparseMatrix` of 1 and 0, because the class stores numbers only. A result with a Complex, BigNumber or Fraction entry is a nested Array. No result is the internal compressed-column class. `add`, `subtract` and `multiply` of two sparse operands return a `SparseMatrix` (`add` returned a dense matrix and `multiply` an Array). `multiply` of a sparse and a dense matrix returns a dense matrix. A signature that refuses a `SparseMatrix` throws an error that names `toDense()`. The public `equal`, `compare`, `larger`, `smaller`, `largerEq` and `smallerEq` accept scalars only and reject every collection; `factory_<name>` takes collections. Three results change class to match mathjs 15: `mod(dense, sparse)`, `mod(scalar, sparse)` and `add(Complex, sparse)` return a dense matrix (each returned a sparse matrix before). A call without a sparse argument costs the same as before.
- **`divide(scalar, matrix)` works in the factory scope (#949).** `factory_divide(2, [[1, 0], [0, 4]])` threw `Class constructor Complex cannot be invoked without 'new'`. The cause was in `pinv`: it called `Complex(1, 1)` without `new`, and the scope built it while `add` and `multiply` were still scalar stubs. `pinv` now uses `new Complex` and is built after `add` and `multiply` are the typed functions.
- **The FFT cores read each twiddle from a table (#947).** `fftCoreFloat64` and the workerpool `fftFrameInPlace` make one `Math.cos` and one `Math.sin` call for each index. They keep the tables of the most recent sizes, up to 32 MiB per thread, and drop the least recently used table first. A table above that cap is built on each call; for 2^22 points the build takes 44 ms against 1,300 ms for the transform. The earlier cores multiplied each twiddle by the step, so the error grew with the index: the round trip at n = 4096 was 640 ULP of the largest sample and is about 4 ULP now. Tests bound the round trip of both copies at 2 log2(n) ULP for n = 1,024, 4,096 and 65,536. The spectrum of a power-of-two length changes in the last bits. A test compares the two copies bit for bit for every power of two from 1 to 2^20.
- **`docs/BENCHMARK_RESULTS.md` shows the public call after `await loadWasm()` (#934).** The row "sin 0.32x at 1e6" timed the AssemblyScript kernel alone. The public `sin` of 1,048,576 values runs on JavaScript in both tiers, because `wasmPolicyAllows` keeps `array_sin_ptr` to 16,384 up to 65,535 values. `tools/benchmark/wasm/gen-benchmark-results.mjs` now writes the band table, the public-call table and the kernel-call table from `docs/benchmarks/wasm-public-call.json`. Its `--check` mode fails when the document differs from the record. The other tables of that document stay typed by hand, and `--check` does not cover them.
- **`median` of a flat `number[]`, `Float32Array` or `Float64Array` makes one copy (#901).** It copies the values into one `Float64Array` and selects the middle value with quickselect. The input is no longer flattened into a second array. The time of `median` of 1,000,000 values is 0.38 to 0.57 of the time on main (`tools/benchmark/ab/cases/ws-r.mjs`, Node 26.13.0).
- **`median` averages the two middle values without overflow (#901).** `median([1.7e308, 1.7e308])` returns `1.7e308`; it returned `Infinity`. The median of two equal zeros keeps the sign of the zero.
- **`parallelStatMedian` selects the middle value and no longer sorts a NaN-free input (#901).** An input with a NaN keeps the sort, which orders NaN last.
- **`fft(number[])` calls the flat kernel for every length from 64 up (#933).** A length that is not a power of two ran the recursive `Complex` path before. It now runs the Bluestein kernel of `fft(Float64Array)`, so both give the same bits. The spectrum of such a length changes in the last bits: lengths 65, 100 and 1000 differ from main, and lengths 64, 128 and 1024 are unchanged. The time at length 1,000 is 0.05 of the time on main.
- **`ComputePool.matmul` runs a product in the calling thread below 7,077,888 multiply-adds (#935).** The threshold counts `aRows * aCols * bCols`, up from 4,096 result elements. The value is 192 x 192 x 192, the smallest square size at which workers took at most 0.90 of the in-process time with 2, 4 and 12 workers on one host (`docs/benchmarks/ws-r-matmul-decision.json`). The measured grid is square. A user `thresholdByOp.matmul` value now counts multiply-adds.
- **The `MathWorkerPool` matrix kernel packs two columns of B (#935).** It reads contiguous rows and keeps the sum order `k = 0 .. n - 1`, so the result is bit-identical to `DenseMatrix.multiply`. A product from 64 x 64 to 224 x 224 takes 0.9 to 1.1 times as long as `DenseMatrix.multiply`; it took 3.0 to 5.7 times. A test compares the bits of both for NaN, Infinity, -0, odd columns and one column.
- **`ComputePool.sin`, `cos`, `tan`, `exp` and `log` run one loop per function in-process (#931).** The loop does not test the function name for each element. `pool.sin` takes 1.06 times as long as `functions.sin`; it took 1.41. The workers run the same loop.
- **New `ComputePool.warmup(count?)` starts the workers before the first parallel call (#903).** The first forced-parallel call of a fresh pool took 77 to 89 ms and takes 60 to 75 ms after `warmup()`. The element-wise operations stay `'never'` by default, because a default pool is cold.
- **`docs/BENCHMARK_RESULTS.md` shows the public call after `await loadWasm()`, written by a script from a recorded measurement (#934).** The row "sin 0.32x at 1e6" timed the AssemblyScript kernel alone against `Math.sin`, and the public `sin` of 1,048,576 values does not reach the kernel: `wasmPolicyAllows` keeps `array_sin_ptr` to 16,384 up to 65,535 values, so both tiers run the JavaScript path there (ratio 0.90 and 1.08 in two runs, which is noise). The tables of the section "Live dispatch" are now `renderPolicy`, `renderPublicCall` and `renderKernelCall` of `tools/benchmark/wasm/gen-benchmark-results.mjs`, between `bench:begin` and `bench:end` markers: the band table comes from `wasmDispatchPolicy()`, the public-call table from the public function called with the module unloaded and loaded in one process (alternating repetitions), and a separate table holds the kernel with the policy overridden. `--measure` writes `docs/benchmarks/wasm-public-call.json` (`--data` and `--doc` write a second run: `wasm-public-call-run2.json`), `--render` writes the document, and `--check` fails when the document differs from its render of the record. `tools/test/gen-benchmark-results.test.mjs` (a CI step) pins the byte-equal render and fails on a measured cell typed by hand, and `functions/tests/benchmark-record.test.ts` ties the recorded bands and the "WASM ran" column to `wasmDispatchPolicy()` and `wasmPolicyAllows`. The hand-typed elementwise table is removed. The other tables of that document (special functions, sort, matrix, FFT, and the summaries) are dated recorded runs and are still typed by hand. `opt-in.bench.ts` takes `--public` (the shipped policy) and `--sizes=`. The two runs measure the kernel faster than JavaScript for `tan` and `exp` at 16,384 to 1,048,576 values (0.34 to 0.57 in the two runs), while `policy.ts` keeps both on JavaScript; the policy is not changed here.
- **`median` selects without a second copy, and `fft(number[])` always runs the flat kernel (#901, #933).** `median` of a flat `number[]`, `Float32Array` or `Float64Array` made a flattened copy and then a second `Float64Array` copy before it selected; it makes one `Float64Array` copy now and selects the middle value with a typed quickselect, and `parallelStatMedian` no longer sorts a NaN-free input. Interleaved A/B against main (`tools/benchmark/ab/cases/ws-r.mjs`, Node 26.13.0, 5 runs): `median` of 1,000,000 values takes 0.38 (sorted `Float64Array`), 0.57 (random `Float64Array`) and 0.40 (random `number[]`) of the time, and 0.46 at 10,000 values. `fft(number[])` called the flat kernel only for a power of two, and a length that is not a power of two ran the recursive `Complex` path: every length from 64 up takes the flat kernel now, so the call makes two split buffers and no interleaved copy, and `fft(number[])` and `fft(Float64Array)` give the same bits. The ratio to main is 0.80 at 65,536, 0.74 at 4,096 and 0.05 at 1,000. `fft(number[])` at 65,536 still takes 2.4 to 2.6 times as long as `fft.js` (`docs/benchmarks/ws-r-kernel-routing-compare.txt`: the kernel computes twiddles by recurrence and has no reusable plan, and boxing the result into `Complex` costs 2.6 of 9.2 ms); `median` of 1,000,000 values takes 1.26 times as long as NumPy, and `lusolve` takes 1.00 (n = 200), 1.12 (n = 500) and 1.50 (n = 1000) times as long as ml-matrix `solve`, in the same record. `svd` is not compared (another workstream owns it).
- **`ComputePool` runs small products in-process, and its matrix and unary kernels match the plain loops (#935, #931, #903).** `pool.matmul` of 256 x 256 took 2.2 times as long as `DenseMatrix.multiply` (4 warm workers): the kernel read B by column with a stride, and the threshold sent a 64 x 64 product to the workers. The kernel (`MathWorkerPool` and its workers) now packs two columns of B and reads contiguous rows with the same sum order, so the result is bit-identical to the plain triple loop: the in-process product takes 0.9 to 1.1 times as long as `DenseMatrix.multiply` (64 x 64 to 224 x 224; it took 3.0 to 5.7 times), and the default call at 256 x 256 takes 0.42 times as long as `DenseMatrix.multiply` (it took 2.24). `DEFAULT_THRESHOLD_BY_OP.matmul` is 36,864 result elements (192 x 192), up from 4,096: the smallest size where `forceParallel` took at most 0.90 of `forceSequential` in every recorded process with 2, 4 and 12 workers, and a test derives the value from `docs/benchmarks/ws-r-matmul-decision.json`. `pool.matmul(256)` stays parallel on a warm pool. The in-process `pool.sin`, `cos`, `tan`, `exp` and `log` run one hoisted loop per function (a `switch` per element before): `pool.sin` takes 1.06 times as long as `functions.sin`, it took 1.41, with one result array and no input copy. `forceParallel` of `sin` on 1,000,000 values takes 0.74 of the in-process time on a warm pool (it took 1.12). New `ComputePool.warmup(count?)` starts the workers before the first parallel call: the first forced-parallel call of a fresh pool took 77 to 89 ms and 60 to 75 ms after this change, and most of it is worker start-up. The element-wise operations stay `'never'` by default: warm workers win from 1,000,000 values (`sin`, `log`) or 4,000,000 values (`cos`, `exp`, `tan`), but a default pool is cold. Records and the script `tools/benchmarks/ws-r-compute-pool.mjs`: `docs/benchmarks/ws-r-*.txt` and `.json`.
- **`svd`, `pinv`, `lowRankApprox`, `normFro` and the `DenseMatrix` primitives `pinv`, `qrPivoted` and `matrixSchur` read a `DenseMatrix` from its storage (#932).** They no longer call `toArray()` first. The SVD kernel copies a `DenseMatrix` once, straight from its storage (views included), into the working copy that a nested input gets, so the extra clone is gone. The rank-deficient fallback (Jacobi) takes a second copy from the same source, as before. `normFro` sums the squares in place and makes no copy. Results are bit-identical to the nested input, and no function writes to the caller's matrix. A test counts every `DenseMatrix` method call and every property read during each function, and fails on the old code. Speed: measured on Node v26, n=500, interleaved, 9 reps per arm, the medians of `svd(DenseMatrix)` and `svd(number[][])` differ by 1-5%, within run-to-run noise. This change makes no speed claim. The conversion costs about 1 ms of about 1.5 s.
- **`evaluate('0.75 inch')` and `unit(0.75, 'inch')` store one exact value; `60 mile/hour` agrees on both paths (#955).** A valueless unit times a number, and a valued unit divided by a valueless unit, took float products on the `evaluate` path, while the constructor rounded the exact product once. Both paths now take the exact route. `evaluate('sin(200 grad)')` changes from -3.216245299353273e-16 to 1.2246467991473532e-16, which is closer to sin(π) = 0. Deviation from mathjs 15: mathjs prints `0.7499999999999999 inch`, MathTS prints `0.75 inch` (compat README).
- **The typed-array chunking helpers and `forEachMultiIndex` are public, and their docs say so (#957).** `chunkTyped`, `chunkPairTyped` and `forEachMultiIndex` stay on the workerpool root export, as the README promises under semver. The `@internal` tags in their JSDoc are removed, and `docs/Architecture/API.md` lists them as public. A root-import test calls each one.
- **`divide(scalar, M)` for a square matrix is `scalar * inv(M)` (#960).** `divide(2, [[1, 2], [3, 4]])` threw a TypeError that named `dotDivide`. It returns `[[-4, 2], [3, -1]]` now, as mathjs does, for number, Unit, Complex, Fraction and BigNumber scalars. A non-square collection throws mathjs's `Matrix must be square (size: [...])`, and a singular matrix throws the error of `inv`. Collection / scalar broadcasting (#911) is unchanged.
- **The ODE step-limit error names the stiff methods as options, and `solveODESystem` counts accepted steps like `solveODE` (WS-A).** An explicit method (`RK23`, `RK45`) that stops at `maxIter` before `tFinal` on a run that rejects many steps said the system "often indicates a stiff system" and named three stiff methods. The message now says "If the system is stiff, try ... `BDF`, `Radau`, `Rosenbrock` or `RODAS`", so it does not claim stiffness and names `RODAS` too. `solveODESystem` (adaptive path) had its own cap: `maxSteps` counted every attempt, rejected or not, and a run that finished in exactly `maxSteps` attempts threw `Maximum number of steps reached`, so the smallest budget that worked was larger than the steps the run took (33 accepted steps of 39 attempts needed `maxSteps: 40`). `maxSteps` is now a budget of accepted steps, as `maxIter` is in `solveODE`: a budget equal to the accepted steps the run needs succeeds, a rejected attempt does not use it, and a zero `maxSteps` takes the default of 100000. A separate attempt cap, the one `solveODE` uses, stops a run that rejects every step. The error names `solveODESystem` and `maxSteps`, and it carries the stiffness hint (the system path now passes the size of the next step). A `NaN` or infinite `y0` or `f(t0, y0)` now throws a `RangeError` at once, and a right-hand side that turns non-finite during the run ends in a `step size underflow` error. Before, such a run ended in the step-count error after 100,000 attempts. A `NaN` step never advances, so with the larger attempt cap it would have run for seconds. The `sol.y` layout (`sol.y[i]` is the state at `sol.t[i]`) is documented in the interface and `functions/README.md`. Tests: `functions/tests/ws-a-api-contracts.test.ts`.
- **`mod(x, 0)` returns `x` on every path (#923).** The typed `mod` kernels for `number`, `bigint`, `Fraction` and `BigNumber` gave `NaN` or threw `Division by zero`, while the factory and mathjs return the dividend. The typed kernels follow the rule now, and so do `evaluate`, `arithmetic` and `create(all)`. `lcm(0, 0)` and `lcm(0n, 0n)` return `0` (they gave `NaN` and a throw). The public `mod` takes an Array or a matrix, as `factory_mod` does, so `mod([10, 20], 0)` is `[10, 20]` on both. It applies the scalar rule to each element, with the element-wise helpers of `add` and `subtract`: a collection and a scalar in either order, or two collections of the same shape, with `bigint`, `Fraction` and `BigNumber` elements and dense and sparse matrices (a matrix operand gives a matrix, sparse if an operand is sparse). Arrays of any depth work (the factory matrix class keeps two dimensions). The operands do not broadcast: arrays of different lengths throw a `RangeError`. Tests: `functions/tests/ws-a-api-contracts.test.ts`.
- **The statistics README awaits the Promise-returning tests (#900).** `chiSquareTest`, `kolmogorovSmirnovTest`, `mannWhitneyTest` and `shapiroWilkTest` return a Promise. The README listed them with the synchronous tests and showed no `await`. The README now says so and shows `await shapiroWilkTest(...)`. The samples in `docs/advanced.md` await them too. `tests/docs/async-samples.test.ts` fails on any fenced sample of any Markdown file that calls a Promise-returning export without `await`. It reads the list of such exports from the built packages (`tools/test/async-exports.mjs`), so a new Promise-returning export needs no edit, and it finds `ns.fn(x)` calls and calls through an import alias. A workspace package without a build is an error that names the package, not a shorter list. A sample in `docs/roadmap/UNIFIED_WEBGPU_PATH.md` that passed an unawaited `gpuAdd` to `gpuMatmul` now awaits it.
- **`welchPSD`, `bartlettPSD`, `stft` and `spectrogram` take a short signal without a frame length, and a frame of any length is exact (#897).** A defaulted frame (`frameLength`, `nperseg`, `windowSize`) is 256 clamped to the signal length, as SciPy clamps `nperseg`, so a 64-sample signal returns a 33-bin spectrum. An explicit `frameLength` or `nperseg` longer than the signal still throws `RangeError`, and so does a frame shorter than 2 or an overlap of at least the frame; an explicit `spectrogram` `windowSize` longer than the signal still returns no frames. A frame that is not a power of two uses an exact-length DFT in `welchPSD`, `bartlettPSD`, `stft` and `istft` (Bluestein, through `fftExactFloat64`): bin `k` is at `k / frameLength`, so the peak of a 100-sample tone at bin 4 is at 0.04, not 0.05, and an `stft` frame has `nperseg` bins, not the next power of two. `istft` reads the frame width from its input, so `istft(stft(x))` reconstructs the signal for any default frame length, and it throws when an explicit `nperseg` disagrees with that width. `stft([])` returns no frames. The cost of a frame that is not a power of two is about 5 times that of its power-of-two neighbour (1e5 samples: 152 ms for a frame of 255, 27 ms for 256). The chirp phase is reduced to one turn before it is evaluated, which cuts the error of an odd-length transform about 28-fold (n = 4093: 1.9e-10 to 6.7e-12 against a direct DFT). The AS kernels `welch_psd_f64` and `bartlett_psd_f64` zero-pad to a power of two, so only a power-of-two frame is sent to them. `spectrogram` threw `Invalid array length` for a one-sample window and never returned for a `hopSize` below 1, which included the default hop of a one-sample window; it works for the first and throws `RangeError` for the second.
- **`Distribution.sample(n)` returns `n` draws (#899).** `normalDist(0, 1).sample(5)` returned one number and ignored the argument. It returns a `Float64Array` of length 5 now, and `sample()` still returns one number. The count form is on all 20 scalar distributions. A second argument throws `TypeError` (use `sampleN(n, { seed })`), and a negative, non-integer or non-finite count throws `RangeError`. So does a count above 2**26 (67,108,864 values, a 512 MiB array): the check runs before the allocation, so `sample(2 ** 31)` fails at once where it used to hang. The README states the count form, the limit and the seeded batch.
- **`cov` and `corrcoef` take `rowvar` (#896).** `corrcoef([[1, 2, 3], [4, 5, 6]], { rowvar: true })` returns the 2×2 matrix of `np.corrcoef`, `[[1, 1], [1, 1]]`. The default layout (observations as rows) is unchanged. `cov(x, y, ddof, { rowvar: true })` throws, because a pair of vectors has no layout (`rowvar: false` is the default and is accepted). Rows of unequal length throw a `RangeError` in both layouts; before, they gave `NaN`. The layout is stated in the JSDoc, in `statistics/README.md` and in `docs/reference/functions.md`.
- **Breaking: `solve` returns a finite list of roots; `solveExact` returns a periodic solution set; the numeric scan runs only with `{ numeric: true, range: [a, b] }` (#884, #719).** `solve('sin(x)=0', 'x')` returned 63 floats from a fixed scan of `[-100, 100]`. It now throws an `Error` that names the new function `solveExact`, because the solutions repeat with a period and no finite list holds them. `solveExact('sin(x)=0', 'x')` returns the plain object `{ roots: ['0', 'pi'], period: '2*pi' }`: the principal roots of one period and the period as text (`null` for a finite set). The object holds only strings and `null`, so it survives `JSON.stringify`, `structuredClone` and a worker boundary. A period on the result array as a non-enumerable property would not: those three drop it. `solveExact` takes an equation `a*F(p*x + q) = b` with `F` one of `sin`, `cos`, `tan`, `exp`, `log`, `sqrt` or `abs`: a special value gives a multiple of `pi` (`sin(x) = 1/2` is `['pi/6', '5*pi/6']`), another value gives a symbolic inverse (`sin(x) = 1/3` is `['asin(1/3)', 'pi - asin(1/3)']`), and the coefficient of `x` and the offset can be fractions of `pi` (`sin(2*pi*x) = 0` is `['0', '1/2']`, period `'1'`; `2*sin(3*x + pi/4) = 1` is `['-pi/36', '7*pi/36']`, period `'2*pi/3'`). The roots are real roots (`sin(x) = 2` is `[]`). No root text holds a rounded digit: a constant with no exact text (`sin(x) = sqrt(2)/3`) throws an `Error` that names the constant, and `solve` no longer prints `asin(0.4714045207910317)` as if it were exact. `solve` still returns finite text roots for `exp`, `log`, `sqrt` and `abs` (`exp(x) = 2` is `['log(2)']`). An identity (`x^2 - x^2`, `0*x`, `x = x`) throws an `Error`; it returned `[]`, the answer for an equation with no root, so `[]` now always means that no root exists. A polynomial of a degree above 1000 throws a `PolynomialDegreeError` (a `RangeError`) that names the limit; before, the message said that no closed form exists. Any other form with no closed form (`sin(x) = x`, `sin(x)^2 = 1/4`, `sinh(x) = 1`, `1/x = 2`) throws an `Error` that names the numeric option; it does not return `[]`. A polynomial of degree 4 or more returns its distinct real roots by Sturm isolation (`realRoots`) over the whole real line, so a root outside the old window `[-1000, 1000]` is found, and a double root is exact for integer coefficients. The scan takes the range from the caller, never looks outside it, finds a root of any size, and drops a sign change at a pole (`tan(x)` at `pi/2`). Several wrong roots had one cause: a tolerance that was absolute or relative to the largest coefficient. The reader of the polynomial dropped the leading `1` of `x^2 - 1e12` as small next to `1e12` and gave `[]` (the true roots are `-1e6` and `1e6`); `polynomialRoot` tests its coefficients against fixed absolute tolerances, so `x^2 - 1e-18` gave `[0]` (true `-1e-9` and `1e-9`); and a snap to the nearest integer turned `x - 1e-10` into `0` and `x - 1.000000001` into `1`. Every tolerance is now relative to the size of the terms that made the value (`functions/src/cas/syntax-tree.ts` and `functions/src/cas/closed-form-roots.ts`), a root snaps to an integer only when that integer is an exact root, and a polynomial of degree 1 or 2 is solved by its own formula. The rounding noise of a sum of constants is zero (`solve('0.1+0.2-0.3+x', 'x')` is `[0]`). A linear or quadratic root keeps full precision (`solve('3*x-1', 'x')` was `[0.3333333333]`; it is `[0.3333333333333333]`). The shape of the equation comes from the syntax tree, not from sample values: `sin(2*pi*x)` is zero at every integer and half-integer, so `solve('sin(2*pi*x)=0')` returned `[]`, `solve('sin(2*pi*x)=x')` returned `[0]`, and the rounding noise of the sampled fit made `solve('x^3-e')` return `NaN`; a polynomial with an irrational coefficient (`pi*x^4 - 1`) is solved at any degree. Why #719 came back: #864 closed #719 after it added only the degree-2 radical branch; its test replayed only that half of the issue, and the `sin(x)=0` half kept the scan. `solve`, `solveExact` and the CAS section of `docs/advanced.md` state the policy; `solveExact`, `PolynomialDegreeError` and the types `ExactSolution`, `SolveOptions` and `SolveResult` are exported.
- **Breaking (output text): one canonical form for a polynomial in CAS output (#887).** `expand('(x+1)^2')` returned `1 + 2*x + 1*x^2`. It now returns `x^2 + 2*x + 1`: descending lexicographic order (the first variable is the most significant) and no unit coefficient, as SymPy prints it. The cause was four polynomial printers with four styles. `polyToString` reversed the order of its input, so a lex-descending `Poly` (from `expand`) printed constant-first and an ascending `Poly` (from `cancel`, `apart`, `together`, the `factor` remainder) printed descending; `toAlgebraString`, `layer3.renderPoly` and `densePolyToStr` each had a copy of the layout. All four now call `renderPolynomial` in `functions/src/cas/render-polynomial.ts`, which sorts the terms itself, so the text no longer depends on the order of the input. The same polynomial now has the same text from `expand`, `casExpand`, `factor` (the cofactor and the remainder), `cancel`, `together`, `apart` and `groebnerBasis`. `collect` printed `x^2 + -3*x + 1` and `minimalPolynomial` printed `10*x^2 - 20` for `sqrt(2)` (the first multiple of the minimal polynomial that its search met) and `x - -3` for `-3`; both now call `renderPolynomial`, and `minimalPolynomial` divides by the content (`x^2 - 2`). `integratePolynomial` lists its terms by descending degree, and `integrate('3*x^2', 'x')` is `x^3` (it was `1*x^3`). The factory `simplify` and `casSimplify` of a polynomial string reach the canonical form through `expand`, so `casSimplify('3+2*x+x^2')` is `x^2 + 2*x + 3`. The rational-function integrators share the printer too; a leading negative term there prints `-x^2 + 1`, not `- x^2 + 1`. The printer never writes a term with a zero coefficient (no `-0*x`), and it throws a `TypeError` for two terms with the same exponent vector. A coefficient that is an exact fraction keeps it: `expand('x/3+1/2')` is `1/3*x + 1/2` (it was `0.333333333333*x + 0.5`), and a polynomial whose fractions all have a finite decimal keeps the decimals (`0.5*x + 0.25`). `expand` keeps a small coefficient (`1e-11*x`); it dropped every coefficient below `1e-10`. It reads the residue of a cancellation as zero when the residue is small next to the terms that made it, also when a later step cancels it again (`x + 1e-5*x - x - 1e-5*x` is `0`). It throws a `PolynomialDegreeError` for a polynomial of a degree above 1000, so `expand('(x^0)^1000000000*x')` and `expand('(x+1)^1000000000')` end at once (the first did not return). `toRadicals` returns `[]` for an expression that is not a polynomial (`toRadicals('sin(x)')` returned invented roots). Reason for the break: code that compares these strings with the old text must change; the value of each result is the same. The like-term combiner of `casSimplify` (`1 + 2*x`) keeps the order of its input on purpose, because it also handles terms that are not polynomial.
- **Breaking (output text): one canonical form for a polynomial in CAS output (#887).** `expand('(x+1)^2')` returned `1 + 2*x + 1*x^2`. It now returns `x^2 + 2*x + 1`: descending lexicographic order (the first variable is the most significant) and no unit coefficient, as SymPy prints it. The cause was four polynomial printers with four styles. `polyToString` reversed the order of its input, so a lex-descending `Poly` (from `expand`) printed constant-first and an ascending `Poly` (from `cancel`, `apart`, `together`, the `factor` remainder) printed descending; `toAlgebraString`, `layer3.renderPoly` and `densePolyToStr` each had a copy of the layout. All four now call `renderPolynomial` in `functions/src/cas/render-polynomial.ts`, which sorts the terms itself, so the text no longer depends on the order of the input. The same polynomial now has the same text from `expand`, `casExpand`, `factor` (the cofactor and the remainder), `cancel`, `together`, `apart` and `groebnerBasis`. `collect` printed `x^2 + -3*x + 1` and `minimalPolynomial` printed `10*x^2 - 20` for `sqrt(2)` (the first multiple of the minimal polynomial that its search met) and `x - -3` for `-3`; both now call `renderPolynomial`, and `minimalPolynomial` divides by the content (`x^2 - 2`). `integratePolynomial` lists its terms by descending degree, and `integrate('3*x^2', 'x')` is `x^3` (it was `1*x^3`). The factory `simplify` and `casSimplify` of a polynomial string reach the canonical form through `expand`, so `casSimplify('3+2*x+x^2')` is `x^2 + 2*x + 3`. The rational-function integrators share the printer too; a leading negative term there prints `-x^2 + 1`, not `- x^2 + 1`. The printer never writes a term with a zero coefficient (no `-0*x`), and it throws a `TypeError` for two terms with the same exponent vector. A coefficient that is an exact fraction keeps it: `expand('x/3+1/2')` is `1/3*x + 1/2` (it was `0.333333333333*x + 0.5`), and a polynomial whose fractions all have a finite decimal keeps the decimals (`0.5*x + 0.25`). `expand` keeps a small coefficient (`1e-11*x`); it dropped every coefficient below `1e-10`. It throws a `PolynomialDegreeError` for a polynomial of a degree above 1000, so `expand('(x^0)^1000000000*x')` and `expand('(x+1)^1000000000')` end at once (the first did not return). `toRadicals` returns `[]` for an expression that is not a polynomial (`toRadicals('sin(x)')` returned invented roots). Reason for the break: code that compares these strings with the old text must change; the value of each result is the same. The like-term combiner of `casSimplify` (`1 + 2*x`) keeps the order of its input on purpose, because it also handles terms that are not polynomial.
- **Breaking: `solve` returns the exact solution set, and the numeric scan runs only with `{ numeric: true, range: [a, b] }` (#884, #719).** `solve('sin(x)=0', 'x')` returned 63 floats from a fixed scan of `[-100, 100]`. It now returns `['0', 'pi']`, the principal roots of one period, and the result has a `period` property (`'2*pi'`): add `k * period` for all roots. An equation `a*F(p*x + q) = b` with `F` one of `sin`, `cos`, `tan`, `exp`, `log`, `sqrt` or `abs` gets exact text roots (`sin(x) = 1/2` is `['pi/6', '5*pi/6']`; `sin(x) = 1/3` is `['asin(1/3)', 'pi - asin(1/3)']`; `exp(x) = 2` is `['log(2)']`). Any other form with no closed form (`sin(x) = x`, `sin(x)^2 = 1/4`, `sinh(x) = 1`, `1/x = 2`) throws an `Error` that names the numeric option; it does not return `[]`, because `[]` means that the equation has no roots. A polynomial of degree 4 or more returns its distinct real roots by Sturm isolation (`realRoots`) over the whole real line, so a root outside the old window `[-1000, 1000]` is found, and a double root is exact for integer coefficients. The scan takes the range from the caller, never looks outside it, and drops a sign change at a pole (`tan(x)` at `pi/2`). The roots are real roots (`sin(x) = 2` is `[]`), and the coefficient of `x` may be a fraction of `pi` (`sin(2*pi*x) = 0` is `['0', '1/2']`, period `'1'`). No root text holds a rounded digit: a constant with no exact text (`sin(x) = sqrt(2)/3`, an offset of `pi/4`) throws, like any form with no closed form, and `solve` no longer prints `asin(0.4714045207910317)` as if it were exact. The old wrong answers had one cause: the polynomial test sampled the integers and half-integers. `sin(2*pi*x)` is zero at every one of them, so `solve('sin(2*pi*x)=0')` returned `[]`, `solve('sin(2*pi*x)=x')` returned `[0]`, and the rounding noise of the sampled fit made `solve('x^3-e')` return `NaN`. A linear or quadratic root was rounded to ten digits (`solve('3*x-1', 'x')` was `[0.3333333333]` and `solve('3*x^2-4*x+1', 'x')` was `[0.3333333333, 1]`); the roots are now `[0.3333333333333333]` and `[0.3333333333333333, 1]`. A polynomial with small coefficients (`1e-10*x - 1e-10`) was read as a constant and gave `[]`; the degree now comes from the size of each coefficient next to the largest one. `solve` now reads the polynomial from the syntax tree (`functions/src/cas/syntax-tree.ts`), so a polynomial with an irrational coefficient (`pi*x^4 - 1`) is solved at any degree. Reason for the break: the old default answered an infinite solution set with an arbitrary finite window of floats, and callers cannot tell that the list is a window. Why #719 came back: #864 closed #719 after it added only the degree-2 radical branch (`x^2 - 2` gives `sqrt(2)`); its test replayed only that half of the issue, and the `sin(x)=0` half, which the issue lists beside it, kept the scan. `solve` and the CAS section of `docs/advanced.md` now state the policy; the types `SolveOptions` and `SolveResult` are exported.
- **Breaking (output text): one canonical form for a polynomial in CAS output (#887).** `expand('(x+1)^2')` returned `1 + 2*x + 1*x^2`. It now returns `x^2 + 2*x + 1`: descending lexicographic order (the first variable is the most significant) and no unit coefficient, as SymPy prints it. The cause was four polynomial printers with four styles. `polyToString` reversed the order of its input, so a lex-descending `Poly` (from `expand`) printed constant-first and an ascending `Poly` (from `cancel`, `apart`, `together`, the `factor` remainder) printed descending; `toAlgebraString`, `layer3.renderPoly` and `densePolyToStr` each had a copy of the layout. All four now call `renderPolynomial` in `functions/src/cas/render-polynomial.ts`, which sorts the terms itself, so the text no longer depends on the order of the input. The same polynomial now has the same text from `expand`, `casExpand`, `factor` (the cofactor and the remainder), `cancel`, `together`, `apart` and `groebnerBasis`. `collect` printed `x^2 + -3*x + 1` and `minimalPolynomial` printed `10*x^2 - 20` for `sqrt(2)` (the first multiple of the minimal polynomial that its search met) and `x - -3` for `-3`; both now call `renderPolynomial`, and `minimalPolynomial` divides by the content (`x^2 - 2`). `integratePolynomial` lists its terms by descending degree. The factory `simplify` and `casSimplify` of a polynomial string reach the canonical form through `expand`, so `casSimplify('3+2*x+x^2')` is `x^2 + 2*x + 3`. The rational-function integrators share the printer too; a leading negative term there prints `-x^2 + 1`, not `- x^2 + 1`. `casSimplify` of a polynomial that has a `^2` term is also canonical, because it calls `expand`. Reason for the break: code that compares these strings with the old text must change; the value of each result is the same. `casSimplify`'s like-term combiner (`1 + 2*x`) keeps the order of its input on purpose, because it also handles terms that are not polynomial.
- **Breaking: `solve` returns the exact solution set, and the numeric scan runs only with `{ numeric: true, range: [a, b] }` (#884, #719).** `solve('sin(x)=0', 'x')` returned 63 floats from a fixed scan of `[-100, 100]`. It now returns `['0', 'pi']`, the principal roots of one period, and the result has a `period` property (`'2*pi'`): add `k * period` for all roots. An equation `a*F(p*x + q) = b` with `F` one of `sin`, `cos`, `tan`, `exp`, `log`, `sqrt` or `abs` gets exact text roots (`sin(x) = 1/2` is `['pi/6', '5*pi/6']`; `sin(x) = 1/3` is `['asin(1/3)', 'pi - asin(1/3)']`; `exp(x) = 2` is `['log(2)']`). Any other form with no closed form (`sin(x) = x`, `sin(x)^2 = 1/4`, `sinh(x) = 1`, `1/x = 2`) throws an `Error` that names the numeric option; it does not return `[]`, because `[]` means that the equation has no roots. A polynomial of degree 4 or more returns its distinct real roots by Sturm isolation (`realRoots`) over the whole real line, so a root outside the old window `[-1000, 1000]` is found, and a double root is exact for integer coefficients. The scan takes the range from the caller, never looks outside it, and drops a sign change at a pole (`tan(x)` at `pi/2`). Reason for the break: the old default answered an infinite solution set with an arbitrary finite window of floats, and callers cannot tell that the list is a window. Why #719 came back: #864 closed #719 after it added only the degree-2 radical branch (`x^2 - 2` gives `sqrt(2)`); its test replayed only that half of the issue, and the `sin(x)=0` half, which the issue lists beside it, kept the scan. `solve` and the CAS section of `docs/advanced.md` now state the policy; the types `SolveOptions` and `SolveResult` are exported.
- **Breaking (output text): one canonical form for a polynomial in CAS output (#887).** `expand('(x+1)^2')` returned `1 + 2*x + 1*x^2`. It now returns `x^2 + 2*x + 1`: descending lexicographic order (the first variable is the most significant) and no unit coefficient, as SymPy prints it. The cause was four polynomial printers with four styles. `polyToString` reversed the order of its input, so a lex-descending `Poly` (from `expand`) printed constant-first and an ascending `Poly` (from `cancel`, `apart`, `together`, the `factor` remainder) printed descending; `toAlgebraString`, `layer3.renderPoly` and `densePolyToStr` each had a copy of the layout. All four now call `renderPolynomial` in `functions/src/cas/render-polynomial.ts`, which sorts the terms itself, so the text no longer depends on the order of the input. The same polynomial now has the same text from `expand`, `casExpand`, `factor` (the cofactor and the remainder), `cancel`, `together`, `apart` and `groebnerBasis`. The rational-function integrators share the printer too; a leading negative term there prints `-x^2 + 1`, not `- x^2 + 1`. `casSimplify` of a polynomial that has a `^2` term is also canonical, because it calls `expand`. Reason for the break: code that compares these strings with the old text must change; the value of each result is the same. `casSimplify`'s like-term combiner (`1 + 2*x`) keeps the order of its input on purpose, because it also handles terms that are not polynomial.
- **`median`, `mode`, `mad` and `parallelFFT` have real return types in the published `.d.ts` (#898, #918).** The factory `typed(name, …)` built these functions, so their declarations returned `unknown`, and a strict consumer had to cast the result. Their public overloads now come from the same generator as `variance` (`gen-public-overloads`). `median` and `mad` of a `number[]`, a `number[][]` (flattened), a `Float64Array` or a `Matrix` return `number`; `median(a, dim)` returns `number | number[]`. `mode` of the same inputs returns `number[] | number`: a list of modes, or `NaN` for an empty input, the same empty-input policy as `median` and `mad`. `parallelFFT` of a `number[]` (a `readonly number[]` too) returns `{ real, imag, originalLength }`, and `parallelFFT` of a `Float64Array` returns a `Promise` of it. The public `Matrix` is the Float64Array-backed `DenseMatrix` or `SparseMatrix` of `@danielsimonjr/mathts-matrix`, which hold numbers only, so its arm returns `number`. A BigNumber or Unit array, a compat matrix (`matrix()` is typed `unknown`) and a mixed argument list reach the `unknown` rest overload of `median`, `mode` and `mad`, so those calls still compile and still return `unknown`. `parallelFFT` has no rest overload: a call with an argument that is not a `readonly number[]` or a `Float64Array` is now a compile error. That includes a 2-D array and a `Matrix`, which gave NaN at run time (a 2×2 `Matrix` gave `NaN` bins), and a `Float32Array`, which threw. The `signal` README sample drops its cast. `tools/test/consumer-typecheck.mjs` gains exact-type cases for each function, so a return that falls back to `unknown` or `any` fails the packed-tarball check, and a `@ts-expect-error` case for the 2-D `parallelFFT` call. `gen-public-overloads` accepts union signature keys, a manifest `fallback` list for the rest signature, a per-export `sigTypes` override (an unused name is an error), aliases that carry a trailing comment or a `;` inside an object type, and `--root`; `functions/tests/gen-public-overloads.test.ts` covers each. The release notes of `mathts-statistics@0.4.15` and `mathts-functions@0.85.0` said that an empty `mode` returns `[]`; it returns `NaN`, and both lines are corrected. `parallelStatMode` keeps `[]` for an empty input (a list of modes, no value, no mode); its doc comment and a test beside the `mode` test state the difference.
- **The public site deploys from CI and carries the API index at `/api/` (#917, #919).** The Site workflow (`.github/workflows/site.yml`) runs after a successful Publish (a call from `publish.yml`) and on `workflow_dispatch`. A dispatch runs only on the default branch, and a push to `main` does not deploy, so the site never shows a version that npm lacks. With `RELEASES_ENABLED` off, run Site by hand from the Actions tab (see CONTRIBUTING.md, Releasing). The build job (read-only token) builds the packages, regenerates `docs/reference` from their `dist` and runs `bun run docs:site`: the function reference plus the API index from `tools/generate-api-index.mjs`. The deploy job runs no repository code. It accepts only `index.html`, `api/index.html` and `functions/<slug>.html` from the artifact (any other file, directory or link fails the run), fails unless the site version equals the `latest` version of the package on npm (bounded retry for registry lag), copies the named files onto `gh-pages`, pushes without force, and then polls the live site until the root shows the version and `/api/` shows the API index title. The site URL and the wait bounds are workflow `env` defaults. Pages stays on the legacy build from `gh-pages`, so no repository setting changes. `release.yml` grants `contents: write` to its Publish call, because a called workflow cannot exceed its caller; the publish job of `publish.yml` keeps `contents: read`. The hero shows the barrel export count, the category count and the package version; the test count is gone, because no step that builds the site runs the tests. One reader, `tools/reference-index.mjs`, derives the export count and the category count (27 named categories; the catch-all group "Other exports (uncategorized)" is not a category) for the site, `README.md` and `docs/getting-started.md`. The sync tool `tools/sync-readme-functions-stats.mjs` writes both documents and `--check` gates them in CI, so the README no longer says 27 where the site said 28, and `docs/getting-started.md` shows its counts again (inline markers) in place of the stale 1,326 and v0.72.0. The repository URL, the npm link and the install command come from `package.json` (`tools/site-config.mjs`), not from literals. The API index links each `docs/api` page to GitHub, because the pages link to repository files that do not resolve on a static host. The generated output is no longer tracked: `docs/landing` is removed, and `bun run docs:site` writes the git-ignored `site/` folder. The landing generator replaces only `index.html` and `functions/` in its output folder. Tests: `tools/test/site-generators.test.mjs` and `tools/test/site-workflow.test.mjs` (Compile job). The second runs the deploy steps in bash against a local bare `gh-pages` repository with stub `npm` and `curl` programs.
- **The full unit oracle runs on demand and every week, and the sample size is in the test log (#956).** `.github/workflows/unit-oracle-full.yml` (`workflow_dispatch` and a Monday schedule, read-only token, pinned actions) runs `core/tests/unit/unit-find-unit.test.ts` and `core/tests/unit/unit-readings-matcher.test.ts` with `UNIT_ORACLE_FULL=1` on Bun and on Node. The bounded run in every CI job prints a `[unit-oracle]` line with the coverage: `_findUnit` checks 5,344 of 47,532 strings (11.2%) and `Unit.readings` checks 750 of 3,000 tokens (25%).
- **The FFT round-trip test compares in ULP, not in fixed digits.** `dogfood-g18-signal-api.test.ts` asserted `toBeCloseTo(x, 15)` (5e-16, below one ULP of 4) on `parallelFFT` then `parallelIFFT`. It failed on every Bun run and passed on Node, because `Math.sin(-pi/4)` is `-0.70710678118654757` in JavaScriptCore (Bun) and `-0.70710678118654746` in V8 (Node), and the twiddle factors inherit that last-bit difference. The bound is now 2 log2(n) ULP of the largest sample, which holds on both runtimes. No other FFT test in the repository asserts 13 or more digits.
- **`add`, `subtract`, `multiply` and `divide` take a scalar and a collection (#911).** `multiply(new Unit(2, 'm'), [1, 2, 3])` threw `Too few arguments`, because `number` was the only scalar with a scalar-by-collection signature, and `add`, `subtract` and `divide` had the same gap for a `Unit`, `Complex`, `Fraction` and `BigNumber`. One helper now builds the signatures for the scalars `Unit`, `Complex`, `Fraction` and `BigNumber` against `Array`, `DenseMatrix` and `SparseMatrix`. `add`, `subtract` and `multiply` accept both operand orders. `divide` accepts the collection first, for every scalar: `divide([1, 2], 2)` is `[0.5, 1]` and `divide([2 m, 4 m], 2)` is `[1 m, 2 m]`. An array gives an array, a `DenseMatrix` gives a `DenseMatrix`, and a `SparseMatrix` stays sparse; a `Unit` scalar fills the zero cells of a sparse matrix with `0 <unit>`, so the cells stay uniform. Each element goes through the scalar operation, so the operand order sets the order of the unit factors (`6 m s` or `6 s m`) and the dimension check of `add` and `subtract` still applies. `divide(scalar, collection)` is a matrix division (`scalar * inv(matrix)`), not a broadcast: mathjs 15.2.0 rejects `divide(2, [1, 2])` with `Matrix must be square`. It throws a `TypeError` that names `dotDivide` in place of the dispatch error. Tests: `functions/tests/scalar-collection-arithmetic.test.ts` and `functions/tests/multiply-scalar-collection.test.ts`.
- **`propagateUncertainty` takes CODATA constants as inputs, and its edge inputs are checked (#910).** An entry of `values` is a number, a `Unit` or a dimensionless constant: `propagateUncertainty(({ m, c }) => m * c * c, { m: electronMass, c: speedOfLight })`. The expression and the callback read the SI magnitude of each entry, and the absolute `.uncertainty` of a constant, converted to SI, is the sigma of that input (`fermiCoupling` is written in `GeV^-2`, so its sigma is scaled). A `sigmas` entry for the same name wins, a `Unit` with no `.uncertainty` adds no variance, and a `Decimal` constant is read as the nearest double. `options.covariance` replaces every constant uncertainty, so a zero on the diagonal for a constant that has one now throws and names the input. A function input starts at the central-difference step `relativeStep * max(|x|, sigma)` (1 when both are 0), then shrinks by 10 while `f` is not finite at `x +- h` until two steps agree on the slope, or grows by 10, up to the scale of the input, while the difference is within 1e6 roundings of `f`. `exp(1e10 * x)` gives the partial `1e10` at `x = 1e-20` and at `x = 0`; the earlier steps gave a partial of 0 and an overflow, and the `1e-30` floor gave about `1e72` for `planckTime`. An input whose partial stays within rounding of 0 is listed in the new optional `flat` field of the result (the function ignores it or is symmetric about it). A positional callback `(m, c) => ...` receives one record, returns NaN and now throws an error that names `({m, c}) => ...`. A non-finite sigma (overflow) throws a `RangeError`; before, an underflowed step gave a NaN partial. The tolerance for a negative variance is `1e-9` of the summed absolute terms of the quadratic form, not an absolute `1e-12`. A `Unit`, an array or `null` passed as `values` throws a `TypeError` that names the expected shape. The call shape is `propagateUncertainty(expr, values, sigmas?, options?)`: the constants go in `values`. Tests: `functions/tests/propagate-uncertainty-constants.test.ts` and `functions/tests/propagate-uncertainty-edges.test.ts`.
- **The default `evaluate` scope reads `G`, `hbar`, `c` and `h` as units; `{ physics: true }` binds the constants (#908, #909).** `evaluate('5 G to T')` is gauss to tesla and `evaluate('1 hbar to Pa')` is hectobar to pascal, so the default scope keeps those readings, and `evaluate('2 c to m/s')` and `GeV/c^2` read `c` as a unit. `evaluate(expr, scope, { physics: true })` and `physicsScope()` bind `G`, `hbar`, `c`, `e0` and `elementaryCharge` to the constants; `h` stays the hour and `e` stays Euler's number. The JSDoc of `evaluate`, the table in `docs/expressions/parsing.md` and the test `tests/integration/issue-908-909-physics-symbols.test.ts` state the two modes.
- **`Unit.value` is the SI magnitude; `toNumeric()` is the number in the shown unit (#921).** `new Unit(180, 'deg').value` is `Math.PI`. An offset unit keeps its zero point out of `value`: `new Unit(0, 'degC').value` is `0`, and `toNumeric('K')` is `273.15`. The README of `@danielsimonjr/mathts-units` named the deprecated `toNumber` (it warns on each call); its samples now use `toNumeric()`, and the JSDoc of `UnitInstance.value`, `toNumber` and `toNumeric` states the contract. Test: `units/tests/value-contract.test.ts` pins the contract and runs the README samples.
- **Unit conversion rounds the exact scale once (#742).** `new Unit(5, 'cm').to('inch')` is the double nearest `250/127`, and it prints `1.968503937007874 inch`; `format({ precision: 14 })` prints `1.9685039370079 inch`. mathjs 15.2.0 prints `1.9685039370078743 inch`, one unit in the last place away, because it divides two rounded doubles (`0.05 / 0.0254`). `docs/migration-guide.md` gives the difference and the snapshot-test advice. Tests: `core/tests/types/unit-exact-definitions.test.ts` and `compat/tests/dogfood-g32b.test.ts`.
- **`Unit._findUnit` no longer scans every unit name on a miss (#956).** A miss read the longest unit name from `UNITS` on each call (42 us for 328 names). The index now keeps that length, and the live pass runs only for a string longer than the longest indexed name plus one. A name that you write straight to `UNITS` is still found. The 577,000 miss calls of the reading oracle drop from 24.5 s to 3.8 s. The two oracle tests, `core/tests/unit/unit-find-unit.test.ts` and `core/tests/unit/unit-readings-matcher.test.ts`, run a fixed seeded sample (about 1 s each) and assert that the sample keeps hits, misses, widened prefix sets, readable tokens and superscript tokens; `UNIT_ORACLE_FULL=1` runs the full corpus.
- **Packed-consumer contract (#886, #888, #890, #893, #905, #912, #914, #916, #930). Breaking: Node 20 no longer works.** Every package declares `engines.node` >=22.12, and CI runs Node 22.x and 24.x. Every `exports` entry has a `default` condition, so `require()` loads the ES build at run time on Node >= 22.12, except `mathts-wasm`, which awaits at the top level and stays import-only. Node 22.11 and earlier report `ERR_REQUIRE_ESM`; use `import()`. TypeScript accepts `require()` of these packages from CommonJS under `moduleResolution: nodenext`; `node16` reports TS1471. #736 closed docs-only. Published `.d.ts` files are self-contained: they name no `workerpool`, DOM, Node or WebGPU global, so `tsc` with `skipLibCheck: false` and no `@types/node` passes. The `mathts-gpu` handle types (`GPUDevice`, `GPUBuffer`, ...) are the WebGPU global types when the consumer has them, and interfaces of the package when it has not. `mathts-workerpool` has a `browser` build, so a compat browser bundle has no Node builtin; its worker file is one classic script, and a browser test runs a worker task through it. Every package README (the files npm publishes) tags each code fence (`node`, `browser`, `example`); the tarball consumer runs `node` fences and type-checks `browser` fences. `functions/evaluate` is not a size saving: its minified bundle is about 1.19 MB, within 1 percent of the barrel, and a three-name import adds under 1 KB. `mathts-expression` (about 256 KB) is the small option. The #707 size claim is withdrawn.
- **Compat output matches mathjs for matrix `toString`, fraction decimals and scalar trig (#889, #891, #892).** Breaking: `Fraction#toString` prints the mathjs decimal form, `1/3` → `0.(3)`, `1/2` → `0.5`, `-1/6` → `-0.1(6)`, and a period longer than 1000 digits keeps `n/d`. The `format` default of a core Fraction is still the ratio (`1/3`), as in mathjs. Breaking: `Matrix#toString` (and the compat bridge matrix, sparse included) prints nested brackets, `[[1, 2], [3, 4]]`, not one `[ ... ]` line per row. Compat `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `sqrt`, `abs`, `exp` and `log` take a number fast path. `create(all)` no longer rebuilds the config-overlay decision on each call, which made scalar `sin` about 12x slower than mathjs (`#889`); the sin ratio gate is in `tools/test/wall-clock-gates.json`.
- **The tokenizer and the variable-name check share one character-class table (#885, #922).** `√2` parses as `sqrt(2)`, so `toString()` is `sqrt(2)` and `toTex()` is `\sqrt{2}`. `√(2)` has the same tree. `∛` is `cbrt` and `∜` is `nthRoot(x, 4)`; the expression package default scope now has `cbrt` and `nthRoot`, so they work without the functions package. The operand of a radical is the operand of unary minus: `√2^2` is `sqrt(2 ^ 2)` and `√x!` is `sqrt(x!)`. A radical is also the right operand of implicit multiplication: `2√3`, `a√b`, `√2√3`. `·`, `⋅`, `×`, `÷` and `−` are the operators `*`, `*`, `*`, `/` and `-`; `×` and `÷` were identifiers before. A Unicode mathematical digit (U+1D7CE to U+1D7FF, such as `𝟙`) is a `SyntaxError` at parse time, so `parse` and `evaluate` agree. mathjs 15.2.0 rejects all of these symbols, so this is a deliberate superset (see the compat README). **Breaking:** `√x` is a `FunctionNode` (`sqrt`), not an `OperatorNode`; a Unicode mathematical digit or a letter named with one is no longer accepted. The test `expression/tests/char-classes.test.ts` checks every code point of the table against the Unicode General_Category.
- **The tokenizer and the variable-name check share one character-class table (#885, #922).** `√2` parses as `sqrt(2)`, so `toString()` is `sqrt(2)` and `toTex()` is `\sqrt{2}`. `√(2)` has the same tree. `∛` is `cbrt` and `∜` is `nthRoot(x, 4)`. `·`, `×`, `÷` and `−` are the operators `*`, `*`, `/` and `-`; `×` and `÷` were identifiers before. A Unicode mathematical digit (U+1D7CE to U+1D7FF, such as `𝟙`) is a `SyntaxError` at parse time, so `parse` and `evaluate` agree. **Breaking:** `√x` is a `FunctionNode` (`sqrt`), not an `OperatorNode`; a Unicode mathematical digit or a letter named with one is no longer accepted. The property test `expression/tests/char-classes.test.ts` checks the table.
- **`eig().repeatedEigenvalues` finds Jordan blocks of size 3 and more (#926).** A Jordan block of size `k` splits by about `eps^(1/k)` under rounding, so the link tolerance of a double eigenvalue missed it. The report now links a cluster of `m` eigenvalues up to `2 * eps^(1/m) * ||A||_F` (`m` capped at 6), screens it by its centred second moment, and accepts it when an orthogonal staircase on `A - mean * I` counts the multiplicity `m`. `S J S^-1` for `J3`, `J4`, `J5`, `J3 + J1`, `J2 + J2`, `J3 + J2` and a complex `J3` gives the correct multiplicity and eigenvector count. Distinct eigenvalues at the same spacing (`diag(1, 1 + 1e-7)`, the `0.9e-6` chain in every order, a normal matrix whose eigenvalues form a ring) give no group. A group is repeated to working precision: a change of about `sqrt(eps) * ||A||_F` makes it one exact eigenvalue, so distinct eigenvalues with almost parallel eigenvectors are reported as defective. The rank test is column-pivoted QR, not an SVD: the first read at n = 200 with 100 double eigenvalues takes about 1.0 s (0.93 to 1.24 s on three fixtures). One SVD of `A - lambda * I` at that size, the earlier test for each group, measures 88 to 492 ms. A group is reported only when `A - mean * I` has a singular value below the rank tolerance. Tests: `matrix/tests/eig-jordan-blocks.test.ts`.
- **`eig` and `eigvals` reject `NaN` and infinite input (#926). Breaking.** They throw `RangeError: eig: matrix has a non-finite entry`, as `lstsq` does. Previously they returned `null` eigenvalues. `eigWasm` and `eigvalsWasm` do the same. Test: `matrix/tests/eig-nonfinite.test.ts`.
- **Decompositions accept a `SparseMatrix` of a second loaded package copy (#927, #949 class).** `eig`, `svd`, `qr`, `cholesky`, `lu`, `lstsq` and `condest` tested a sparse input with `instanceof`. They now call `densifyForSolver`, the one structural test, so its element limit (4096 x 4096 by default) applies to every decomposition input. Test: `matrix/tests/second-copy-sparse-decomposition.test.ts`.
- **Solvers accept a sparse right-hand side (#927).** `lsolve`, `usolve`, `lsolveAll`, `usolveAll` and `lusolve` accept a matrix-package `SparseMatrix` as `b` for an array, `DenseMatrix` or `SparseMatrix` coefficient matrix. Previously they threw `Unexpected type of right-hand side` or `Invalid right-hand side for lusolve`. Test: `functions/tests/sparse-rhs-solve.test.ts`.
- **`Tensor.data` returns the logical values of a view; raw storage is `buffer` (#902).** `data` of a C-contiguous tensor is its backing `Float64Array`. `data` of a strided view (a `slice` with a step, an offset or a negative step) is a new dense copy in row-major order, so `slice(t, [{ step: -1 }]).data` is `[4, 3, 2, 1, 0]`. The parent storage is the new `buffer` field, read with `offset` and `strides`. Binary ops, `scale`, `map`, `neg`, `toNested`, `toDenseMatrix`, `transpose`, reductions, `replaceIndex` and `einsum` read the logical values of a view on either side. `add_`, `mul_` and `fill_` still write through to the parent. `slice` keeps the label of an axis kept at full extent, so `contract` works on a labeled slice. `TapedTensor.fromTensorAsInput` and `DualTensor.fromTensor` copy the logical values of a view. **Breaking for a view:** code that read `view.data` as the raw parent buffer must read `view.buffer`.
- **A `Tensor` op given a `TapedTensor` or `DualTensor` operand throws a clear `TypeError` (#904).** `X.matmul(W)` with a taped `W` threw `other.contiguous is not a function`. It now throws a `TypeError` that names the autograd op to call (`TapedTensor.matmul`) and does not return a tensor without the tape. Every binary op (`add`, `sub`, `mul`, `div`, `add_`, `mul_`, `dot`, `cross`, `tensordot`, `matmul`, `matMul`, `contract`) reads a strided view operand by its logical values.
- **Tensor accepts Float32Array input (#941).** `new Tensor(shape, float32)` copies the values to a new `Float64Array`, so the tensor does not share memory with the source. Other typed arrays and plain arrays still throw a `TypeError`.
- **`createParse(create(all))` keeps the expression sandbox and the instance config.** `createParse(create(all))('import({zz: 1})').compile().evaluate({})` set `math.zz`, while `math.evaluate` rejects `import`. The nodes now see the caller's scope through a live view that hides `EXPRESSION_SCOPE_OMIT`, the one denylist (exported by `@danielsimonjr/mathts-expression`; `functions`' `EVALUATE_SCOPE_OMIT` is the same set). The denylist now also holds the compat members `compileExpr`, `importFactory`, `createInstanceEvaluator`, `runWithConfig`, `expression` and `emit`. A denylisted call throws `Undefined function`. Parse and `ArrayNode` read a function-valued `config` (compat `math.config`) through one `currentConfig` helper, so `number: 'BigNumber'` gives a BigNumber `0.1` and `matrix: 'Array'` gives an Array `[1, 2]`. Test: `tests/integration/issue-924-compat-parse-sandbox.test.ts`.
- **`create(all).typed` has the whole `mathTyped` surface.** It was a bare call wrapper, so `addConversion`, `find`, `convert` and 24 other members of the declared `typeof mathTyped` were `undefined`. The wrapper now inherits them from `mathTyped`, and the public instance type declares that surface. Test: `compat/tests/instance-typed-surface.test.ts`.
- **Packaging tests write no file in the repository and run on Windows.** The G27 `#707` test and `tools/test/browser-bundle-neutral.mjs` rewrote five tracked fixtures under `tools/test/fixtures/` on every run and wrote bundles to a fixed `/tmp` path; they now bundle from esbuild stdin into a `mkdtemp` folder, and the fixtures are gone. The G29 `#789` test and `tools/test/consumer-typecheck-no-node.mjs` (`#697`) run `npm`/`npx` through a shell on Windows (`spawnSync npm ENOENT`). `tools/ensure-js-sourcemaps.mjs` writes a new map and the `sourceMappingURL` comment when a rebuild kept the old `.map`, and Turbo hashes the tool as a global dependency, so a cached build from an older tool is not replayed (`#740` failed on `assembly/build`). CI runs `tools/test/ensure-js-sourcemaps.test.mjs`.
- **Factory defaults: `createParse()` and `createEvaluate()` run with no argument (#883, #924).** The public factories build each dependency that the caller leaves out. `createParse()` returns the default parse. `createEvaluate()` returns an evaluate function with the default parse and the default math scope. The two arguments are independent: the expression resolves its names against `mathScope`, so a parse function built on a custom scope needs that scope as `mathScope`. `createParse(create(all))` builds the AST node constructors on the caller's math scope, so no extra import is needed. `createParserClass`, `createParser`, `createHelpClass`, `createNode` and the AST node constructors default the dependencies that `expression` owns. Caller-supplied values always win. Host-owned runtime functions stay with the caller of a node constructor: `subset`, `size`, `matrix`, `isBounded`, `ResultSet` and the base functions of the `create*Transform` factories. `createParse` takes `subset`, `size` and `matrix` from the caller's scope. Only the default scope gets neutral stand-ins for them, and a caller scope without one fails with a missing-dependency error. `createParse` takes `isBounded` and `ResultSet` from the caller's scope when it has them, and uses built-in versions otherwise. The default `parse('2+3').toTex()` now prints `2+3`; it printed `\infty+\infty`. `createParse` keeps its `isFactory`, `fn`, `dependencies` and `meta` properties, and `createEvaluate` keeps its two-argument type.
- **The string-to-Node converter belongs to `functions` (#937).** `parse('2+3')` no longer throws `There is already a conversion from "string" to "Node"` after `@danielsimonjr/mathts-functions` loads, and `simplify('x + x')` on a string returns `2 * x` in every load order. The shared typed instance holds one converter per type pair, and it must build the node classes of the functions that take a Node. So `createParse` no longer registers a converter, and the default parse no longer registers the `Node` type. `functions` registers its own converter, built on its own parse, with `override`, before it builds `simplify`, `derivative` and the other functions that take a Node. Code that builds typed functions that take a Node on its own typed instance registers the converter itself: `typed.addConversion({ from: 'string', to: 'Node', convert: parse })`.
- **`simplify` and `symbolicEqual` accept nodes from any parse (#937).** `simplify` matched nodes with `instanceof` against its own node classes. A node from another parse, for example `parse` from `@danielsimonjr/mathts-parser`, matched no rule: `simplify(parse('x + x'))` returned `x + x`, and `symbolicEqual(parse('x + x'), parse('2*x'))` returned `false`. `simplify` now tests nodes by their structure, as `utils/is` does elsewhere.
- **Wall-clock perf gates run in one isolated CI step and fail only beyond their noise (dogfood G26 follow-up).** The six gates (sort, median against sort, lusolve, sin, gemm, compat add) leave the vitest suites for `node tools/test/run-wall-clock-gates.mjs`, a step of the `Benchmark baseline` job, with their limits unchanged. A gate fails early only when the lower 99% confidence bound of its median ratio reaches the limit, takes more rounds while the noise is as large as the margin, and at its round cap fails when the median is at or above the limit. A self-test injects a slowdown (`PERF_GATE_CANDIDATE_TIME_SCALE`) and runs an A/A control (`PERF_GATE_AA=1`) on every gate.
- **Perf-gate child processes now run without V8 coverage.** Node re-adds the parent's `NODE_V8_COVERAGE` to a child whose `env` lacks the key, so `tools/test/perf-gate-spawn.mjs` sets it to an empty value (the #938 helper deleted the key, which left the child instrumented).
- **`lusolve` and `DenseMatrix.toArray()` copy less, and `deterministic.test.ts` runs faster.** `toArray()` copies rows from the storage with no per-entry `get()`, and `lusolve` on nested input reads U with one `toFloat64Array()` copy instead of a nested copy. `deterministic.test.ts` compares its 2^20-element `BigUint64Array` results as bytes (11.8 s to 3.8 s).
- **Sparse solvers accept `SparseMatrix` (#927).** `linsolve`, `lsolve`, `lu` and `luSolve` accept a `SparseMatrix` from `@danielsimonjr/mathts-matrix`. The sparse input is densified with `densifyForSolver`, so the answer is the dense answer; `usolve`, `lsolveAll` and `usolveAll` accept it too, and an input above `maxElements` (default 4096 x 4096) throws a `RangeError`. Previously `linsolve` threw `Cannot read properties of undefined (reading 'length')`, `lsolve` threw `m.size is not a function`, and `luSolve` rejected the input. The shared decomposition input also accepts a `SparseMatrix`, so `qr`, `eig`, `svd` and `cholesky` densify it too. `lsolve` is forward substitution on the lower triangle, as before: on a non-triangular matrix it does not solve `A x = b`. Tests: `functions/tests/issue-927-sparse-solve.test.ts`, `linalg/tests/issue-927-lusolve-sparse.test.ts`.
- **Packaging P2: LICENSE, metadata, source maps, sideEffects (dogfood G29, #789, #790, #741, #740, #696, #697).** Every published package copies root MIT `LICENSE` into `files`, sets `homepage` and `bugs.url`, exports `./package.json`, and sets `sideEffects` (`false` on pure re-export packages; `true` where typed registration or factory graphs run at import). tsdown emits shipped `*.js.map` alongside bundle entries. The `@danielsimonjr/workerpool` patch is refreshed for the current 10.2.2 tarball and ships `types/consumer-node-shim.d.ts` so strict consumers do not need `@types/node` for workerpool; `tools/test/consumer-typecheck-no-node.mjs` and `tools/sync-package-packaging.mjs` gate it.
- **Stats SciPy/NumPy leftovers (dogfood G30, #786 #783 #777 #778 #781 #784).** Pearson `pValue` uses a stable Beta upper tail (no hard `0` at |r|→1). `linregress` p uses SciPy’s r-based t with `TINY`. `kendalltau` defaults to the exact small-n distribution when SciPy `auto` would. `quantileSeq` accepts `{ method, sorted }` and NumPy method names (`weibull`, `hazen`, …). `describe` adds `std` and `q25`/`q50`/`q75`. One-sample KS accepts `'norm'`/`'normal'`; two-sample KS default `method` is `auto` (exact when n₁·n₂ ≤ 10000). Heatmap SVG draws a colorbar, axis tick labels, and title like line plots. Tests: `functions/tests/dogfood-g30-stats-scipy-parity.test.ts`, `plot/tests/dogfood-g30-heatmap.test.ts`.
- **Packaging: neutral bundles, evaluate subpath, README stats (dogfood G27, #708, #736, #707, #791, #792).** esbuild `platform: 'neutral'` bundles `@danielsimonjr/mathts-core`, `@danielsimonjr/mathts-matrix`, and `@danielsimonjr/mathts-functions` `/evaluate` without a static Node builtin. `workerpool`'s Node `require`s are indirect so a bundler does not resolve them, and natural sort is in-repo ESM (the npm package has no `module` field). `@danielsimonjr/mathts-functions/evaluate` is the same safe `evaluate` as the package root and minifies smaller. Safe `evaluate` does not resolve `parse`, `typed`, `createUnit`, `resolve`, `simplify`, `derivative`, or the node constructors. READMEs link API docs with GitHub blob URLs. README function counts are generated and checked in CI. MathTS stays ESM-only.
- **Unit dimension errors and non-finite values (dogfood G33, #826, #819).** `add`/`subtract` of incompatible units throw the exported `DimensionMismatchError`. `Unit#add` adds same-dimension units and throws that error otherwise. `new Unit(NaN, 'm')` and other non-finite numbers throw `TypeError: Unit value must be finite`. Tests: `functions/tests/dogfood-g33-unit-api-nits.test.ts`, `core/tests/types/unit-non-finite-constructor.test.ts`.
- **Perf dogfood G26 (#712, #693, #694, #711, #735, #699).** Plain `number[]` `sort` uses a native `Float64Array` sort path; `median` uses quickselect on all-number input. `DenseMatrix.multiply` uses a packed-column dot-product `gemmF64`; `matMul` keeps the zero-skip kernel. Factory `lusolve` on nested arrays routes through matrix `lu`+`luSolve` with the same singular pivot checks. The `array_sin_ptr` WASM band is narrowed to 16_384 ≤ n < 65_536; `docs/BENCHMARK_RESULTS.md` matches. Default `create(all)` instances skip `runWithConfig` when config matches defaults. Matrix README documents JS SVD cost vs `ml-matrix`.
- **mathjs compat surface (dogfood G16, #730–#734, #738).** `create(all)` exposes `math.import`, `math.typed`, and `math.compile` (alias of `compileExpr`) with mathjs import options; `math.matrix` uses the factory bridge so `subset`/`index` work; JSON `reviver` restores `Unit`, `BigNumber`, `Complex`, `Fraction`, `DenseMatrix`, and `SparseMatrix`; the migration guide lists an honest gap table vs mathjs 13–15. Safe `evaluate` still blocks denylisted symbols after `import`. Tests: `compat/tests/dogfood-g16-mathjs-compat-surface.test.ts`, `functions/tests/conversions-parser.test.ts`.
- **Parser and evaluator packages work standalone (dogfood G20, #715, #796).** Default-wired `parse`, `evaluate`, and `compileExpression(expr)` on `@danielsimonjr/mathts-expression` and thin re-exports. `compileExpression('2+3')()` is 5. The default scope is the safe arithmetic sandbox: `parse`, `typed`, `createUnit`, `resolve`, `chain`, `simplify`, `derivative`, and the node constructors are not reachable, including from `map`/`filter` callbacks. Assignment requires `{ unsafe: true }`. Oversized numeric literals throw `Numeric overflow`. Tests: `expression/tests/dogfood-g20-parser-evaluator.test.ts`, `parser/tests/dogfood-715.test.ts`, `evaluator/tests/dogfood-796.test.ts`.
- **`gammaDist` documents rate vs SciPy scale and accepts `{ scale }` (dogfood G35, #772).** Positional second argument stays **rate**; `gammaDist(2, { scale: 2 })` matches SciPy `stats.gamma(a=2, scale=2)`. Test: `functions/tests/gamma-dist-scale-772.test.ts`.
- **ODE step limits, stiffness hints, and `stiffODESolver` args (dogfood G25, #824, #698, #691).** `solveODE` `maxIter` limits **accepted** time steps (default 1e5, because RK45 on the harmonic oscillator over `[0, 100]` at `tol = 1e-10` takes 17086 accepted steps and no rejections). Explicit RK uses a separate attempt cap, and a step that does not advance `t` throws a step-size underflow error. Errors name the method and `maxIter`. The stiffness hint is only for explicit RK that is still rejecting steps with a tiny step size. `stiffODESolver(f, tspan, y0)` matches `solveODE`. A call whose state is not a length-2 pair is still read as the old `(f, y0, tspan)` order. When both arguments are length-2 pairs, the documented order is used. `{ legacyArgumentOrder: true }` keeps `(f, y0, tspan)`. Tests: `functions/tests/dogfood-g25-ode.test.ts`.
- **DenseMatrix construction, scalar multiply, and size cap (dogfood G24, #810, #814, #815).** `zeros`, `ones`, `identity`, `fill`, `random`, `diag`, the constructor, and the matrix-product result preflight `rows×cols` against `DENSE_MATRIX_MAX_ELEMENTS` (1e8) before `Float64Array` construction. Nested arrays must be non-empty, rectangular, and numeric. `new DenseMatrix([[1,2],[3,4]])` infers shape; jagged nested input throws a rectangular `TypeError`. `.multiply(number)` scales like mathjs; non-matrix RHS gets a clear `TypeError`. Tests: `matrix/tests/dogfood-g24-densematrix.test.ts`.
- **Expression lexer, sandbox, and literal overflow (dogfood G22, #720, #809, #808, #793, #725).** Unicode `π` and unary `√` evaluate in the default scope, and a caller scope binding for `π` wins. Oversized numeric literals, including decimals, throw `SyntaxError: Numeric overflow` instead of silent `Infinity`; `1e308` and the identifier `Infinity` stay. Safe `evaluate` does not resolve `parse`, `typed`, `compile`, `import`, `createUnit`, `resolve`, or the other forbidden compiler symbols, including from `map`/`filter` callbacks (those compile against the same stripped namespace). `{ unsafe: true }` still runs assignments and `parse`/`typed`. The expression README imports `parse` from functions and documents the assignment sandbox.
- **Units parse, log units, physics scope, and CODATA uncertainties (dogfood G23, #811, #825, #812, #828, #827).** `Unit.parse` caps string length at 10k. A miss no longer hashes every suffix of a long unknown token. `dB` and `dBW` are power quantities, `dBm` is power referred to 1 mW (`0 dBm` = 1 mW), and `Np` is a field quantity (`1 Np` = `20/ln(10)` dB). `B` stays byte. Units README documents that `.value` is SI and `.toNumber('deg')` returns the display magnitude. `physicsScope` and `{ physics: true }` bind `e0`, `G`, `c`, and `hbar` without overriding Euler `e` (**breaking:** bare `e` is no longer elementary charge in physics mode). CODATA physical constants expose `.uncertainty` / `.unc`, and the value is `0` when CODATA 2022 is exact. Tests: `functions/tests/dogfood-g23-units-physics.test.ts`.
- **Statistics: NaN, `ddof`, and typed arrays (G19 dogfood).** `variance`/`std` accept NumPy `{ ddof }` for any non-negative integer (`NaN` when `ddof >= n`) and still accept `'unbiased'`/`'uncorrected'`/`'biased'`; a string and `ddof` that disagree throw. `mean`/`median`/`variance`/`std` accept `{ skipNaN: true }` or `{ skipna: true }` (NaN omitted, Infinity kept), including along a dimension, with `nanmean`/`nanmedian`/`nanvariance`/`nanstd`. Factory `median`, `mode`, `quantileSeq`, `mad`, and `corr` accept `Float64Array`/`Float32Array`. Variance shifts by the first finite sample, so identical `1e308` values are `0` and a representable overflow is `Infinity`. Empty `mean`/`median`/`mode`/`variance`/`std` return `NaN`.
- **GPU init reports `unavailable` instead of `error` when no adapter is present (G15 / #759, #835).** Node and adapter-less Chromium no longer surface `GPUContext.status === 'error'` after a quiet fallback. `hasWebGPU()` turns false after a failed probe, `isGPUSuitableForMatrixOps()` accepts zero arguments, and `initializeGlobalGPUWithReason()` returns `{ ok, reason }`. A rejected `requestAdapter` or `requestDevice` stays `'error'` with `lastError` set. `gpu/dist/index.js` bundle budget 16332 → 17652 bytes (measured 18082, inside the 512-byte tolerance).
- **FFT / signal API (dogfood G18, #706, #774, #768, #773, #779).** Factory `fft` accepts `Float64Array` via `fft-core-f64`. `@danielsimonjr/mathts-signal` re-exports `fft`/`ifft` as aliases of `parallelFFT`/`parallelIFFT`. `welchPSD` and `bartlettPSD` throw when the signal is shorter than the default or requested `frameLength` instead of returning an empty spectrum (empty input still returns an empty spectrum). `resample(x, num)` uses the SciPy Fourier method; `resample(x, newRate, oldRate)` keeps linear rate interpolation. `windowFunction` accepts SciPy-style `(type, length)` argument order and documents symmetric (`sym=True`) taps. Non-power-of-two factory `fft` and Fourier `resample` use a length-n Bluestein DFT (`fftExactFloat64`), so odd lengths match NumPy `np.fft.fft` and SciPy `signal.resample`. `parallelFFT` documents `{ real, imag, originalLength }` with power-of-two zero-padding. Tests: `functions/tests/dogfood-g18-signal-api.test.ts`, `signal/tests/dogfood-g18-exports.test.ts`.
- **Tensor construction and axis ops (dogfood G14, #795, #750, #749, #748).** `Tensor.fromNested` infers shape from rectangular nested arrays and throws `TypeError` on jagged input. `flip` accepts a single axis number. `stack` defaults `axis` to `0`. The `Tensor` constructor rejects non-`Float64Array` storage at runtime. Tests: `tensor/tests/dogfood-g14.test.ts`.
- **Architecture verification counts follow the shared decomposition normalizer.** `totalTypeScriptFiles` 2347 → 2350, `totalExports` 9075 → 9085, `totalLinesOfCode` 417149 → 417579. `matrix/dist/index.js` bundle budget 191858 → 195380 bytes.
- **Dense decompositions accept the same matrix shapes (G05 dogfood).** `svd`, `svdWasm`, `lu`, `qr` (and `lq`/`rq`/`ql`/`qrPivoted`), `cholesky`, `eig`, and `matrixSchur` share one input normalizer. A `DenseMatrix` is no longer read as an empty array (`{ U: [], S: [], V: [], rank: 0 }` from `svd` / `svdWasm`). Nested `number[][]`, a square row-major `Float64Array` (length 0 is 0×0), and `{ data, rows, cols }` are accepted. A packed descriptor is rejected when it also carries `L`/`U`/`p`/`P`, so it cannot be solved as an LU factor. Ragged and unknown inputs throw `TypeError`. `lusolve` accepts a square `Float64Array` and the same packed descriptor, and still treats `{ L, U, p }` as a decomposition.

### Added

- **`DenseMatrix` from `@danielsimonjr/mathts-linalg` and `lstsq` (#915, #928).** The linalg entry exports `DenseMatrix`, so `import { lu, DenseMatrix } from '@danielsimonjr/mathts-linalg'` works. `lstsq(A, b)` is the column-pivoted Householder QR least-squares solve (minimum-norm for rank-deficient or wide input, vector or matrix `b`), exported from matrix, linalg and functions. The rectangular `lsolve` error names `lstsq`. Tests: `linalg/tests/issue-915-densematrix-export.test.ts`, `functions/tests/issue-928-lstsq.test.ts`, `linalg/tests/issue-928-lstsq-export.test.ts`.
- **`eig` reports defective repeated eigenvalues (#926).** `eig(A).repeatedEigenvalues` lists each eigenvalue that occurs at least twice, with its algebraic multiplicity, its count of independent eigenvectors (the nullity of `A - λI`), and a `defective` flag. The Jordan block `[[2,1,0],[0,2,0],[0,0,3]]` gives λ=2 with 1 independent eigenvector. The identity gives full rank. The field is additive: `values` and `vectors` are unchanged. Test: `matrix/tests/issue-926-eig-defective.test.ts`.
- **Plot live `update` and optional PNG via `@resvg/resvg-wasm` (dogfood G31, #836, #780).** `update` / `plot.update` patch a single-layer line chart in place when the axes, title, and point count are unchanged, and replace the plot SVG inside the same container when the layer type, length, or data range changes. `./render` PNG tries PATH `rsvg-convert` / `resvg`, then a lazy import of optional peer `@resvg/resvg-wasm`. Tests: `plot/tests/plot-update-836.test.ts`, `plot/tests/render-file.test.ts`.
- **Three quaternion conversions close the set (issue 376, part 2).** `quaternionToAxisAngle(q)` returns `{ axis, angle }`: a unit axis and an angle in `[0, π]`. `q` and `−q` give the same result. At the angle `π`, the first non-zero component of the axis is positive. A rotation by the angle `0` has no axis, and the function then returns the axis `[1, 0, 0]`. `quaternionFromRotationMatrix(m)` returns the unit quaternion of a 3×3 rotation matrix that acts on column vectors. The function uses the method of Shepperd, so it does not divide by a small number. The function does not examine the matrix for orthogonality. The function throws when the matrix is not 3×3 or not finite. `quaternionFromEuler([roll, pitch, yaw])` returns the unit quaternion `qz(yaw) · qy(pitch) · qx(roll)`. The function throws when an angle is not finite. Each function is the inverse of a function that the package has: `quaternionFromAxisAngle`, `quaternionToRotationMatrix` and `quaternionToEuler`. Test: `functions/tests/quaternion.test.ts`.
- **The `code-docs` gate runs on the whole repository.** `tools/test/check-code-docs.mjs` runs the check that `.code-docs.json` names on every tracked source file, and CI and `bun run docs:code-check` use it. The check starts in the repository root and receives `.` as its path, so a shell character in the path of the root cannot change the command. A relative `--root` is read from the start folder. A `--root` that is not a directory stops the script with a message that names the path. The tools comments and two unused declaration files changed so that the gate reports 0 MUST issues.
- **`Unit.readingsWithSource` gives the source text of each factor.** `Unit.readings` names each factor by its canonical spelling, so `µmK` gives `um` and `ΩK` gives `ohm`. A consumer that prints a reading cannot get the spelling of the user back. The new function gives the same readings, and each factor also has `source`: the part of the token that the factor reads, with its power. Thus, `µmK` gives `{ name: 'um', power: 1, source: 'µm' }`, then `K` with the source `K`. For each reading, the sources in order make the token again, character for character. The new type is `UnitReadingFactor`. `Unit.readings` is unchanged. Test: `core/tests/unit/unit-readings-source.test.ts`.

### Changed

- **The generated dependency-graph reports leave git (infrastructure).** `bun run docs:deps` writes 19 reports in `docs/Architecture` (`dependency-graph.json`, `file-inventory.json`, `FILE_INVENTORY.md`, `TEST_COVERAGE.md`, `DEPENDENCY_GRAPH.md` and 14 more), and `.gitignore` now names each one, so two pull requests that add a file or an export no longer conflict in them. The pre-commit hook and the new CI step "Dependency graph and file census" run `docs:deps` and `check:duplicates:fast` and stage nothing under `docs/Architecture`. The `check:file-census` hook step and the `docs:deps:format` script are removed: prettier skips a path that `.gitignore` names, so the script changed no byte and cost about 76 s. The six hand-kept architecture documents keep only the claims that do not move with a file, an export or a line (`totalModules`, `runtimeCircularDeps`, `typeOnlyCircularDeps`), and `repo-tools check` still gates them. A link to a generated report is now the file name in text. `query-dependency-graph`, `check:duplicates:fast` and `docs:functions:check` stop with "run `bun run docs:deps` first" when a report is missing, and a new checkout needs `bun run build` and then `bun run docs:deps` before the graph tools work. The CI step "README function stats" runs the unit test of the tool only: the README block states the count of the released version, and `version-packages` rewrites it. `.sync-main.json` lists the conflicts that `sync-main.mjs` resolves. Two CI guards in the new step fail when git tracks a report that `.gitignore` names, and when a hand document claims a file, export or line count. The hook now runs the duplicate gate also when a commit stages only the duplicate baseline or the duplicate allowlist, and `gen-duplicate-baseline.mjs` stops with the `docs:deps` instruction when its report is missing.
- **Tests: `hessenbergForm` scale tests (#1218):** the documented 3x3 example now checks `H[0][0] = 1`, `|H[1][0]| = √65`, reconstruction and orthogonality instead of an entry that the cleanup loop always sets to 0, and the nine zero-matrix cases are one test. The exact-zero check below the subdiagonal stays: it pins the documented cleanup contract and is the only check that fails when the cleanup loop is removed. A new 5x5 case has a first column that is already zero below the subdiagonal: a kernel that stops at that column, where it must only skip the reflector, passed every earlier test and now fails. Seven kernel mutants (skipped reflector, wrong sign, no column scale, short column loop, no cleanup, no right-side update, last reflector not in Q) each fail between 9 and 48 of the 50 tests. The earlier file also failed for each of the seven.
- **Internal: shared power-of-2 scaling code (#1212):** `scaleDense` moved from `matrix/src/backends/WASMBackend.ts` to `matrix/src/operations/common.ts`, and matrix `qr` and `qrPivoted` use it to scale R back; functions `qr` runs its number and Complex paths through one `withPow2Scale` call. A single wrapper for all 11 `withPow2Scale(entryRange(...))` sites made each call site longer than the closure it replaced, so the sites keep their own closures. No result changes: 602 of 607 probe outputs are equal to those of main. The other 5 are `schur` of a NaN input, where the sign bit of a NaN changes between runs of one build.
- **The audit gate skips an advisory only from a reviewed list, and the production tree skips none (#1139).** GHSA-fc5q-39xc-vjpf (picomatch ReDoS) covers `picomatch <= 4.0.7`, the latest release, so `bun audit --audit-level=high` failed on every branch. picomatch reaches only development tools (tsdown, vitest, vite, `@changesets/cli`, lint-staged). `tools/test/bun-audit-retry.mjs` now runs two audits. The full tree skips each advisory in `tools/test/audit-ignore.json`, where each entry names its package, reason, removal condition and issue. The production tree (`--prod`) skips none and reports no vulnerability. A missing or malformed ignore file fails the step. `MATHTS_AUDIT_IGNORE_FILE` selects another file.
- **The Benchmark baseline job compares each pull request with its base commit (#950).** The step builds the base tree and runs `tools/benchmark/ab/run.mjs --slow-only` for median, matmul, qr, lup and lusolve at 128 or 100,000 points, with the slow limit 1.25 (`--slow-limit`). A reading above the limit is repeated, and the decision uses both readings together. Three A/A sessions on equal code reached 1.10 at most for these cases and 1.24 for `sort`, which is not gated; the README of `tools/benchmark/ab` lists them. With a 2x slowdown injected into `median`, the step measured 1.92 and failed; the gemm and median-vs-sort gates passed the same slowdown. A case whose results differ from the base fails, unless `tools/benchmark/ab/allowed-output-changes.json` names the case, the pull request and the reason. An `--only` value that matches no case, and an allow entry that names no known case, fail the run.
- **The quaternion functions live in one module.** The 12 quaternion functions were in two files with two helper sets (`functions/src/geometry-extra.ts` and `functions/src/geometry/geometry-extra.ts`). They are now in `functions/src/geometry/quaternion.ts`, and the module comment is the one definition of the conventions: layout `[w, x, y, z]`, Hamilton product, active rotation `q·[0, v]·q⁻¹`, `quaternionMultiply(a, b)` applies `b` first, the matrix acts on column vectors, Euler angles are ZYX as `[roll, pitch, yaw]`. The exported names and signatures are the same.
- **`Unit.readings` and `Unit.parse` search a glued token in one pass.** The search asked `_findUnit` for each substring again on each path, so a token with many partial readings and no full reading took a time that doubled with each two characters: `KmKmK...j` of 30 characters took 87 ms. The search now marks the unit substrings of the token one time and does not enter a position again when no reading continues from it. The same token takes 0.1 ms, and `Unit.readings` on 25,933 unit tokens takes 460 ms, not 1,390 ms. The readings and their order are the same. Two edge cases change: a prefix table that you replace on a unit applies to the next call (the old search kept the result of an earlier call), and a glued token reads a unit that was written to `UNITS` with no prefix table (the old search threw a `TypeError`).

### Fixed

- **BigNumber public construction (#714, dogfood G11).** `new BigNumber(1)` from `@danielsimonjr/mathts-numbers` or `@danielsimonjr/mathts-core` now forwards to `BigNumber.from` instead of building a broken instance (private constructor erased at runtime). Added `BigNumber.from` and exported `bignumber` from core and numbers. A second constructor argument throws. Tests: `core/tests/types/bignumber-constructor.test.ts`, `numbers/tests/dogfood-g11-bignumber-constructor.test.ts`.
- **`lusolve` throws on singular and non-finite LU factors (issue 688).** Consistent rank-deficient systems no longer return a particular solution with free variables forced to zero in `usolve`. The pivot floor is `1e-15` times the largest absolute entry of the factor (the same cutoff `linsolve` uses on a unit-scale matrix). Numeric systems smaller than 1 are equilibrated first. Direct `usolve` throws on an exact zero pivot even when the right-hand side is zero, and still propagates NaN and ±Infinity. Sparse LU scans CSC columns, so a singular sparse matrix grows a zero pivot. Test: `functions/tests/dogfood-688-lusolve-singular.test.ts`.

- **`studentTTest(x, popmean)` honors SciPy `ttest_1samp` (dogfood G09, #766).** A finite numeric second argument is the hypothesized mean for a one-sample test, not a second sample. `studentTTest([1..10], 5.5)` returns statistic 0, p-value 1, df 9. Invalid second arguments throw instead of returning NaN. Test: `functions/tests/dogfood-g09-student-ttest-popmean.test.ts`.
- **`solvePDE` CFL and `solveParabolicPDE` boundary shape (dogfood G10, #822, #833).** Explicit Euler in `solvePDE` throws `RangeError` when `r = α Δt/Δx²` is outside `[0, 0.5]`; pass `{ allowUnstable: true }` to opt into a finite unstable step. Non-finite `r` still throws. `solveParabolicPDE` rejects bare numbers, Robin, and non-finite boundary/coefficient samples with `TypeError` before or on the first BDF right-hand side instead of hanging. Tests: `functions/tests/dogfood-g10-pde-cfl-bc.test.ts`.

- **Complex promotion on real scalars matches mathjs (dogfood G01, #728, #729).** `create(all).asin`/`acos`/`atan` delegate to `@danielsimonjr/mathts-functions` instead of `Math.*`. Typed `log`, `pow`, `nthRoot`, `acosh`, and `atanh` branch on the input domain before calling `Math.*`: `log(-1)` is `iπ`, `pow(-8, 1/3)` is the principal complex root, `nthRoot(-8, 3)` is `-2`, and `evaluate('log(-1)')` promotes. `log(x, base)` promotes either argument. `log10`, `log2`, `log1p`, `sqrt`, `acsc`, and `asec` use the same domain split, because the typed symbols shadow the factories that already did. `predictable: true` keeps real-only `NaN` behaviour. Positive `pow`/`log`/`sqrt` do not read config. Tests: `functions/tests/dogfood-g01-complex-promotion.test.ts`, `functions/tests/dogfood-g01-complex-promotion-edges.test.ts`, `compat/tests/dogfood-g01-complex-promotion.test.ts`.

- **The quaternion functions accept a quaternion of any finite, non-zero magnitude and give no silent wrong result (issue 376, part 1).** `quaternionRotate` used the conjugate, so a non-unit quaternion scaled the vector by `|q|²`. `quaternionRotate` now rotates by the unit form. `quaternionToRotationMatrix` gave a matrix that was not a rotation for a non-unit quaternion. `quaternionToRotationMatrix` now uses the unit form. The magnitude comes from a scaled length where the sum of squares overflows or underflows. A quaternion with components near `1e200` or `1e-200` gives the same rotation as its unit form. A quaternion that is not finite throws. `quaternionSlerp` normalizes both inputs. `quaternionSlerp` also normalizes the result of its near-parallel branch, because that result was not a unit quaternion. `quaternionToEuler` normalizes its input. At pitch ±90°, `quaternionToEuler` returns roll `0` and the full turn in yaw. The old result did not rebuild the rotation. `quaternionLog` returns `[ln|q|, θ·v/|v|]` for every quaternion with a non-zero vector part. `quaternionLog` returns `[ln|w|, 0, 0, 0]` when the vector part is exactly zero. The old code was correct for a unit quaternion only. `quaternionFromAxisAngle` throws on an axis that is zero or not finite. The old code returned `NaN` components. `quaternionNormalize`, `quaternionInverse`, `quaternionToRotationMatrix`, `quaternionToEuler` and `quaternionLog` throw on the zero quaternion.
- **`workbook` reads the real types of the functions package.** `workbook/src/functions.d.ts` declared `@danielsimonjr/mathts-functions` with one function, from the time when that package emitted no declarations. The package now emits them, and the compiler already resolved the import to them, so the file had no effect. The file is gone. `workbook/src/cli.ts` and two test files import `parse` by name; the cast through the namespace is gone. The built `workbook` output is byte-identical with and without the declaration file.
- **`TEST_COVERAGE.md` stays current with the code.** The tracked report was `repo-tools map` output with no coverage policy applied, and no hook wrote it: `docs:deps` did not pass `--include-tests`. `docs:deps` now passes the flag, formats the report, and `docs:deps:full` is an alias. The pre-commit hook also runs `docs:deps` when `docs/Architecture/coverage-policy.json` is staged. `test-coverage.json` is local output that git does not track: no tool of the repository reads it, and its `generatedAt` is now a date. The report shows 1,273 source files, 848 test files, raw coverage 41.0% and effective coverage 47.2%.
- **Five tool tests pass on Windows.** Three `dist-freshness` tests matched `src/leaf.ts` and `dist/index.js` with a forward slash, and the message carries the path of the operating system. The patterns accept both separators. Two `measurePair` tests timed a 1 ms sleep and a 12 ms sleep, and the Windows timer rounds both to about 15 ms. The thunks now give their time as a value, so the tests read no clock and still fail when a sample goes to the wrong lane.
- **The other typed array signatures of `functions` are synchronous (#384).** Trigonometry (`Float64Array`), bitwise (`Int32Array`), the matrix helpers (`matmul`, `transpose`, `matvec`, `outer`), `matrix-ops`, `trapzF64`, `simpsonF64`, `fft2d`, `spectrogram`, 31 special functions and 8 distributions now return the value, not a `Promise`. The WASM tier stays first. `gaussQuad` and `romberg` are synchronous too; their `workerCount` fan-out moved to the new async `parallelGaussQuad` and `parallelRomberg`, and the synchronous names throw `TypeError` for `workerCount > 1`. A bitwise length mismatch throws `RangeError`. For worker threads, the new export `workerKernel(name, ...params)` gives the kernel source for `computePool.applyKernel`, and `fft2d` and `spectrogram` frames go to `computePool.fftBatch`. Both paths give the synchronous result bit for bit (`functions/tests/worker-kernel-paths.test.ts`). The changeset holds the measured cost of the old worker path. `matmulSequential` (workerpool, parallel) is the one sequential matmul kernel. A non-finite order now gives `NaN` for `besselJ`, `besselY`, `besselK`, `chebyshevT`, `hermiteH`, `laguerreL` and `legendreP`; before, an infinite order never returned.
- **The arithmetic functions are synchronous on `Float64Array` input (#384).** `add`, `subtract`, `multiply` (pair, `Float64Array * number`, `number * Float64Array`), `divide`, `unaryMinus`, `abs`, `sign`, `sqrt`, `square`, `cube`, `cbrt`, `exp`, `log`, `log10`, `log2`, `log1p`, `expm1`, `round`, `floor`, `ceil`, `fix`, `sinh`, `cosh` and `tanh` return a `Float64Array` instead of a `Promise<Float64Array>`. `norm`, `min`, `max` and `dot` return a number instead of a `Promise<number>`. `await` on the result still works, but `.then` on the result does not. The plain-`Array` half of #384 shipped in #387.

  The binary ops throw `RangeError: Dimension mismatch (m != n) in element-wise operation` when the lengths differ. Before, the worker pool rejected the Promise. Variadic `add(a, b, c)` on `Float64Array` now works.

  Fourteen of these ops (`sign`, `cube`, `cbrt`, `log10`, `log2`, `log1p`, `expm1`, `round`, `floor`, `ceil`, `fix`, `sinh`, `cosh`, `tanh`) sent arrays of 50,000 elements or more to worker threads. Measured with `tools/benchmarks/sync-unary-kernels.mjs` (the shipped synchronous function after `loadWasm()` against `computePool.applyKernel`, medians of 9, at 5e4 / 5e5 / 5e6 elements): workers are slower on 8 of them (`sign`, `cube`, `cbrt`, `log10`, `round`, `floor`, `ceil`, `fix`: 0.23x to 0.93x). With the WASM tier loaded, workers reach only 0.39x to 0.48x of the speed of the shipped `log10`. Workers are faster on `log2` (1.36x to 1.64x), `log1p` (1.73x to 1.81x), `expm1` (1.56x to 1.68x), `cosh` (1.09x to 1.27x), `sinh` (1.03x to 1.68x) and `tanh` (1.89x to 2.17x). For those, call `computePool.applyKernel` or `parallelMap` from `@danielsimonjr/mathts-parallel` on large arrays.

  `thresholdByOp` and `thresholdElements` no longer send these typed calls to workers: `dot`, `norm`, `min`, `max` and the 14 unary ops above always run in the calling thread. A length mismatch in `add`, `subtract`, `multiply` or `divide` now throws `RangeError("Dimension mismatch (m != n) in element-wise operation")`, not the worker error `Error("<op>: lengths must match (m vs n)")`; `dot` throws `Error("Vector lengths must match: m vs n")`, as `dot` on plain arrays does. The standalone helpers `matmul`, `transpose`, `matvec` and `outer` in the same file stay async. Tests: `functions/tests/typed-arithmetic-float64-sync.test.ts`, `functions/tests/typed-arithmetic-float64-sync-wasm-tier.test.ts`.

- **A glued power of 0 is not a power, and a superscript plus is a caret plus.** Before this fix, `Unit.parse('1 m0K')` gave `1 K`, because the metre became m^0. `Unit.readings` read `m0K` as `m^0·K`, `mK0` as `m·K^0`, `m00K` as `m^0·K`, and `m01K` as `m·K`. Now a glued digit power starts with 1 to 9, as in the UPT grammar. These tokens give no reading, and `Unit.parse` throws an error that tells you to use a caret. The caret form `m^0` is unchanged. Before this fix, `Unit.parse('1 m⁺²K')` and `Unit.parse('1 m⁺²')` threw `Unexpected "⁺"`. Now an optional `⁺` or `⁻` and a run of superscript digits give the same power as the caret form, in `Unit.parse` and `Unit.readings`. Test: `core/tests/unit/unit-readings.test.ts`.

- **`Unit.readings` reads a caret power and a superscript power inside a glued token (UPT plan task M6 follow-up).** Before this fix, `Unit.readings` read only a digit run as a power, so `m^2K`, `m²K` and `mK^2` gave an empty list. Now a factor can have a caret power: `^`, an optional sign, and one or more digits. Thus, `m^2K` gives `m^2·K`, `mK^2` gives `m·K^2`, and `m^-1K` gives `m^-1·K`. The function changes superscript digits and the superscript minus to a caret power first, in the same way as `Unit.parse`. Thus, `m²K` gives `m^2·K`. A one-factor reading is not in the list: `mK^2` does not give the millikelvin reading. `Unit.parse` already reads these tokens and is unchanged. Against the UPT splitter on 56,166 caret and superscript tokens, 0 tokens differ in each direction (56,141 differed before this fix). On 302,500 tokens with its 26 prefixes, 0 tokens differ. Test: `core/tests/unit/unit-readings.test.ts`.

- **The micro sign is the micro prefix only.** Before this fix, `Unit.parse` and `Unit.readings` changed `µ` (U+00B5) and `μ` (U+03BC) to the letter `u` before the cut. The letter `u` is also the atomic mass unit. Thus, `Unit.readings('µmK')` gave `u·m·K` and `u·mK`, and `Unit.parse('5 µ')` gave 5 u. Now the micro signs stay in the text, and `_findUnit` reads each one only as the prefix `u` before a unit name. `µmK` gives only `um·K`. `Unit.parse('5 µ')` and `Unit.parse('5 Nµ')` throw, and `Unit.parse('1 Nµm')` gives `1 N um`. Factor names keep the `u` spelling (`µAs` gives `uA·s`). `umK` is unchanged. `Unit.isValuelessUnit('µm')` is now true. Against the UPT splitter on 114,073 glued tokens (its 22 prefixes, `µ` and `μ` included), 0 tokens differ in each direction. Test: `core/tests/unit/unit-readings.test.ts`.

- **`Unit.readings` is raw for `ly` and `pc` (UPT plan task M6 follow-up).** `Unit.readings` now reads each factor against the unrestricted prefix set. Thus, `lmpc` gives `l·mpc`, and `Hzpc` gives `H·zpc`. `Unit.parse` keeps the k-and-up prefix rule for `ly` and `pc`: `Unit.parse('mpc')` still throws. The rule has one source: `UNIT_PREFIX_SET_UNRESTRICTED` in `core/src/types/unit/unit-table.ts` maps `SHORT_UP_ONLY` to `SHORT`. Test: `core/tests/unit/unit-readings.test.ts`.

- **`Unit.readings` reads the degree, micro, ohm and angstrom signs (UPT plan task M6 follow-up).** `Unit.readings` now changes the token in the same way as `Unit.parse` before the cut. Thus, `m°R` gives `m·degR`, and `µAs` gives `uA·s`. Before this fix, a token with `°R` gave no reading. Against the UPT splitter on 25,522 glued tokens (105 table symbols), 538 tokens had fewer readings before the fix (400 with `°R`, 138 with a sub-kilo parsec) and 140 after. All 140 remaining tokens are sub-kilo parsec readings (`H·zpc` in `Hzpc`); the entry above removes them. Test: `core/tests/unit/unit-readings.test.ts`.

### Added

- **`Unit.parse` accepts the middle dot as a product (UPT plan task M7).** The middle dot `·` (U+00B7) is a product sign, the same as `*`. `N·m` is `N*m`, and `m^2/(V·s)` is `m^2/(V*s)`. After a solidus, the dot stays in the denominator, so `W/m·K` is `W/(m*K)`. `core/tests/unit/unit-middle-dot.test.ts` locks the behavior.

### Documented

- **`searchScalars` admit is the UPT validate hook (UPT D1).** `docs/reference/scalar-search.md` states that formula strings are not accepted and that the caller supplies `admit`. `functions/tests/upt-d1-admit-contract.test.ts` locks the behavior.
- **Statistics names functions as the distribution owner (UPT D7).** `statistics/README.md` states that every exported name is implemented in `@danielsimonjr/mathts-functions`. `statistics/tests/upt-d7-statistics-owner.test.ts` checks that the re-exported `chiSquaredCDF` and `normalCDF` are the functions bindings.
- **`searchScalars` loss is one objective (UPT D5).** `docs/reference/scalar-search.md` states that the `loss` option is the single objective for the hall and the refit, and that the `invalidRows: 'penalize'` term is not a second loss name. No behavior change.
- **UPT integration gaps plan review.** The plan gives the complete glued-unit splitter (a single unit wins; a token that `_findUnit` does not find is cut into factors; readings with different dimensions are ambiguous), fixes the superscript expander for `m⁻¹`, marks MT-1, MT-4 and MT-8 as minor (breaking, pre-1.0) changes, ships one task per PR, and drops MT-5 (UPT keeps `applyBitScaleOverride`). Spec §4.3 and §5 state the rule: a unit that `_findUnit` resolves wins on either side of a solidus, so `g/mL` and `m/ms` keep parsing.
- **Reference docs, landing site and the 2026-11-04 gap closure recorded (#590, #592).** `docs/reference/functions.md` now carries a curated row for every export (the generated index has no uncategorized bucket); `classes.md`, `constants.md`, `scalar-search.md` and `index.md` were verified against source. `tools/generate-landing-site.mjs` (`bun run docs:landing`) renders the reference into `docs/landing/`, the static function-reference site published at https://danielsimonjr.com/MathTS/ from the `gh-pages` branch. `docs/roadmap/GAP_ANALYSIS_2026-11-04.md` is marked shipped; `ROADMAP.md` carries the "Recently shipped" entry; README, `docs/getting-started.md`, `docs/advanced.md`, `docs/migration-guide.md` and `examples/` (new `examples/scientific-toolkit.ts`) describe the new surface.
- **UPT ↔ MathTS integration gaps (design only).** Spec `docs/superpowers/specs/2026-11-05-upt-integration-gaps-design.md` and plan `docs/superpowers/plans/2026-11-05-upt-integration-gaps.md` map the open gaps from Universal-Physics-Tensor PR #581 (`4ceffef0`): P0 N4; P1 U3, U4, U5, U6, U7, U9, D1, D2; P2 U2, U10, N5, D4, D5, D6, D7; optional policy U8. Closed U1, U12, N1, N2, and N3 stay closed. Challenger pass: U5/U7 copy UPT `units.ts` (bare one-factor vs compound compete; `mmin` is U7, not a silent product); `grammar.admit` is already on npm `functions@0.72.0`; `UNIT_PREFIX_SETS` already exported. No source change in this note.

### Added
- **`Unit.readings` gives the product readings of a glued unit token (UPT plan task M6).** `Unit.readings('mAs')` lists each cut of the token into two or more factors, for example `m·A·s` and `mA·s`. A trailing digit run is an integer power (`m2K` gives `m^2·K`). The list is raw: it does not apply the refused, ambiguous or prefixed-spelling rules of `Unit.parse`, so `mN` also gives `m·N`. The list excludes a prefix repeat (`m·m` for `mm`). UPT uses the list in place of its own splitter. Test: `core/tests/unit/unit-readings.test.ts`.
- **`gcd` has a typed result (UPT plan task M5).** `gcd(number, number)` returns `number`. `gcd(bigint, bigint)` returns `bigint`. `gcd(BigNumber, BigNumber)` returns `BigNumber`. For this reason, a caller does not need a cast or a run-time type check. The new `GcdFunction` type includes these signatures. `lcm` no longer casts the `gcd` result. Test: `functions/tests/gcd-typed-result.test.ts` (compile-time `expectTypeOf`, checked by `tsc -p tsconfig.test.json`).
- **`wilsonInterval`, `newcombePairedInterval` and `cohensKappa` (UPT plan task M4).** `wilsonInterval(successes, n, confidence)` is the Wilson score interval, with exact 0 and 1 bounds at 0 and n successes. `newcombePairedInterval({ a, b, c, d }, confidence)` is the Newcombe (1998) method 10 interval for the paired difference (b - c)/n. `cohensKappa(matrix)` is Cohen's kappa for a square count matrix. Test: `functions/tests/wilson-newcombe-kappa.test.ts` (statsmodels `proportion_confint` and `cohens_kappa`; Newcombe (1998) Table III, method 10).
- **`chiSquaredSF` and `fSF`: direct upper tails (UPT plan task M2).** `chiSquaredSF(x, df)` is Q(df/2, x/2) and `fSF(x, d1, d2)` is I_{d2/(d2+d1·x)}(d2/2, d1/2), each computed in the tail, so a far tail does not round to 0 as `1 - CDF` does. `mcnemar` takes its p-value from `chiSquaredSF`: on `[[50, 0], [200, 50]]` it was 0 and is now 5.69e-45, the statsmodels value. Test: `functions/tests/chi2-f-survival.test.ts` (scipy `chi2.sf` and `f.sf`, statsmodels `mcnemar`).
- **`studentTTwoSidedP` is exported from `@danielsimonjr/mathts-functions` (UPT plan task M1).** The function was defined and used by `linregress` and `ols`, but not exported. It computes the two-sided Student-t p-value directly in the tail as the regularized incomplete beta, so a far tail does not round to 0 as `2 * (1 - studentTCDF(|t|, df))` does. Test: `functions/tests/student-t-two-sided-p-export.test.ts` (scipy values at t = ±2.5, df = 10 and t = 40, df = 3).
- **`rationalNullspace` accepts bigint cells (UPT D4).** A `bigint` matrix cell is exact and becomes `new Fraction(cell, 1n)`. Number and Fraction cells are unchanged. `functions/tests/upt-d4-nullspace-bigint.test.ts` locks the behavior.
- **Caller dimension equality and unit map (UPT D2).** `unitToRationalDimension(unitName, { mapUnit })` takes the seven-axis dimension from the caller, so `bit` works; `searchScalars` `dimensions.equal` replaces exact dimension equality in infer mode, and a `false` result or a throw scores the tree `Infinity`.
- **Unit conversion reports the cycle count (UPT U9).** A unit returned by `to()` has `cycles`: 1 for Hz to rad/s, -1 for rad/s to Hz, 0 on the ordinary path. New and parsed units have `cycles` 0, and `clone()` keeps it. Values and `exactScale` do not change.
- **Ambiguous glued unit tokens throw `AmbiguousUnitError` (UPT U7).** A token with two or more readings of different dimensions now throws `AmbiguousUnitError`, a subclass of `UnitParseError` exported from `@danielsimonjr/mathts-core`. The message names every reading.
- **Glued unit products and Unicode superscripts in `Unit.parse` (UPT U5/U6).** `m2K`, `Vs`, `cm^2/Vs`, `NN`, `K²` and `m⁻¹` parse. A token that names one unit keeps that reading. A prefix glued to a unit name (`mly`, `mpc`, `mAs`) is refused.
- **2026-11-04 gap closure in `functions` (#590): 32 pure-TS modules, each oracle-pinned.** Weighted/robust statistics, effect sizes, nine extra distributions, sign/runs/Mood/G tests, jackknife, Wasserstein/energy/MI distances, `ecdf`; `erfinv`/`erfcinv`/`erfcx`/`dawson`, E1/Eₙ/Shi/Chi, spherical Bessel + Hankel + Bessel zeros, Wigner 3j/6j, Clebsch–Gordan, spherical harmonics, Hurwitz ζ, Dirichlet η, Bernoulli/Euler polynomials; `differentialEvolution`, `simulatedAnnealing` (Nelder–Mead polish), `minimizeConstrained`, Gauss–Hermite/Laguerre/Jacobi/Chebyshev rules, `tanhSinh`, `clenshawCurtis`, `dblquad`/`tplquad`, Fornberg finite-difference coefficients, `ridders`, `fixedPoint`; `modPow`, `sqrtMod`, Legendre symbol, Carmichael, arithmetic functions, integer sequences, Diophantine/Pell/Frobenius/Zeckendorf, HNF/SNF/LLL, Sturm real roots; ten windows, waveforms, `lombScargle`, `tf2ss`/`ss2tf`/`cont2discrete`/`iirNotch`/`tf2zpk`/`sos2tf`, `dtw`, special matrices, `subspaceAngles`/`signm`/`fractionalMatrixPower`/`choleskyUpdate`, geometry predicates, polygon ops, curve utilities. `conv2`, `sinc`, `qrPivoted`, `lq`/`rq`/`ql`, `condest`, `eigvals`, `powerIteration` and `matrixPinv` are surfaced on the barrel. Export count 1090 → 1318 at that merge (1,320 on `main` today, after the SR-9 `unitToRationalDimension` and SR-16 `runScalarSearch` exports).
- **Real-order `besselJ`/`besselY` (#590).** A non-integer order was silently rounded to an integer; the real-order path is now Temme (x < 2) / Steed continued fraction (x ≥ 2) at the reduced order, stable near integer orders, and wired into the worker kernel sources.

### Fixed
- **`searchScalars` tests no longer time out under machine load.** Every test in `functions/tests/scalar-search-parallel.test.ts` scores 10,000 rows per tree; under a CPU hog three tests passed 30 s and failed with "Test timed out in 30000ms". The tests are deterministic (fake in-process pool, seeded rng), so the cause is cost, not a race. The refit test now fits with `restarts: 0`, the simplify test runs 120 evaluations, and the parallel block and the 80-config parsimony test in `scalar-search.test.ts` have a 120 s limit, about 7x the measured idle cost.
- **`rootsLegendre` weights to about 2 ulp (UPT plan task M3).** Three causes, measured against mpmath at 60 digits: the weight used the derivative from before the last Newton step, the double recurrence for P_n and P_{n-1} lost digits, and the node is the root rounded to a double, which moves the weight near ±1. The weight is now evaluated at the final node with the recurrence in double-double (no allocation), and a first-order step corrects it to the exact root. Max relative weight error at n = 16 is 2.2e-16 (8.3e-14 before; the UPT local table is 2.0e-15) and within 1e-15 for every n from 2 to 64. Cost: 0.68 ms against 0.20 ms at n = 64 and 53 µs against 21 µs at n = 16 (median of 5 runs, Bun, this machine). Test: `functions/tests/roots-legendre-accuracy.test.ts` with `fixtures/gauss-legendre-mpmath60.json`.
- **Chi-square and F p-values keep the far tail (UPT plan task M2b).** `kruskalWallis`, `jarqueBera`, `chi2Contingency`, `cochranQ`, `moodMedianTest`, `powerDivergence`, `gTest` and `ljungBox` took `1 - chiSquaredCDF`, and `fTest` took `1 - fCDF` for its upper tail. Below about 1e-16 that difference is 0. Each now calls `chiSquaredSF` or `fSF`, which compute the tail directly; for example `kruskalWallis` on three separated groups of 50 gives 1.73e-29, the scipy value, where it gave 0. Test: `functions/tests/chi2-far-tail-pvalues.test.ts` (scipy and statsmodels far-tail values for all nine functions).
- **`binomialTest` gives p = 1 on an equal split (#625).** The n + 1 log-gamma pmf terms carry rounding error, so their sum is not exactly 1 (0.9999999999998926 at n = 1000; above 1 at other inputs, which the old `min(1, p)` clamp hid). The p-value is now the included mass divided by the computed total, so the common error cancels and a test that includes every outcome returns exactly 1. The clamp is gone because the ratio cannot exceed 1. Test: `functions/tests/binomial-test-equal-split.test.ts` (equal splits at n = 74, 1000, 10000; the mode at p = 0.3; scipy controls at 450 of 1000 and 8 of 20).
- **A one-argument `-` negates in `evaluateScalar`, `compileScalar` and `compileScalarGradient` (#624).** It is `(-1) * x`, the form the parser bridge already emits for `unaryMinus`. Before, the three functions returned the argument unchanged, so a hand-built `-x` at x = 3 gave the value 3 and the gradient 1. A one-argument `+ * /` still returns its argument. `scalarToNode` is unchanged. Tests: `functions/tests/scalar-unary-minus.test.ts`; the old identity pins in `scalar-eval`, `scalar-compile` and `scalar-node-bridge` tests now assert negation.
- **`leastSquares` no longer throws on well-conditioned entries near 1e-9 (UPT N5).** Columns are scaled to unit 2-norm before the normal equations, and the pivot limit is relative (1e-13). `linsolve` keeps its absolute 1e-15 limit. `functions/tests/upt-n5-least-squares.test.ts` locks the behavior.
- **Typed means return numbers on typed arrays.** `sum`, `mean`, `variance` and `std` on `Float64Array` now return a number instead of a Promise, and `Float32Array` is accepted; `await` still works, `.then` does not, and `parallelStat*` stay async.
- **`primitiveRoot` accepted moduli with no primitive root (#590).** 8, 12, 15, … now throw; `n ∈ {2, 4, pᵏ, 2pᵏ}` are accepted with a full order check.
- **Review defects in the new modules (#590).** 20 defects found by independent review and 6 by Copilot were fixed with regression tests: `tanhSinh` reversed limits, `cont2discrete` bilinear C/D, scipy-convention `iirNotch`/`iirPeak`, `subspaceAngles` small-angle accuracy, truncated-normal tails, `ricePDF` overflow, `weightedVariance` ddof, `rootsJacobi` at α+β=−1, `realRoots` hang, `earClipping` orientation, DTW backtracking with infinite costs, Shi/Chi overflow, odd-order `pmean`, O(n log n) `wassersteinDistance`.
- **SR-7 branch merged with `main` (#590); generated Architecture documents refreshed.** The merge conflicted only in generated files under `docs/Architecture`; those were taken from `main` and regenerated with `bun run docs:deps`. OVERVIEW.md `totalLinesOfCode` 398586 -> 399255 and `totalExports` 8939 -> 8940 (API.md, COMPONENTS.md and OVERVIEW.md), because `repo-tools check` fails on those claims until the values move. Two CHANGELOG lines that began with `+- ` now begin with `- `.
- **`searchScalars` opt-in simplify before scoring (SR-7).** `simplify` is `'off' | 'constants' | 'algebraic'` and defaults to `'off'`, so neither simplifier runs and the seed-7 pin is unchanged. `'constants'` runs the existing `simplifyConstants` on each seed and each bred offspring before the grammar check and the score; `'algebraic'` runs the existing `simplifyScalar`. Simplification runs once per seed or offspring, before the refit coin, so the scored tree is the tree whose parameters are fitted. When `simplifyScalar` throws `ScalarBuildError` or `RangeError`, or its result fails the grammar (including `admit`), or row-wise evaluation on positively weighted rows disagrees with the original, the tree keeps its unsimplified shape. Trees from `enumerateScalars` are not simplified. Simplification draws no randomness, but different accepted trees can change mutation outcomes relative to `'off'`; two runs with the same mode and seed still match. Progress event count stays budget-driven. `ScalarSearchResult.simplifyFallbacks` counts fallbacks. No new simplifier, and no speed claim. Tests: `functions/tests/scalar-search.test.ts`, `functions/tests/scalar-search-parallel.test.ts`.
- **`searchScalars` opt-in complexity weights (SR-6).** `complexityWeights` is a `ScalarComplexityWeights` (from `@danielsimonjr/mathts-expression`). The hall of fame, the elitist-truncation complexity tie-break, and adaptive parsimony's complexity key all rank by `scalarComplexity(node, weights)`; omitted weights are `{}`, today's node count, so the seed-7 pin (complexities `1, 5, 7`) is unchanged. Caller weights are normalized once into a frozen plain-data snapshot before the first yield (non-enumerable keys and accessors rejected). Every set weight must be a finite number, and weights that would overflow at `grammar.maxSize` throw `RangeError` before the first yield. Record keys use lowered call names (`ln` → `log`); unknown keys are ignored at scoring. Zero and negative weights are accepted; `Math.round` can merge distinct trees into one hall slot. A weighted run equals itself event by event and equals a parallel run of itself. Tests: `functions/tests/scalar-search.test.ts`, `functions/tests/scalar-search-parallel.test.ts`, `expression/tests/scalar-structure.test.ts`.
- **`searchScalars` opt-in invalid-row policy (SR-5).** `invalidRows` is `'reject' | 'penalize'` and defaults to `'reject'`, today's `+Infinity` on any invalid row. `'penalize'` ranks such a tree as `INVALID_ROW_PENALTY` (`1e8`, exported from `fit-scalar.ts` for the ranker) times each invalid row with positive weight, plus the chosen `loss` on the valid rows; zero-weight rows are omitted. A tree with no valid row reports the penalty times the count of positively weighted rows (uniform weights: `observed.length`). The penalty is absolute, not target-scaled. The ranker adds that sum on top of the valid-row loss; the fitter's reported loss excludes invalid rows and LM squares the frozen invalid residual — not the same objective. Refit acceptance compares both candidates with the ranking function. Under `'penalize'`, refit is still attempted when no row is valid. Omitted, the seed-7 pin is unchanged. Tests: `functions/tests/scalar-search.test.ts`.
- **`searchScalars` shares one residual loss between ranking and refit (SR-3).** `loss` is `'l2' | 'l1' | 'huber'` and defaults to `'l2'`; optional `rowWeights` is a `Float64Array` of finite `>= 0` weights, one per row. The hall and every `fitScalarParameters` refit use that same named loss. `'l2'` with weights omitted is today's sum of squares, including `+Infinity` on any invalid row. A zero weight drops that row. Parameter refit runs only when at least one positive-weight row is valid, so a tree that is invalid on every weighted row no longer aborts the search. `optimizeProbability: 0` still leaves parameters at ones. The seed-7 pin is unchanged when `loss` and `rowWeights` are omitted. Tests: `functions/tests/scalar-search.test.ts`, `functions/tests/fit-scalar-parameters.test.ts`.
- **`searchScalars` opt-in subtree crossover (SR-2).** `crossoverProbability` defaults to `0`: the coin is not drawn, so the island stream and the seed-7 pin stay byte-identical. In `(0, 1]` each offspring draws a coin, then a second tournament parent, and `crossoverSubtrees`; a null or grammar-rejected (`admit` included) child falls through to the existing mutation attempts. The inherited parameter vector is the first parent's. `DEFAULT_MUTATION_WEIGHTS` and `crossoverSubtrees` are unchanged. Tests: `functions/tests/scalar-search.test.ts`.
- **`searchScalars` honors `grammar.admit` on seeds and mutation offspring (SR-1).** When `admit` is set, a seed that fails it is skipped and a mutation that fails it is a failed attempt (the existing 10-attempt budget). `scalarGrammarAccepts` still does not call `admit`. `admit` must be a pure function of the node. When `admit` is omitted the seed-7 pin is unchanged. An always-true `admit` also leaves the seed-7 pin unchanged. Tests: `functions/tests/scalar-search.test.ts`.

### Changed
- **The pre-commit hook checks the public export-name lock.** When a commit changes a package `src/`, `.husky/pre-commit` runs `node tools/test/check-export-lock.mjs` after `docs:functions`, so an export added without `--write` fails the commit and not only CI's Test (22.x) job (the gap that let #628 reach CI red). The check reads the fresh dist that `docs:functions` already needs and takes about 30 s.
- **(UPT U2) `ton`, `tons`, `kton` and `Mton` no longer parse.** Use `shortton` (US short ton, 2000 lb) or `longton` (UK long ton, 2240 lb) for the two tons, and `t` or `tonne` (1000 kg) for the metric tonne. `ton` and `tons` throw `AmbiguousUnitError`.
- **OVERVIEW.md `totalLinesOfCode` 390168 -> 390399; `totalExports` 8496 -> 8497.** SR-7 reviewer fixes (row-wise simplify guard, tests, docs) added lines and one internal test export; `repo-tools check` fails on those claims until the values move.
- **OVERVIEW.md `totalLinesOfCode` 389730 -> 390168.** SR-7 (the `simplify` option, its tests, and its docs) added lines; `repo-tools check` fails on that claim until the value moves.
- **OVERVIEW.md `totalLinesOfCode` 389530 -> 389730.** SR-6 reviewer fixes (weight snapshot normalization, regression tests, docs) added lines; `repo-tools check` fails on that claim until the value moves.
- **OVERVIEW.md `totalLinesOfCode` 389239 -> 389530.** SR-6 (the `complexityWeights` option, its docs, and its tests) added lines; `repo-tools check` fails on that claim until the value moves.
- **OVERVIEW.md `totalLinesOfCode` 389153 -> 389239.** SR-5 reviewer fixes (docs, refit gate, regression tests) added lines; `repo-tools check` failed on that claim until the value moved.
- **Architecture doc counts 388935 -> 389153 lines of code and 8495 -> 8496 exports.** SR-5's option, penalize ranker, tests, and docs added lines; `repo-tools check` failed on those claims (OVERVIEW, API, and COMPONENTS) until the values moved.
- **OVERVIEW.md `totalLinesOfCode` 388580 -> 388614.** SR-3 refit guard and regression test added lines; `repo-tools check` failed on that claim until the value moved.
- **OVERVIEW.md `totalLinesOfCode` 388305 -> 388580.** SR-3's shared ranking/refit loss, tests, and docs added lines; `repo-tools check` failed on that claim (and `totalExports` 8489 -> 8493 in OVERVIEW, API, and COMPONENTS for the shared loss helpers) until the values moved.
- **OVERVIEW.md `totalLinesOfCode` 388223 -> 388305.** Fallthrough tests for an `admit`-rejected or null crossover added lines; `repo-tools check` failed on that one claim until the value moved.
- **OVERVIEW.md `totalLinesOfCode` 388077 -> 388223.** SR-2's crossover option, tests, and docs added lines; `repo-tools check` failed on that one claim until the value moved.
- **OVERVIEW.md `totalLinesOfCode` 387906 -> 388077.** SR-1's search-side `admit` check and its tests added lines; `repo-tools check` failed on that one claim until the value moved.
- **Sprint 2R assembly clone-merge (G0–G5, `f64-buffer.ts`).** `array_min`/`matrix_min`, `array_max`/`matrix_max`, element-wise add/sub/mul/div exports for array, matrix, and interleaved complex buffers share `@inline` `f64Min`/`f64Max`/`f64Add`/`f64Sub`/`f64Mul`/`f64Div`. Wasm export names and semantics unchanged (empty min/max → NaN; complex add/sub remain componentwise f64 over the buffer). Oracle pins in `assembly/tests/f64-buffer-clone.test.mjs`.
- **Remaining clone pairs after Sprint 2R.** `docs/roadmap/CLONES_REMAINING.md` records the 12 exact groups `repo-tools clones` still reports after `4f1d0fc6` (43 units), the 638 remaining near pairs (115 at jStruct ≥ 0.9, 165 at 0.8–0.9), skip reasons pinned to headers or tests, and the counts against the `b24e3ec2` baseline.
- **`functions` near-clone numeric batch 6 (Sprint 2R).** `expfit` / `logfit` / `powerfit` share internal `linearFit` with coordinate mappers (exp keeps `log(abs(y)||1e-15)` and `exp(intercept)`). `chebyshevFit` / `legendreFit` JS paths and the poly WASM fallback share `solveAugmentedNormalEquations` (partial pivot, `1e-14` singular). Struve H/L share `struveSeries` (ratio sign); Kelvin ber/bei share `kelvinSeries` (`term0` / `denom`). Integer `add`/`sub` and 𝔽_p `addP`/`subP` share `zipIntPoly`. Set `_intersect` / `_difference` share `selectById`. `fibonacci` / `lucas` share `fibPair` (`lucas(0)`/`lucas(1)` stay direct). WASM dispatch and error strings per wrapper unchanged.
- **Sprint 2R clone-merge batch 7 (`functions` graph/matrix/CAS/ML).** Centrality `pageRank` / `betweennessCentrality` / `eigenvectorCentrality` share `runCentralityRestarts` (aggregation still uses `aggregateRestartVectors`). Factory `column` / `row` share `slice2d`; sparse `matrixFromColumns` / `matrixFromRows` share `buildSparseCscFromEntries`; factory `fft` / `ifft` share `complexToInterleaved`; CAS `renderCoeffTimes` is one module for `layer3` and `rational-integrate`; `rankNearest` backs `kNearestIndices` and `kdTreeKNN` (negative `k` semantics unchanged). Public names and behavior stay.
- **Sprint 2R clone-merge batch 4 (G12, G24–G25, G28–G32).** `mapSlices` uses core `_switch`; `matrixFromColumns` / `matrixFromRows` share `matrixFromVectorList` and `vectorLength`; factory `max` / `min` share `reduceExtreme`; factory and typed `print` share `fillPrintTemplate`; local `Decimal` max/min share `decimalExtreme`; `ImmutableDenseMatrix` min/max share `_extreme`; `Index` min/max share `_ends`. Public names and behavior unchanged.
- **`ComputePool` clone-merge (Sprint 2R G64–G67, batch 5).** Tensordot contraction walks import workerpool
  `forEachMultiIndex` instead of a local copy. `dot` and `distance` share `gatedBinary` (`pairwiseDot` /
  `scaledDistance` sequential, worker pool methods parallel); thresholds stay `'never'`. `bitAnd` / `bitOr` /
  `bitXor` share `bitwiseBinary`; `leftShift` / `rightArithShift` / `rightLogShift` share `bitwiseShift`
  (scalar vs array split once). Public method names and behavior stay.
- **`functions` WASM bridge clone-merge (Sprint 2R G40–G41, G48–G50).** `chebBasisRow` and
  `legendreBasisRow` are exported from the poly WASM bridge (not the package barrel); the JS
  `chebyshevFit` / `legendreFit` paths call them instead of duplicate recurrences. Shared helpers
  `asReadReturned` and `withAsTyped` back the existing `asReadReturnedF64` / `asReadReturnedI32` and
  `withAsF64` / `withAsI32` wrappers (`heap_reset` unchanged). Sort `argsort_f64` and `rank_f64`
  dispatch share `indexDispatch`. Public names, thresholds, and `policy.ts` are unchanged.
- **Sprint 2R clone batch (expression + autograd):** `RelationalNode` `_toString` / `_toTex` share `renderRelational` (one precedence walk; string joins `' ' + op + ' '`, TeX uses `latexOperators` and `\left(\right)` wraps). `filterTransform` / `forEachTransform` share `prepareTransformArrayAndCallback` for collection and callback compilation (each transform still owns its `filter` / `forEach` call and `createTransformCallback` placement). `TapedTensor.max` / `min` share `scatterArgExtrema` with strict first-wins `better` comparators. Behavior and public names unchanged; oracle tests pin chained relationals, transform predicates, and extrema tie gradients.
- **Sprint 2R clone merge (G17 set):** `setStringSubset` in `expression` is the
  single permissive string-assignment body; `functions` `_setSubstring` delegates
  to it (same pattern as `getStringSubset` / `_getSubstring` in PR #456). The
  `index.isIndex === true` guard and error strings are unchanged.
- **Sprint 2R near-clone batch 3 (`matrix`):** `GPUBackend` `add` / `matmul` / `transpose` share `runShader`; `GPUMatrixBackend` `addAsync` / `scaleAsync` / `multiplyAsync` share `gpuOrJs` around `shouldUseGPU` and `executeWithFallback`; Schur and SVD share `applyGivensCols` in `matrix/src/operations/givens.ts` (`applyGivensRight` is a thin wrapper). Public names and behavior stay; sync `scale` is unchanged. `runShader` takes a structural host (no `GPUBackend` import, so no type-only cycle) and releases acquired buffers when a write/dispatch/read throws.
- **`functions` and `matrix` WASM loaders share `WasmModuleLoader` on `@danielsimonjr/mathts-core/internal`.** `load`, cached `loadModule`, and `getImports` move to `core/src/wasm-loader.ts`. Each package keeps its `WasmLoader` subclass and the Node/browser arms that call `verifyWasmIntegrity` before compile/instantiate. The class is not on core's `.` entry.
- **Matrix WASM alloc and parallel dense-pair clone-merge (Sprint 2R G54–G56, G59, G60).** `WASMBackend` Float64 pool growth and fresh Int32 headers share `allocHeader` (type ids 5 and 6 stay on that file). `WasmLoader` `allocateAs*` / `makeAs*` share `allocateAs` and `makeAs` (Int32 id 4 unchanged). `parallelMatrixAdd` / `Subtract` / `parallelDotMultiply` / `parallelMatrixDivide` DenseMatrix pairs route through `densePair` with per-op mismatch messages. Pool recycle and stub-heap behavior are unchanged.
- **Matrix backend clone-merge (Sprint 2R G42, G51–G53, G57, G58).** `functions` nested-array
  `transpose` now calls matrix `transposeNestedArray` (`common.transpose`; the typed `transpose`
  stays on DenseMatrix). `ParallelBackend.sumAxis` delegates to `jsBackend` like GPU/WASM;
  `JSBackend.norm` calls `reduction.norm` once (inner loop unchanged). `add` / `subtract` /
  `multiplyElementwise` share `parallelBinary`. `logm` / `sqrtm` share `common.matInv` (singular
  at `1e-15`) and `matrixSqrtNewtonInternal` (150 iters, `1e-14`, `Y0 = I`). Public names and
  behavior stay; `matInv` is not on the barrel.
- **Sprint 2R clone batch 3 (`functions`):** factory `ceil`/`floor` share `snapNumber`/`snapBig`,
  matrix 1/∞ norms share `_matrixNormSum`, geometry/set flatten call core `flatten`, GPU/CPU
  reductions share `reduceNumbers`, and `solveODE`/`solveDDE` share `hermiteCubic`. `snapBig`
  compares with core BigNumber `equals` as well as decimal.js `eq`.

### Fixed
- **Release gate: `scalar-search-parallel` refit test timed out under full-suite load.** The test fits a parameter over 10,000 rows on the caller thread, serial and parallel. It took 13.7 s alone and 56 s with 404 test workers, past the 30 s limit. `maxEvaluations` drops from 72 to 24: 3.4 s alone. The test still crosses the worker row threshold, matches the serial run event by event and fits the parameter to loss below 1e-12.
- **Runtime dependency lock: an in-range internal spec is a release bump, whatever the lock holds.** The rule above accepted only a spec that is exactly `^<current version>`. `changeset version` keeps `^0.70.0` when `functions` moves to `0.70.1`, because the spec is still in range. The next version PR failed with 4 drifts against lock entries that still held `^0.69.0`. A dependency on a workspace package now passes when its new spec is a plain caret range that the package's current version satisfies (`caretSatisfies`). A range above the current version, another major, a 0.x range on another minor, a prerelease, `~`, `>=` and an exact pin still fail. This change regenerates the lock, so the lock matches the tree again (38 internal specs). Tests: `node --test tools/test/check-runtime-deps.test.mjs` (8).
- **The ast and parser builds run on Windows.** Their build scripts appended the type re-export with `printf ... >> dist/index.d.ts`. The Bun shell has no `printf` on native Windows (`command not found: printf`), and the Git Bash `printf` fails with `Bad file descriptor` under Bun, so `bun run build` failed on Windows. `tools/append-re-export-types.mjs` now copies `src/re-export-types.d.ts` and appends the line, once per file, so dev watch reruns add nothing. Tests: `node --test tools/test/append-re-export-types.test.mjs` (3), also a CI step.
- **Runtime dependency lock: release bumps pass, and the CLI runs on Windows.** `tools/test/check-runtime-deps.mjs` failed every version PR: `changeset version` moves each internal dependency to `^<new version>`, and the lock counted all 38 such changes as drift. A dependency on a workspace package whose new spec is exactly `^<its current version>` is now a release bump. Every other add, remove or retarget still fails. The main-module guard used `new URL(argv[1], 'file:')`, which never matches a Windows path, so on Windows the check printed nothing and exited 0. It now uses `pathToFileURL`. Tests: `node --test tools/test/check-runtime-deps.test.mjs` (7).
- **Vitest 5.0.5 stops the temp folder leak and clears three moderate advisories.** The root `package.json` moves
  `vitest`, `@vitest/browser`, `@vitest/browser-playwright` and `@vitest/coverage-v8` from `^5.0.0` to `^5.0.5`, and
  `bun.lock` resolves every workspace to 5.0.5. Vitest 5.0.0, 5.0.1 and 5.0.2 never remove the root temp folder of a
  run: each run left one folder, with the transformed modules in its `ssr/` subfolder, in the system temp directory.
  Measured on this repository: three runs of `tests/integration/scalar-canonical-parity.test.ts` leave three new
  folders with 5.0.0 and none with 5.0.5. `bun audit` reported 4 moderate lines before this change and reports none
  after it. They are three distinct advisories: GHSA-qxg6-89mg-rqv8 and GHSA-xp26-3454-mjgp in `@vitest/mocker`
  (fixed in 5.0.3), and GHSA-p458-7748-mcp3 in `@vitest/browser` and `@vitest/ui` (the server misapplies
  `server.fs.deny`; fixed in 5.0.5). All four packages are DEVELOPMENT dependencies, so no published package
  contains them. `bun run build`, `test`, `test:coverage`, `typecheck` and `tools/test/run-vitest-node.mjs` pass on
  5.0.5 with the same totals as on 5.0.0: `bun run test` gives 6,095 `bun test` passes (4 skipped) and 312 vitest
  files with 5,263 tests, and the Node run gives 639 files with 11,358 tests.
- **A release tag names the commit that holds its version.** `changeset git-tag` names a tag from the versions in the working tree and puts it on HEAD. `release.yml` ran it after the changesets action, whose version script leaves the next versions uncommitted in the working tree. A push that carried a pending changeset therefore tagged the next version on the feature commit and opened its GitHub Release before the version PR merged, and the version commit was never tagged, because its own run found the tag already there. 82 of the 102 tags that the workflow cut were wrong that way, each one release behind in `package.json` (the npm packages were built from the version commits). The tag step now runs first, on the checkout of the pushed commit. `ensure-package-releases.sh` refuses to tag when a `package.json` differs from HEAD, puts each tag it creates on the commit that set its version, and fails before any push when the target of a new tag does not hold the tag's version. Tags that already exist are not touched. `tools/test/ensure-package-releases.test.mjs` runs the real script against throwaway git repos with the pinned changesets CLI, in the Compile & Lint job. The tag step runs first, so a failure in it skips the version PR step of that run, and "Re-run failed jobs" repeats both. If GitHub drops the run for a version commit, the next push tags that version on the version commit but changes no version, so it does not call Publish: run Publish from the Actions tab for that version.
- **The dependency-graph generator lists every directory in code-unit order, so the reports in `docs/Architecture` no longer depend on the file system that ran it.** The reports list modules, sections and files in the order a walk meets them, so they followed the order in which `readdirSync` returns the entries, and the 14 directory walks in `tools/create-dependency-graph/create-dependency-graph.ts` did not sort them. Regenerating one commit with every listing reversed rewrote 9,097 lines of `DEPENDENCY_GRAPH.md` and 9 of the 18 reports; two earlier commits (`f31f5ee`, `61426de`) carry reports in another order than a regeneration gives on a name-ordered file system, and which machine wrote them is not known. `readDirSorted` and `readDirEntriesSorted` sort by UTF-16 code unit with no locale. A new test, `tools/create-dependency-graph/enumeration-order.test.mjs`, runs the generator on a fixture monorepo with every listing reversed and requires byte-equal reports. The reports in this change are the one-time rewrite to the new order, which is case-sensitive: `Parser.ts` now comes before `compiler/` in `expression/src`.
- **`subtract` accepts plain arrays, Dense matrices and Sparse matrices element-wise, as `add` does (#384).** The typed `subtract` in `functions/src/typed/arithmetic.ts` had signatures for numbers, `bigint`, `Complex`, `Fraction`, `BigNumber`, `Unit`, `Dual` and `Float64Array` only, so `subtract([1, 2, 3], [1, 1, 1])` threw an unexpected-type error. It now has the `Array`, `DenseMatrix` and `SparseMatrix` pair signatures, and the array-with-number and matrix-with-number signatures in both orders, that `add` has. They run through `elementwise` and `elementwiseMatrix` with a deferred `subOp` leaf, so the leaves fold through the binary `subtract`, a sparse pair stays sparse with its CSC fields, and a length mismatch throws `RangeError`. There is no variadic form, because subtraction is binary. Nine new tests in `functions/tests/typed-arithmetic-elementwise.test.ts` failed before the change and pass after it. The `Float64Array` signature still returns a `Promise`, as the one of `add` does.
- **`turbo run typecheck` waits for the build of the package it checks, so a cache-missing source edit no longer fails it with TS7016 or TS2307.** `typecheck` declared `^build` only. Each package's `tsc -p tsconfig.test.json` reads its own `dist/` (the tests import the package by name), and `expression`'s also compiles `../functions/src`, which reads the built declarations of `matrix` and `functions`. After an edit that missed the Turbo cache the package's `build` cleaned `dist/` while that `tsc` ran. Four runs on a built tree, one edit each in `matrix`, `functions`, `core` and `expression`, all failed before the change (77, 31, 8 and 3 errors, in `functions#typecheck` twice and `expression#typecheck` twice) and all passed after it. `turbo.json` now gives `typecheck` `["^build", "build"]`, and `expression#typecheck` also waits for `@danielsimonjr/mathts-matrix#build` and `@danielsimonjr/mathts-functions#build`. `tools/test/check-typecheck-graph.mjs` reads the resolved task graph and fails on a missing edge; 6 unit tests, each failure mode with a control. The typecheck graph is 47 tasks, up from 33.
- **The `workerpool` bundle no longer imports `node:module`, so a browser bundler can load the package.** `getCapabilities` reached for `require('os')` when `navigator` is absent. `tsdown` turns a `require` in an ES module into a module-level `createRequire(import.meta.url)` import from `node:module`, which Vite externalizes for the browser, so the WebGPU browser tests failed at import in five suites before any guard ran. The CPU count now comes from `process.getBuiltinModule('os')` (Node 20.16+, 22.3+, Bun) and falls back to 4. `tests/dist-browser-safe.test.ts` reads the built files and fails on a module-level `node:module` import or a `createRequire` call.
- **`esbuild` is a root dev dependency again, so the benchmark runner works after a clean install.** The `tsup` removal dropped the root `overrides.esbuild` pin, and `tsup` was the only package that kept `esbuild` in `bun.lock` (the remaining entry was `vite`'s optional peer). `tools/benchmark/wasm/run-node.mjs` still imports `esbuild`, so a clean `bun install --frozen-lockfile` left no `node_modules/esbuild` and the runner failed with `ERR_MODULE_NOT_FOUND`; `bench:backends:build` fetched an unpinned copy through `bunx`. `package.json` lists `esbuild` `^0.28.1` (the range the override held) in `devDependencies`, and `bun.lock` gains `esbuild@0.28.2` with its platform packages and nothing else. From a clean install and build, `node tools/benchmark/wasm/run-node.mjs sort` and `bun run bench:backends:build` both run, and `bun audit` reports no vulnerabilities (270 packages).
- **`smoke-dist-node.mjs` fails when a package's built `.` entry imports a Node builtin statically.** The scan (`tools/test/dist-node-imports.mjs`, 15 unit tests) follows each non-private package's `.` entry through its static relative imports, skips the Node runtimes (`NODE_RUNTIME_PACKAGES`, now exported from `query-dependency-graph.mjs`, the list that `check:browser-safety` reads), and ignores `import()` and files that the entry does not reach. On the `workerpool` bundle from before the fix it reports `node:module`; on the fixed build all 23 packages pass (47 checks, 0 failed). `check:browser-safety` reads source and could not see the import that `tsdown` added.
- **The two workerpool tests that build `dist/worker.js` when it is missing run the package's own `tsdown`.** They ran `npx tsup ...`, and `npx` stops in this workspace with `EOVERRIDE` (npm 11: "Override for js-yaml@^4.3.2 conflicts with direct dependency"), so the fallback could never build the worker. They call `process.execPath` on `tsdown/run` with `--no-clean`, which keeps the rest of `dist/`.
- **Exact unit scales round correctly at any magnitude and keep A→B single-rounding.** `exactScaleToNumber` uses base-2 integer rounding (fixes mis-rounds above ~1e41 and rounds subnormals on the 2^-1074 grid). Number-valued built-in units keep an exact SI reading so `toNumeric` rounds the A→B ratio once, and use it only while `value` still matches it. `exactScaleToNumber` caches repeated lookups in a memo bounded at 4096 results; `Unit.prototype.exactScale` is memoized per unit list, bringing number conversions back to roughly 1.3–2.2x their pre-0.17.0 time (they were 5–17x). Scale expressions accept parentheses (`a/(b*c)`) and whitespace.

### Documentation
- **OVERVIEW.md `totalLinesOfCode` 354683 -> 354785.** Parenthesis-mode pins and the getStringSubset JSDoc added lines; `repo-tools check` failed on that one claim until the value moved.
- **The Verification tables of the architecture documents carry the current whole-repository parse again.** `totalTypeScriptFiles` 1973 -> 1980, `totalExports` 8003 -> 8043 and `totalLinesOfCode` 345383 -> 348102, in the six documents that record them (`API.md`, `ARCHITECTURE.md`, `COMPONENTS.md`, `DATAFLOW.md`, `OVERVIEW.md`, `WASM_ACCELERATION.md`); the scalar structure toolkit, the Pareto hall of fame and `compileScalar` added source files, exports and lines, and `repo-tools check` failed on those 10 claims until the values moved.
- **The Verification tables of the architecture documents carry the current whole-repository parse again.** `totalTypeScriptFiles` 1971 -> 1973 and `totalLinesOfCode` 344913 -> 345383, in the six documents that record them (`API.md`, `ARCHITECTURE.md`, `COMPONENTS.md`, `DATAFLOW.md`, `OVERVIEW.md`, `WASM_ACCELERATION.md`); the release-tag fix adds two `.mjs` files (`check-new-tag-targets.mjs` and the release script test), and `repo-tools check` failed on those 7 claims until the values moved.
- **The Verification tables of the architecture documents carry the current whole-repository parse again.** `totalTypeScriptFiles` 1961 -> 1971, `totalExports` 7985 -> 8003 and `totalLinesOfCode` 343136 -> 344913, in the six documents that record them (`API.md`, `ARCHITECTURE.md`, `COMPONENTS.md`, `DATAFLOW.md`, `OVERVIEW.md`, `WASM_ACCELERATION.md`); `repo-tools check` failed on those 10 claims at the previous commit and passes now.
- **The `fft-core` header comment starts its second sentence with a capital.** The edit that replaced the `tsup` wording with the shared-chunk wording left a lowercase "the bundler". Comment text only: the JavaScript is unchanged.
- **`evaluate` has its own doc comment, and the `code-docs` gate passes for `functions` and `workerpool`.** The JSDoc of `evaluate` sat above the private helper `assertPhysicsOptions`, so the exported overloads had none and the helper documented parameters it lacks. It moved to the first overload; the helper has its own. The implementation signatures of `evaluate`, `chiSquareTest`, `kolmogorovSmirnovTest`, `mannWhitneyTest` and `shapiroWilkTest` carry a one-line comment, because the gate reads only the comment directly above a declaration. `cumsum` and `ImmutableDenseMatrix.subset` name their unused parameters with the leading underscore in the doc, as in the signature. The browser shim documents `PoolOptions`, `ExecOptions` and `PoolStats`.
- **The Verification tables of the architecture documents carry the current whole-repository parse again.** `totalTypeScriptFiles` 1955 -> 1958, `totalExports` 7979 -> 7980 and `totalLinesOfCode` 342449 -> 342799; `repo-tools check` had failed on those 10 claims at the previous commit.
- **The `NAMED_IRRATIONALS` comment states the independence of π and ln 2 as an assumption.** It said the constants are algebraically independent over Q "(true for π and ln 2)". That is not known; Schanuel's conjecture implies it. The code needs only the assumption: scales with different irrational powers never compare equal or add. Comment only, same line count, no behavior change.
- **The Verification tables of the architecture documents carry the current whole-repository parse.** `totalTypeScriptFiles` 1919 -> 1954, `totalLinesOfCode` 338865 -> 342404 and `totalExports` 7661 -> 7978, in the six documents that record them (`API.md`, `ARCHITECTURE.md`, `COMPONENTS.md`, `DATAFLOW.md`, `OVERVIEW.md`, `WASM_ACCELERATION.md`). `repo-tools check . --docs=docs/Architecture` exits 0. Only the values change: the prose, the column names and the generated reports stay as they were.
- **The Verification sections of the architecture documents name `repo-tools`, the tool that checks them.** The six documents still named the removed `repo_map.py` in the header lines, the Source column and a note. The note said the tool finds 0 entry roots; `repo-tools` finds 1175 here. It now says only that no table claims a reachability count, and where those figures live. The generator comment in `tools/create-dependency-graph` names the same gate. No Verification value changed; `repo-tools check . --docs=docs/Architecture` and `repo-tools docs check tools/create-dependency-graph` pass.
- **The body text of `OVERVIEW.md` and `ARCHITECTURE.md` states the current generator figures.** The Key Metrics, Packages, Module Summary and Integration Status sections held 2026-07 counts (846 files, 158,032 lines, 4,088 exports, 22 packages). They now state the `dependency-graph.json` figures that `tools/create-dependency-graph` writes (`npm run docs:deps:full`, the `src/` tree of every workspace package): 1,185 files, 197,377 lines, 6,121 exports, 83 modules, 0 runtime and 0 type-only cycles, and per-package file counts that sum to 1,185. The workspace has 24 packages, so `gpu` and `plot` join the Packages and Module Summary tables, and the Version column leaves the Packages table (each `package.json` gives the version). Three claims were wrong and are corrected: no package overrides `strict` to `false` (ten thin re-export packages do), the type-only cycles in `matrix` no longer exist, and the Build Pipeline table now lists the build forms that the `package.json` files carry. The `functions` export count (828 names) has no generator and cannot be reproduced, and the test-coverage numbers came from a stale report, so both leave the text; `TEST_COVERAGE.md` carries coverage. Dated history (the deleted mirror, 2026-06 and 2026-07 dates) and the two `Generated` lines leave both documents. No `## Verification` section changes. One sentence in `API.md` gives the `functions` file count (475) in place of the same unsourced export count.
- **The acceleration counts in `WASM_ACCELERATION.md` and `functions.md` match the generated pairing reports.** `WASM_ACCELERATION.md` stated 218 typed functions (39 WASM, 52 parallel only, 127 JS-only). `wasm-pairing.json` reports 219: 41 route to a `*Dispatch`, of which 39 run wasm and 0 fall back to JS; the other 2 (`parallelFFT`, `parallelIFFT`) are `unknown`, because the runtime probe has no result for `fftGpuDispatch`; 50 are parallel only and 128 are JS-only (the `arithmetic` module count is 14, not 13). `functions.md` no longer states the three parallel-pairing counts that went stale at each regeneration, and keeps the pointer to `parallel-pairing.md`; its WebGPU figure reads 2 of 219. The comment above the FFT exports in `assembly/src/index.ts` named an `ifft` export that does not exist (the inverse is `fft` with `inverse=1`). It is a one-line comment change: `mathts.wasm`, `mathts-debug.wasm`, both `.wat` files and the source map hash the same before and after. `TEST_COVERAGE.md` and `test-coverage.json` are regenerated with `npm run docs:deps:full` (1,116 -> 1,185 source files, 585 -> 632 test files).
- **The architecture documents hold no dated header and no history sentence, and no count that nothing measures.** `API.md`, `COMPONENTS.md`, `DATAFLOW.md`, `WASM_ACCELERATION.md` and `COVERAGE_POLICY.md` carried "Last updated" and "Generated" lines, a version-anchor line, and sentences that dated an event (the 2026-07-01 eig/SVD retirement, the 2026-06-27 purge, the 2026-07-04 Unit merge). They now state the design as it stands. `COVERAGE_POLICY.md` points to `TEST_COVERAGE.md` for the coverage figures instead of quoting one past run, and the correctness section of `WASM_ACCELERATION.md` names the differential suites instead of one run's pass counts. Counts that no generator produces were re-measured or dropped: a line count is state, so the 545-line `functions/src/index.ts`, the 117-line `dist/index.d.ts` and the 1,885-line `parse.ts` figures are gone (the files are 635, a thin re-export file and 2,007 lines). `OVERVIEW.md` and `ARCHITECTURE.md` now state 57 `OpName` operations (it said 40+) and 15 node classes plus the `Node` base (it said 16 node types), and no shim or test-case count (it said 54 shims and 87 test cases; `compat/tests` has 158 `it`/`test` calls). "7 threshold categories" matches the fields of `ThresholdConfig`, and "Synced categories 19" matches the category directories that `factories/index.ts` imports, less `typed/` and `utils/`; both stay.
- **The architecture documents carry no package version number, and `API.md` no longer calls the `VERSION` constants stale.** `API.md` listed 14 package versions "from each `package.json`" (core 0.13.0, functions 0.43.2, ...) that were all behind (core 0.18.0, functions 0.68.2), and `COMPONENTS.md` ended ten component paragraphs with a `vX.Y.Z` tag. A version number in a design document is out of date at the next release, so the numbers are removed and `package.json` is named as the source. `API.md` also said the `VERSION` constants of `core`, `workbook` and `plot` read an old value and were "stale"; each is now injected from `package.json` at build time (`__PKG_VERSION__` in the `tsup` `define`), so the sentences were false and now say that. `docs/api/plot.md` and `docs/api/workbook.md` carried the same two false rows.
- **`WASM_ACCELERATION.md` states the dispatch policy that the code applies, and what the pairing report counts.** The summary said the `functions` special bridges engage WASM from 1,024 elements, that the element-wise `tan`, `exp` and `sinh` were "benchmark-confirmed net-faster than JS (1.35-7x)", and that the poly fits and `argsort`/`rank` were "still being stabilized". `functions/src/wasm/policy.ts` says otherwise: the tier is opt-in (`loadWasm()`), a kernel dispatches only in a measured size band, and `tan`, `exp` and `sinh` are in its kept-on-JS group (on/off ratio 0.94-1.57). The least-squares fits dispatch from 1,024 elements. The document now names the policy as the authority and drops the speed ratios and the "now"/"previously"/"still" wording. It also states what "39 run wasm" means: the generator scans the dispatch bodies in `functions/src/wasm/`; it does not run them. The 2 `unknown` entries (`parallelFFT`, `parallelIFFT`) route through `fftGpuDispatch`, which `functions/src/gpu/` defines, outside the scanned directory.
- **`ARCHITECTURE.md` no longer carries the "Activation Barriers (historical)" section.** The section listed three barriers to activating the synced factories (two `typed-function` instances, the matrix interface mismatch and missing subsystems) and called itself historical context. The "Integration Status" section above it states the current state: the synced factories are in the live graph and the type bridge and the factory bridge are in place. History belongs in this file and not in an architecture document.

### Changed
- **Sprint 2R clone merge (G7, G15, G16, G17).** DualTensor and TapedTensor call
  shared `assertSameShape` (the mismatch string is built only on throw).
  ConditionalNode and RangeNode `toString` / `toHTML` share callback helpers
  (`render` / `wrap` / join-or-separator; no `html` or `mode` flag).
  `getStringSubset` is the one string-subset getter, exported from the
  expression barrel; functions `subset` calls it with the functions invalid-index
  message.
- **workerpool `map`/`filter` share `runChunks`; Float64/Int32 chunk helpers share `chunkTyped`/`chunkPairTyped`; tensordot index walk lives in `forEachMultiIndex`.** Sprint 2R clones G61–G64. `slice` (not `subarray`) is unchanged, so each worker chunk owns its buffer. `multi-index.ts` has no imports, so `dist/worker.js` cannot pull `core` or `parallel`. Public method names stay. `ComputePool`'s copy of the walker stays until batch 5. The three helpers are exported from `.` as `@internal`.
- **CI runs the architecture-docs gate.** `Architecture docs` is a new job of `ci.yml`. It installs `@danielsimonjr/repo-tools` at the exact version 2.2.4 and runs `repo-tools check . --docs=docs/Architecture`. The check exits 1 when an architecture document claims a count that the parse of the source does not give. No job ran it before, so three earlier merges left the counts of six documents stale until a person ran the command. The job needs no Bun, no install of the workspace and no build, and it runs in parallel with the other jobs. Raise the pin on purpose, after a local run of the check.
- **CI runs the `node:test` files of the query tool, the roadmap checker and the dist builtin scanner.** Three new steps of the Compile & Lint job, just before the Node 22 setup and the release script tests: `bun run docs:graph:test` (6 tests), `bun run docs:roadmap-check:test` (4 tests) and `node --test tools/test/dist-node-imports.test.mjs` (15 tests). No workflow ran these files before, so a break in the helpers behind `check:browser-safety`, in the roadmap checker or in the scanner that `smoke-dist-node.mjs` uses could not fail a check. Each file passes alone, and a one-token break of each tool turns its step red.
- **CI runs the four tests of the dependency-graph generator.** `bun run docs:deps:test` (`bun test ./tools/create-dependency-graph/`) is a new step of the Compile & Lint job, after the export-index drift check. The files are `document-stateless`, `entry-seeding`, `wasm-build-guard` and `enumeration-order`; no workflow ran them before, so a regression of the sorted directory walks could not fail a check. The step runs the same script as a local run.
- **The 23 packages that built with `tsup` build with `tsdown` 0.23 (rolldown).** The build is `tsdown src/index.ts --format esm && tsc -p tsconfig.dts.json`: the same entries, ESM only, and `tsc` still emits the declarations. Measured against the `tsup` build of the same tree: every package has the same entry files, every entry has the same export names with the same `typeof` (1083 for `functions`, also under `build:prod --minify`), the `.d.ts` and `.d.ts.map` trees differ in 8 files only, all from the comment edits in this change (comment lines in the `.d.ts` files, line mappings in the `.d.ts.map` files), and `functions/dist/wasm` and `matrix/dist/wasm` are identical. The `build` bundles are 6 to 60 percent smaller than the `tsup` ones (`functions`: 1,742,776 -> 1,471,073 bytes); the minified `build:prod` bundles are 2 percent smaller (1,566,529 -> 1,528,224 bytes over the 23 packages). Three options are mandatory and live in the `tsdown` key of each `package.json` (`core`, `plot` and `workbook` keep them in `tsdown.config.ts`): `dts: false` (tsdown turns declarations on by itself when `package.json` has `types`; the `tsc` tree is the declaration source here, so tsdown must not write a second `index.d.ts`), `fixedExtension: false` (tsdown's node default writes `index.mjs`, which the `exports` map does not name) and `outputOptions.comments.jsdoc: false` (tsup dropped JSDoc from the JS; without it the bundles grow by up to 32 percent). `--clean` and `--treeshake` are tsdown defaults, `--onSuccess` is `--on-success`, and `tsdown` is a `^0.23.0` devDependency. `tsup` and its `esbuild` leave the install tree, so the `esbuild` entry in `overrides` is removed and `bun audit` reports 0.
- **`create-dependency-graph` reads `tsdown.config.ts`.** A bare `tsdown` build script takes its entries from that file, as a bare `tsup` script did from `tsup.config.ts`; both file names work. `entry-seeding.test.mjs` covers the two bundlers.
- **`DEPENDENCY_GRAPH.md` is generated with no version and no date.** `create-dependency-graph` wrote `**Version**: <version> | **Last Updated**: <date>` under the title, and `_Last Updated_` and `_Version_` lines at the end. Both go stale with no change in the code, and a regeneration on a new day changed the file alone. The generator no longer writes them. `generateMarkdown` is exported, and `document-stateless.test.mjs` pins the output (heading intact, no version, no date). `dependency-graph.json` keeps its `version` and `lastUpdated` metadata; changing that is a separate decision.
- **Breaking (0.x): `ExactScale` is `{ num, den, irrationals }`.** Irrational powers live in one map keyed by the new `NAMED_IRRATIONALS` registry (`pi`, `ln2`), replacing the `pi` and `ln2` fields. `UNITS.degF.value` / `UNITS.degR.value` became numbers in 0.17.0 (they were `Fraction(5, 9)`).
- **Root vitest suites run on Bun for Windows.** Vitest's default `forks` pool fails to start a worker there
  (`undefined is not an object (evaluating 'runner.config')`), so `bun run test` failed its root step on
  Windows hosts. `vitest.config.ts` now selects the `threads` pool on Bun for win32 only; Linux CI and Node runs
  keep the default pool. 6 files, 124 tests pass on Bun and on Node.
- **CI enforces the Bun pin.** Bun does not enforce the `packageManager` field, so every workflow now
  reads its Bun version from `package.json` (`bun-version-file`) and then runs
  `tools/test/check-bun-version.mjs`, which fails when `bun --version` differs from the pin
  (`bun run check:bun-version` runs it locally). The `Dependabot bun.lock` workflow used Bun `latest`; it now
  regenerates `bun.lock` with the pinned Bun, the same one CI and local installs use.

- **CI builds the production bundles too.** The Compile & Lint job ran only `bun run build` (the
  unminified development build). It now also runs `bun run build:prod` (`--minify --treeshake`), so a
  break in a production build fails the PR instead of surfacing at release time. The repo defines no
  `build:dev` script; the development build is `build` (see `CLAUDE.md`).
- **npm publish runs in CI.** The Release workflow still opens the changesets version PR. After
  that PR merges it also tags each bumped package and opens a GitHub Release, then calls the
  Publish workflow in the same run. Publish (`workflow_dispatch`, a person-created release, or
  that call) builds and runs `changeset publish` for every workspace version not yet on npm.
  Auth is the `NPM` repository secret, passed as `NODE_AUTH_TOKEN`. `id-token: write` stays off, and provenance is
  omitted, because that OIDC permission is what made the old in-CI publish skip an empty token
  and die `ENEEDAUTH`. Releases created with `GITHUB_TOKEN` do not trigger other workflows, so
  publish is not waiting on the `release` event.

### Fixed
- **The nightly `Audit (high+)` check passes again.** `bun.lock` now resolves `shell-quote` 1.11.0
  (critical command injection, fixed in 1.11.0) and `source-map-js` 1.2.2 (high event-loop denial of
  service, fixed in 1.2.2). Both are transitive dev dependencies (`@changesets/cli` > `launch-editor`;
  `vite`/`postcss`/`magicast`), and the parents' ranges already allowed the fixed versions, so only the
  lockfile moved: no override and no manifest change. The lockfile also now matches the workspace
  `@danielsimonjr/mathts-expression` ranges (`^0.10.0`).
- **The Dependabot bun.lock workflow no longer leaves a PR BLOCKED.** GitHub holds the
  `pull_request` runs that the workflow's lockfile push triggers at `action_required`, and a
  `workflow_dispatch` run never reaches the PR's required checks. The workflow now approves the
  held runs on the commit that it pushed, in place of the dispatch step. `head_ref` now reaches
  the shell through `env:`, and only a Dependabot push cancels an in-flight run.
- **Dependabot stopped failing weekly on `main`.** The root `npm` update entry was removed from
  `.github/dependabot.yml`, because it can no longer do anything but fail. Dependabot's
  `npm_and_yarn` ecosystem now aborts on a bun-managed project ("cannot update `bun.lock`"), and
  its `bun` ecosystem still cannot read `bun.lock` lockfileVersion 2, which Bun 1.4.2 writes.
  Both documented options fail, so the entry was producing one red check a week and no updates.
  The `npm` setting WAS a working workaround: it updated `package.json` ranges while `bun.lock`
  stayed authoritative. Upstream removed that path between 2026-09-21 and 2026-09-25, and the
  same clean break hit `deepthinking-mcp` and `fzf-mcp` on the same day - this is fleet-wide, not
  a defect in this repo. Those three were the reported cases, not the scale: a fleet-wide
  measurement on 2026-10-01 found **19 dead updater jobs**, and the root entry has since been
  removed from every affected repo. The config now carries the evidence, the cost and a checkable
  revisit condition, with two claims corrected that this change had left in the present tense -
  the sibling configs no longer "say" anything, their comments went with their entries. `github-actions` updates are unchanged. **Automated dependency remediation for the
  root is dead until Dependabot's bun reads lockfileVersion 2**; security alerts are unaffected,
  and a bump is a human action (`bun outdated`, `bun update <pkg>`, commit the new `bun.lock`).

- **WASM calls no longer grow memory without bound.** The AS binary's stub runtime never
  frees, and `__unpin` does nothing under it, so every managed-ABI call left its arrays on the
  heap. Measured before the fix:
  - `functions`: 200 calls grew memory by 99 MiB (`lgamma`, 16K values), 302 MiB (`bitAnd`,
    131K) and 403 MiB (`welchPSD`, 65K). A process that opted in was heading for the 4 GiB
    limit, where every call silently falls back to JS.
  - `matrix` pools its buffers, but the kernels allocated scratch and LU's permutation buffer
    was not pooled: 300 64×64 LUs grew memory by 16 MiB.

  The binary exports `heap_reset`, which the `functions` bridges call once each call has
  copied its results out. The decomposition kernels now work in caller-provided scratch, with
  bit-identical arithmetic (30/30 diff checks pass). Regression tests require zero growth over
  200 (`functions`) and 3,000 (`matrix`) calls.
- **`loadWasm()` enables WASM only where it measured faster.** `tools/benchmark/wasm/opt-in.bench.ts`
  times every public function that reaches a WASM bridge with the tier off and on (Node,
  interleaved reps, a control case, two runs). Loading made many calls slower, so the dispatch
  policy (`functions/src/wasm/policy.ts`) keeps those on JS:
  - welch/bartlett PSD: 4.0–4.6×
  - resultant, discriminant, Newton/Lagrange interpolation: about 4×
  - chirp-Z: 3.3×
  - bitwise: 2.4–3.3×
  - polymul: 2.7×
  - goertzel: 1.7×
  - `cubicSpline`, `polynomialQuotient`: about 1.4×
  - most special functions and eight element-wise ops: up to 1.6×

  WASM stays on for:
  - fused chains (0.36–0.77×) and the least-squares fits (0.34–0.67×)
  - `abs`/`log10`/`sin`/`log1p`/`cos`/`atanh`/`log`/`sec` in measured size bands
  - `lgamma` and the median/quantile sort from 1M elements

  A first version of the bench timed every "off" rep before every "on" rep, and JIT warm-up
  alone made identical paths differ 4.5×. The small-n "wins" it reported were artifacts.
- **`ComputePool` honours its per-op thresholds, and overrides merge per op.** `unary` (`sin`,
  `cos`, `exp`, ...), `elementwise`, `scale` and `matmul` forwarded to the worker pool without
  options, so only the global 50,000 applied. Once a pool was initialized, `sin: 'never'` went
  to the workers (measured 0.12–0.65× inline), and `matmul: 4_096` never applied. A
  `thresholdByOp` override also replaced the whole default map, so the documented
  `{ matmul: 1_024 }` example dropped every other default.
- **131 `functions` exports are callable in the published types; they were not.** `det`, `inv`,
  `lup`, `qr`, `zeros`, `identity`, `map`, `median`, `subset`, the `factory_*` functions and more
  were functions at runtime but declared `unknown` (or, for `det`, as its own return value), so
  every TypeScript call needed a cast. The factories' `typed` dependency type returned `unknown`
  from `typed(name, signatures)`; it now has a named creation overload (a one-argument overload
  also matched ordinary calls such as `size(matrix)`, so it is limited to the named form). The
  shared `referTo` type matches typed-function's variadic `referTo(...names, callback)`, so five
  factories drop their casts. `consumer-typecheck` now asserts, against the packed tarballs, that
  every runtime-function export of every entry point is callable (2,310; with the overload
  removed it fails on 127).
- **Public types that no real value could satisfy, found by type-checking the tests** (a test is
  the first caller of an API; the source-only check cannot see these). core: the BigNumber
  formatter's `BigNumberValue` accepted neither core's `BigNumber` nor decimal.js (it is now
  generic over the implementation's own type), and `createTypedFunction` rejected implementations
  with typed parameters. compat: `chain(3).add(4).multiply(2)` did not compile, and `MathJSConfig`
  omitted `relTol`, `absTol` and the other keys `config()` returns. typed-function:
  `createSafeConversion` rejected classes with typed constructors. expression: seven node classes
  extended a local stub, so their types lacked `equals`, `traverse`, `evaluate`, `compile` and
  more, and `parse('x')` was typed `MathNode | MathNode[]`. functions: the four async hypothesis
  tests returned `Result | BootstrapResult` even without a `bootstrap` option. No runtime change.
- **Tests are type-checked in every TypeScript package** (23 of 24; `assembly` is AssemblyScript).
  Each `typecheck` runs `tsc -p tsconfig.test.json` after `tsc --noEmit`; before this round, no
  package type-checked its tests (expression had 998 errors, functions 396). Further public-type
  fixes this found: every expression node's `toJSON` declares its shape and `RangeNode` accepts the
  `step: null` its `toJSON` emits; a string handler may return `undefined` to fall back to the
  default output; `solveODE`/`freqz`/`zpk2tf` were published as `any` and are now `unknown` like
  every typed function; the unit-valued physical constants are core `UnitInstance`s, not a
  one-field stub.
- **`polynomialGCD` is exact for integer inputs.** Floating-point Euclid reported a spurious
  common factor for coprime high-degree pairs (a degree-266 polynomial and a random integer cubic:
  wrong in 53 of 300 draws). Inputs whose coefficients are all safe integers now take a bigint
  primitive pseudo-remainder sequence; other inputs keep the float path.
- **A failed WASM load no longer disables WASM for the rest of the process.** Both loaders kept
  the rejected promise in `loading`, so every later `load()` rethrew the first error, even after
  the binary appeared. `loading` is now cleared in a `finally`.
- **CDG no longer seeds build roots from `noEmit` configs or `.d.ts` files.** The new
  `typecheck` scripts run `tsc -p tsconfig.test.json`, and CDG treated that as a secondary build:
  core's ambient `typed-function.d.ts` entered the graph as source (a false `TRUE_DUPLICATE`), and
  a glob include marks a whole package reachable, which would hide a dormant file.
- **The WASM benchmarks time what they claim.** The elementwise benchmark fell back to JS when
  the AS dispatch returned `null` and timed that as WASM; every bench now fails on a `null` or a
  failed load. `node tools/benchmark/wasm/run-node.mjs` runs the suite on V8: Bun's
  JavaScriptCore ranks several kernels the other way round.

- **A cold `bun install && bun run build && bun run test` passes; it failed before.** `bun run
  build` had no edge from `matrix#build` to the AssemblyScript build, so `copy-wasm.mjs` raced
  `asc`, found no binary, warned and exited 0. Turbo then cached the wasm-less `dist` and kept
  replaying it after the wasm existed, and `wasm-resolve.test.ts` failed (CI escaped only because
  it ran `build:wasm` first). `turbo.json` now orders `matrix#build`/`functions#build` (and their
  `build:prod`) after `@danielsimonjr/mathts-wasm#build`, which also puts the wasm build's hash
  into theirs; both copy scripts fail when the binary is missing. Closes the TODO.md item
  "Reconcile the optional-wasm mismatch". The four now-redundant `build:wasm` CI steps, and the
  comment that misdiagnosed the cause, are gone.
- **`bun run build:prod` works; it failed at its first task.** Every `build:prod` still used
  `tsup --dts`, whose rollup-plugin-dts calls the TypeScript JS API (`ts.sys`) that TypeScript 7
  does not have. `core`/`workbook`/`functions` also emitted no declarations and `functions` no
  wasm, and `plot` had none. Each is now its package's `build` with `--minify --treeshake`; the
  minified output passes the dist smoke test and both consumer type checks.
- **`bun run dev` works; it crashed the same way in 20 packages.** Each `dev` is now its
  `build`'s tsup step with `--watch --onSuccess "<rest of build>"`, so declarations, the wasm copy
  and the workerpool postbuild rerun on every rebuild.
- **Lint is zero including warnings, and a warning now fails.** Plain `oxlint` exits 0 on
  warnings, so 38 accumulated while the docs said zero. Fixed at the source: typed test mocks
  (`gpu`'s mocked-WebGPU test now uses its own `stubGlobal` helper, and its uncaptured-error test
  no longer passes when the handler is still `null`), `mod` added to the structural BigNumber
  interface instead of an `any` cast, row-major accessors instead of `0 * n` indexing, and one
  documented `compileFunctionSource` in `workerpool` for its ten `eval` sites (see its changeset).
  `bun run lint` is `oxlint --deny-warnings .`.
- **`bun audit` reports 0 at every level.** The lock resolved `esbuild@0.27.7` under the root
  `overrides: { esbuild: ^0.28.1 }`, leaving GHSA-g7r4-m6w7-qqqr open; `--frozen-lockfile` does not
  detect a lock that violates its own overrides. `bun update esbuild` moved esbuild and its
  platform binaries to 0.28.2 (27 lock lines). Bundles were diffed against the 0.27.7 output:
  identical apart from chunk hashes and esbuild's own `__esm`/`__commonJS` error-handling fixes.
- **The root `js-yaml` devDependency says what is installed** (`^4.3.2`, not `^5.4.1`). #275's
  bump was silently clamped by the `js-yaml: ^4.3.0` security override; Dependabot now skips
  js-yaml majors until the dependency-graph tool is ported to v5. The stale TypeScript-major
  ignore (typescript-eslint, which is no longer in the tree) is removed.
- **Nine WASM-tier test suites run; they had skipped on every machine, CI included.** They looked
  for the wasm at the deleted pre-AS path `lib/wasm/`. They now resolve the real binary, fail loudly
  when it is missing, and assert that each AS export actually ran, so a silent JS fallback no longer
  passes (`functions` typed-bitwise/algebra/cas-fit/interpolation and cov-signal, `matrix`
  decompositions-as and WASMBackend-as, root `tests/wasm`). Previously skipped: 57 tests. Reviving
  them exposed a test that failed ~18% of the time on the pure-JS path (see Known Issues:
  `polynomialGCD`).
- **`matrix`'s WASM allocation pool recycles, so linear memory stays bounded.** Allocations were
  never recorded in the pool, so nothing was reused, and under the binary's `--runtime stub` nothing
  is ever freed. 5,000 allocate/release cycles grew memory from 256 KiB to 128 MiB. Reuse now
  rewrites the AS header `byteLength`, and `allocate*Empty` zero-fills a recycled block. The new
  tests fail 8/11 against the old loader.
- **`functions`' dead legacy WASM branches are removed (56 kernel names, 32 files, −3.5k lines).**
  Each called a pointer-ABI kernel from the deleted native-WASM toolchain (`dct_wasm`, `laDet`,
  `statsMean`, …) that the AssemblyScript binary does not export. With the module loaded, each branch copied its inputs
  into WASM memory that the stub runtime never reclaims, hit a `TypeError`, and fell back to JS
  (`dct` ×2000 at n=4096: 64 KiB → 128 MiB, now 0 growth). Two branches had no `catch`, so with the
  module loaded **`distance` (pairwise) and `intersect` (2-D lines) threw** `wasm.distanceND is not a
  function`; they now return the right result. `solveODE` no longer calls the user's `f` twice more
  when the module is loaded. The export surface is unchanged (1,070 names, diffed). The loader's
  never-populated allocation pool and 141 `WasmModule` declarations for absent kernels went with
  them; load, SHA-384 verification and instantiation are unchanged. `cov-signal` now asserts that
  loading the module changes no result.
- **A commit touching only AssemblyScript source passes the pre-commit hook.** lint-staged ran
  `oxlint --fix` on files `.oxlintrc.json` ignores, and oxlint exits 1 when it selects nothing
  (`--no-error-on-unmatched-pattern`).
- **README / AGENTS.md describe the WASM tier as measured.** `functions`' public API never loads the
  wasm (only its tests do), and poly fits, argsort/rank and Airy all dispatch to AS once loaded. They
  do not "deliberately stay on JS".
- **No build warnings.** The AssemblyScript entry no longer re-exports the `Complex` class (AS235;
  WebAssembly cannot export classes, and all four build outputs are byte-identical without it).
  The `test` task no longer declares `coverage/**` outputs it never writes (24 Turbo warnings per
  run), and the dead `build:wasm` Turbo task is gone.

- **The three `tools/*/tsconfig.json` files now typecheck** (`chunking-for-files`,
  `compress-for-context`, `create-dependency-graph`). They were identical and wrong the same two
  ways, so this is fixed as a class rather than an instance.
  - `moduleResolution: "Node"` is node10, which TypeScript 7.0 drops (TS5107). That was the **only**
    error any of them reported - and a config-level error **aborts the compile before type-checking
    runs**, so each config showed exactly one error while hiding 80-odd real ones.
  - With the config error cleared, 81 / 67 / 83 `TS2591 Cannot find name 'fs'` errors surfaced.
    `types` was unset, which does not reliably resolve `@types/node` from the repo-root
    `node_modules` here. The root `tsconfig.json` already sets `"types": ["node"]`; the tools now
    match that convention.
  - `module: "CommonJS"` with `outDir: "./dist"` described a compilation that never happens, in a
    package whose root `package.json` declares `"type": "module"`. Nothing builds or references
    `tools/*/dist`. These tools are ESM and run straight from source, so the configs are now
    ESM + Bundler resolution + `noEmit` - which is what they actually are.
  - Verified: 0 errors in all three, and `bun run check:file-census` still passes (1863 files ==
    maximal repo walk, 0 orphans). No source file changed.


### Added
- **CI skip budget** (`tools/test/check-skip-budget.mjs`, baseline
  `tools/test/skip-baseline.json`). It fails when a suite skips more tests than its baseline,
  skips fewer (lower the baseline in the same change), or prints no summary. Nine WASM-tier suites
  once skipped silently for months.
- **The consumer type check verifies the shipped wasm**: `matrix` and `functions` tarballs must
  carry `dist/wasm/mathts-as.wasm`, valid, and matching its SHA-384 manifest.

### fix(build): the published .d.ts carries explicit .js extensions (NodeNext consumers)

- Symptom: a consumer with `"moduleResolution": "node16"` or `"nodenext"` got TS2834 from the
  packed declarations. Measured on `main` by
  `node tools/test/consumer-typecheck.mjs --module-resolution=NodeNext`: **60 errors** -- 53
  TS2834 (tensor 36, workbook 14, core 3) and 7 TS2709 in functions.
- Cause, at the emit. Each package emits its declarations with
  `tsc -p tsconfig.dts.json` (for example `tensor/package.json` line 24). That config extended
  only `tensor/tsconfig.json` -> `tsconfig.base.json`, whose `moduleResolution` is `bundler`
  (`tsconfig.base.json` line 5). `tsc` copies a relative specifier into the `.d.ts` **verbatim**
  and **synthesises** one for an inferred type, and under `bundler` neither form needs an
  extension. So the emit mode, not a post-process step, decides whether the extension is there.
- Fix: new `tsconfig.dts.base.json` sets `module` and `moduleResolution` to `nodenext` for
  declaration emit, and every package's `tsconfig.dts.json` extends it. An extensionless
  relative import in `src` is now a build error (TS2834) instead of a silent consumer break.
- The 98 extensionless relative specifiers in `core`, `tensor` and `workbook` sources now end in
  `.js`.
- `functions` imports `Decimal` and `Complex` as **named** exports of `decimal.js` and
  `complex.js`. NodeNext resolves both packages as CommonJS, where the default export is a
  namespace and not usable as a type (TS2709). `functions/src/types.ts` line 20 imports
  `./type/local/Decimal.js`, not `.ts`.
- Test: CI runs the consumer type check a second time with
  `--module-resolution=NodeNext`. Red on `main` (60 errors), green here (0 errors).
- Extensionless relative specifiers in the emitted `.d.ts`, all 24 packages: **53 before, 0
  after**.

### ci(release): the version PR refreshes bun.lock

- `changeset version` bumps each released `package.json` but does not touch `bun.lock`, so after every release the workspace versions in `bun.lock` were one release behind (plot and workbook in #313, workerpool after #314).
- New script `version-packages` = `changeset version && bun install --lockfile-only`; `release.yml` passes it to `changesets/action` as `version-script:` (the v2 name; `version:` is a hard error, and the first attempt in #317 used it and failed the release run on main). `--lockfile-only` rewrites the lock without installing.
- Also syncs the lock for `mathts-workerpool` 0.2.4.

### fix(workbook): exporters make chart markup from the chart settings (security)

- Before this change, `RenderCell` had two markup fields, `chartSvg` and `chartTikz`. `toHTML()`,
  `toIpynb()` and `toTeX()` wrote these fields to the output without escaping.
- Measured on `main`: the only writer is `buildRenderDoc()` in `workbook/src/cli.ts` (lines 737,
  738, 756 and 757). It calls `renderChart()` from the chart settings on each export. The `.mtsw`
  parser has no chart markup field. Thus a shared workbook file cannot carry chart markup through
  the CLI. The unsafe part was the `RenderCell` contract: any caller of the exporters could put
  markup into these fields.
- `RenderCell.chartSvg` and `RenderCell.chartTikz` are replaced by `RenderCell.chart`, which holds
  the chart settings and the raw x and y data. Each exporter calls `renderChart()` itself. The
  plot package escapes the title and the axis labels (since plot 0.4.4). A markup field on a cell
  is ignored.
- `buildRenderDoc()` no longer takes a format argument.
- `toHTML`, `toTeX`, `toIpynb` and `RenderCell` are not exported from the package entry, so the
  published API does not change.
- Tests: `workbook/tests/chart-markup.test.ts` (5 tests) sends hostile markup through `toHTML()`,
  `toTeX()` and `toIpynb()` and parses the HTML chart figure with `@xmldom/xmldom`. On `main`,
  0 of 5 pass. After the change, 5 of 5 pass.

### chore(deps): workerpool 10.2.2 fixes Bun at the source; remove bun-worker-bridge

- `@danielsimonjr/workerpool` 10.2.2 prefers `parentPort` from `node:worker_threads` over the
  Web Worker globals. Under Bun, the worker now takes its Node path, receives tasks and exits.
- Pins: root `package.json` and `packages/workerpool/package.json` change from
  `npm:@danielsimonjr/workerpool@10.2.1` to `npm:@danielsimonjr/workerpool@10.2.2`. The pin
  stays exact, like #299, so the lock and the published manifest resolve the same fork build.
  `bun.lock` resolves 10.2.2 with 0 git or GitHub entries.
- Deleted `packages/workerpool/src/bun-worker-bridge.ts` (added in #284). `worker.ts` calls
  `worker(workerMethods)` directly. No test existed only for the bridge.
- Control: with the bridge deleted and 10.2.1 pinned, the Bun worker tests in
  `packages/workerpool` time out (18 tests at 30 s, then the run hangs).
- Changeset: patch for mathts-workerpool.
### fix(format): format:check root cause - CRLF working tree under core.autocrlf

- `bun run format:check` failed on 2,243 files on main. Measured causes:
  2,085 line endings only, 4 generated files, 154 unformatted files, 0 from
  a prettier version difference (3.9.8 everywhere, the same binary as lint-staged).
- Add `.gitattributes` (`* text=auto eol=lf`). `.prettierrc` requires LF, but
  `core.autocrlf=true` checked out CRLF on Windows. Stored blobs were and stay LF.
- `.prettierignore`: ignore `*.golden.json` and `tools/codebase-inventory.json`
  (Python generators write them).
- Reformat the 154 remaining files. Formatting only: the esbuild output of all
  115 `.ts` files is identical with whitespace removed, and the JSON parses equal.
- CI: `Format check` step in Compile & Lint.

### docs(workbook): doc comments for every exported symbol

- The `code-docs` gate (`code_docs.py check workbook/src`) failed on `main` with 41 MUST issues
  (M1, exported symbol with no doc comment). It now passes: 95/95 exported symbols are documented.
- Added TSDoc comments to 41 symbols in 13 files: `cli.ts`, `doc.ts`, `edit.ts`, `formatter.ts`,
  `html.ts`, `markdown.ts`, `pdf.ts`, `rpc.ts`, `session.ts`, `svg.ts`, `tex.ts`,
  `timeout-runner.ts` and `worker-protocol.ts`.
- Each behavioural statement was checked against the implementation. The comments on
  `RenderCell` state that `toHTML()` and `toTeX()` insert `chartSvg` and `chartTikz` without
  escaping, so the caller must supply trusted markup.
- Comments only: the files compile to identical output with comments removed. The pre-commit
  `prettier --write` also re-wrapped six long lines in `doc.ts`, `edit.ts` and `session.ts`.
  This change is whitespace only.
- `docs/Architecture`: regenerated with `docs:deps`. `OVERVIEW.md` line count updated.

### fix(plot): escape every SVG attribute value (security)

- `plot/src/svg.ts` wrote attribute values by string interpolation without escaping. Only element
  text went through `esc()`. A caller color (`Layer2D.color`, `PlotOptions.palette`) or a width or
  height passed as a string could contain a quote character, end the attribute, and add attributes
  or elements to the SVG.
- Every SVG element is now built by one private `el()` helper. It is the only code that writes an
  attribute, and it passes every value, numbers included, through the new `escAttr()` escaper
  (`&`, `<`, `>`, `"`, `'`). No builder interpolates a raw attribute value any more.
- TikZ backend: a caller color is written only when it is a color name or an xcolor mix (letters,
  digits, `!`, `.`). Any other value becomes `black`.
- Workbook TeX export: code source, outputs, data cells and fenced Markdown code could close their
  `verbatim` or `lstlisting` environment early. The new `verbatimBody()` breaks each end sequence in
  a body.
- Tests: `plot/tests/svg-attr-escape.test.ts` and `workbook/tests/markup-escape.test.ts` parse the
  output with `@xmldom/xmldom` (new dev dependency). They failed on `main` (11 plot, 2 workbook).
- Output for ordinary inputs is byte-identical: the 15 golden SVG snapshots did not change.
  Architecture numbers refreshed (`totalLinesOfCode` 337758); `repo_map.py check` passes.

### docs(tensor): doc comments for every exported symbol

- Added doc comments to the 23 exported symbols of `@danielsimonjr/mathts-tensor` that had none:
  `EinsumSpec`, `Tensor`, `ContractNetworkOpts`, `ContractNetworkResult`, and the option and
  result interfaces of the cholesky, eig, kron, lu, pad, pinv, qr, random, scatter, slice,
  solve, stack and svd operations.
- Moved the orphaned `tensorSvd` parameter block from the private `SvdPrep` interface onto
  `tensorSvd`, and corrected its rank requirement to rank 2 or more.
  Comments only: each changed file parses to the same AST as `main` with comments removed.
  `code_docs.py check tensor/src` now passes (was 26 MUST issues).
  Architecture numbers refreshed (`totalLinesOfCode` 337322); `repo_map.py check` passes.

### docs(plot): doc comments for every exported symbol

- Added doc comments to the 12 exported symbols of `@danielsimonjr/mathts-plot` that had none:
  `RenderOptions`, `Theme`, `esc`, `fmt`, `svgDoc`, `line`, `circle`, `rect`, `polyline`,
  `polygon`, `text` and `Camera`.
  Comments only: each changed file prints identical to `main` with comments removed.
  `code_docs.py check plot/src` now passes (was 12 MUST issues).
  Architecture numbers refreshed (`totalLinesOfCode` 337290); `repo_map.py check` passes.

### docs(parallel): doc comments for every exported symbol

- Added doc comments to the 4 exported symbols of `@danielsimonjr/mathts-parallel` that had none:
  `MatrixData`, `ParallelConfig` (and each of its fields), `ParallelMatrix` and `WorkerPool`.
  Comments only: each changed file prints identical to `main` with comments removed.
  `code_docs.py check parallel/src` now passes (was 4 MUST issues).
  Architecture numbers refreshed (`totalLinesOfCode` 337282); `repo_map.py check` passes.

### docs(matrix): doc comments for every exported symbol

- Added doc comments to the 30 exported symbols of `@danielsimonjr/mathts-matrix` that had none:
  `WasmModule`, `WasmLoader`, the result and option interfaces of the decompositions
  (Cholesky, LU, QR, pivoted QR, LQ/RQ/QL, Schur, pinv, expm, logm, sqrtm), `svd`, and the dense
  arithmetic and reduction helpers. Comments only: each changed file prints identical to `main`
  with comments removed. `code_docs.py check matrix/src` now passes (was 30 MUST issues).
  Architecture numbers refreshed (`totalLinesOfCode` 337245); `repo_map.py check` passes.

### fix(types): matrix/compat .d.ts resolve typed-function through a declared dependency

- The published `.d.ts` files of `matrix` (`parallel-matrix.d.ts`, `typed-operations.d.ts`) and
  `compat` (`shims.d.ts`) contained `import("typed-function").TypedFunction`. Neither package
  declares `typed-function`. A consumer with `skipLibCheck: false` got TS7016 (138 errors in
  matrix, 39 in compat), because the import resolved to the untyped `typed-function@4.2.2` that
  other MathTS packages hoist.
- Cause: no source file imports `typed-function`. `tsc` inferred the type of each
  `export const x = mathTyped(...)` (or a re-exported `mathts-functions` function) and wrote the
  inferred type as an import of the undeclared module.
- Fix: the 87 affected exports now have an explicit `TypedFunction` annotation, imported from
  `@danielsimonjr/mathts-core`, which re-exports it. The emitted `.d.ts` imports the type from core,
  a declared dependency, and core resolves its own typed `typed-function@5.0.0-alpha.4`. No
  dependency was added.
- `tools/test/consumer-typecheck.mjs`: the two TS7016 `KNOWN_ERRORS` entries are removed. The
  guard fails on the previous `main` (177 errors) and passes on this change (0 errors, npm 10 and
  npm 11).

### fix(core): map entries() returns a real iterable iterator

- `ObjectWrappingMap.entries()` and `PartitionedMap.entries()` returned a plain `{ next }` object
  from `mapIterator`, cast to `MapIterator`. `[...m.entries()]`, `for...of` and `Array.from` threw
  `TypeError: ... is not iterable`; `[...m[Symbol.iterator]()]` threw too. `keys()` and `values()`
  were already correct. `mapIterator` is now a generator, so the result has `next()`, a
  `[Symbol.iterator]()` that returns itself, and `%IteratorPrototype%` members, like a native Map
  iterator. Order and values are unchanged. New tests: `core/tests/map-iterators.test.ts` (34).
  Architecture numbers refreshed for the new test file (`totalTypeScriptFiles` 1917,
  `totalLinesOfCode` 337088, after merging main); `repo_map.py check` and `code_docs.py check core/src` pass.

### fix(deps): no github: dependencies in published manifests - npm 10 can install core

- `npm install @danielsimonjr/mathts-core@0.15.1` fails on npm 10 (the npm of Node 20 and 22) with
  "git dep preparation failed ... Cannot read properties of null (reading 'edgesOut')". The cause is
  `"typed-function": "github:danielsimonjr/typed-function"` in core. npm 11 installs it.
- `core`, `functions` and `packages/typed-function` now declare
  `"typed-function": "npm:@danielsimonjr/typed-function@5.0.0-alpha.4"`, and `packages/workerpool`
  declares `"workerpool": "npm:@danielsimonjr/workerpool@10.2.1"`. The root manifest uses the same
  specs, so `bun.lock` has no git entries. Both registry versions are code-identical to the git HEADs
  that `bun.lock` resolved before (the differences are lockfiles and CI files only). The `npm:` alias
  keeps the module name, so no source file and no emitted `.d.ts` changes.
- `@danielsimonjr/mathts-typed-function` is not a replacement: it is a helper package that itself
  re-exports `typed-function` and had the same git dependency.
- New `tools/test/check-published-deps.mjs` fails when a non-private workspace manifest has a git,
  hosted-git, local-path or tarball-URL spec. CI runs it in the `Test` job. The consumer type check
  step no longer installs npm 11, so it runs on the npm 10 of Node 22.
- Changeset: patch for core, functions, mathts-typed-function and mathts-workerpool.
- `docs/Architecture`: the file and line counts include the new script (1916 TypeScript/JS files,
  336764 lines), so `repo_map.py check` passes.

### docs(core): finish the TSDoc conversion - untyped @returns/@throws in 6 files

- #291 converted the typed `@param {T}` tags in `core` to TSDoc but left 95 typed `@returns {T}` /
  `@return {T}` / `@throws {T}` tags. code-docs 0.3.6 now reads a typed return tag as JSDoc, so
  `array.ts`, `is.ts`, `object.ts`, `types/unit/Unit.ts`, `types/matrix/Range.ts` and
  `bignumber-formatter.ts` were flagged M5 (mixed dialect) and `code_docs check core/src` went red on
  main. The `{type}` is removed; the TypeScript signature already carries it. `@throws` keeps the
  error name as text (`@throws {Error} x` -> `@throws Error x`). Doc comments only: every changed line
  is a comment line. Gate: `PASS -- 253/253`.

### docs(expression): doc comments for every exported symbol

- `expression/src`: TSDoc comments for the 81 undocumented exported symbols (71 in `utils/is.ts`, and
  `CompiledExpression`, `StringOptions`, `MathNode`, `accessFactory`, `assignFactory`,
  `isNumberOrBigNumber`, `TypedFunction`, `TypedFunctionConstructor`, `escapeLatex`, `toSymbol`).
  The `code-docs` gate (`code_docs.py check expression/src`) now passes: 114/114 exported symbols
  documented, 0 MUST issues (before: 123 MUST issues). Comments only; no code changes.
- 20 files had mixed dialects (M5) or would have them after the new comments. Their typed JSDoc tags
  are now TSDoc: `@param {T} name` is `@param name - ...`, and `@returns {T} text` is `@returns text`.
  The gate counts a comment without a typed `@param` as TSDoc, so a JSDoc-only file is not possible
  for members without parameters. All 19 optional or default markers (`[name]`, `[name=v]`) are kept
  as "Optional." or "Default is `v`." in the text (0 lost). `@returns {T}` tags with no text are removed.
- 24 stale `@param` names (M3: 23 before, 1 more exposed by the conversion) now match the signature (`_math`, `_argNames`, `_callback`,
  `_options`, `expr`, `fn`), or are removed where the method has no parameter (`_toMathML()`).
- The `_toMathML` comments in 7 node files said "Get LaTeX representation". They now say MathML.
- Formatter-only reflows (pre-commit prettier, no logic change): `RuntimeIndex` in `node/AssignmentNode.ts`, the `parenthesizeLower` call in `node/OperatorNode.ts`, and the `index` parameter type in `node/utils/assign.ts`.
- After the merge of `main`: 4 `@throws {Error}` tags (3 in `node/Node.ts`, 1 in `operators.ts`) are now `@throws Error`. code-docs 0.3.6 counts a typed `@throws` as JSDoc, so these files had mixed dialects (M5).
- `docs/Architecture/OVERVIEW.md`: `totalLinesOfCode` is 336930 (the new comment lines on top of main, after the pre-commit formatter).
### fix(core): map.d.ts iterator types match TS >= 5.6 Map; consumer typecheck in CI

- `core/src/map.ts`: `ObjectWrappingMap` and `PartitionedMap` declare `keys()`, `values()` and
  `entries()` with types derived from `Map` (`ReturnType<Map<K, V>['keys']>` etc.), not
  `IterableIterator`. Core 0.15.0 was the first release to ship `dist/map.d.ts`, and a consumer with
  `skipLibCheck: false` and TypeScript >= 5.6 got six TS2416 errors in it. The same six errors were
  already in 0.14.3 through the `./internal` entry (inlined in `internal.d.ts`).
- `core/src/map.ts`: both classes add `getOrInsert` and `getOrInsertComputed` (ESNext `Map` upsert).
  With the TS2416 errors gone, a consumer with `lib: ["ESNext"]` gets TS2420 for these two members.
  The six unused `@ts-expect-error` directives are removed. New `core/tests/map.test.ts`.
- New `tools/test/consumer-typecheck.mjs`, run in the CI `Test (22.x)` leg: it packs the 24 public
  packages, installs the tarballs into a new consumer project and runs `tsc` with `strict`,
  `skipLibCheck: false` and `moduleResolution: Bundler` (`--module-resolution=NodeNext` is available
  but not enabled). It fails on origin/main (the six TS2416) and passes with this fix. Pre-existing
  TS7016 in `matrix` and `compat` (their `.d.ts` import the undeclared `typed-function`) are listed
  as known errors in the script. The CI step uses npm 11: npm 10 (bundled with Node 20 and 22)
  cannot install `@danielsimonjr/mathts-core` at all, because it crashes while it prepares the
  `github:` `typed-function` dependency. The published 0.14.3 and 0.15.0 have the same problem.
- `docs/Architecture`: regenerated (`docs:deps`); `OVERVIEW.md` `totalLinesOfCode` is 336690 and `totalTypeScriptFiles` is 1915 (after the merge of main).

### docs(functions): doc comments for every exported symbol

- `functions/src`: TSDoc comments for 264 undocumented exported symbols. The largest groups are
  the `utils/is.ts` type guards and structural interfaces (70), the `plain/number/*` scalar
  functions (65), the `wasm/special` Carlson, elliptic and Bessel scalars (19), and the
  hypothesis-test, regression and optimizer result and option interfaces. Each behavioural claim
  (throws, NaN domains, copy or in-place, default configuration) was checked against the code.
- M2: summary lines for `zetaNumeric`, `zetaComplex`, `zeta`, `product` and `_tryFunctionWithArgs`.
- M3: 24 documented parameters that were not in the signature now match it. `csDfs` no longer
  documents a removed `k`. The public `log`, `log10` and `nthRoot` comments no longer attach to an
  inner helper, because the helper now has its own comment. The `ImmutableDenseMatrix` `set`,
  `resize` and `swapRows` comments now say that the method throws, not that it changes the matrix.
  The `Index` parameters moved to a new constructor comment.
- M5: 8 mixed-dialect files. `@throws {Error}` became `@throws Error`, and a `@returns { a, b }`
  object shape is now in backticks. `import.ts` uses `@param name - text`; `[options]` became
  "Optional." (0 of 6 optional or default markers lost).
- `utils/factory.ts`: the two `eslint-disable-next-line` comments sat between each doc comment and
  its declaration, so the doc was not attached. The same rule and reason now use a block
  `eslint-disable` / `eslint-enable` pair around the declaration line. `nearlyEqual`: its doc
  comment moved from above a private interface to the function.
- The `code-docs` gate (`code_docs.py check functions/src`) now passes: 1297/1297 exported symbols
  documented, 0 MUST issues (before: 301 MUST issues). Comments only; no code changes. The
  pre-commit formatter also reflowed code lines in 18 of the touched files (layout only).
- `docs/Architecture/OVERVIEW.md`: `totalLinesOfCode` is 336352 (the new comment lines, after the
  pre-commit formatter).

### docs(core): doc comments for every exported symbol

- `core/src`: TSDoc comments for 41 undocumented exported symbols (the `is.ts` type guards and
  interfaces, `NestedArray`, `IdentifiedValue`, `MathJsConfig`, `createIndexError`, `create`,
  `ObjectWrappingMap`, `registerNativeTypes`, `RoundingMode` and `Dual`), summary lines for the
  `DimensionError` and `PartitionedMap` constructors, and a new `Range` constructor comment.
- `core/src`: the JSDoc `@param {Type} name` form is now the TSDoc `@param name - text` form in
  `array.ts`, `bignumber-formatter.ts`, `is.ts`, `object.ts`, `shared.ts`, `string.ts`,
  `types/matrix/Range.ts` and `types/unit/Unit.ts` (one dialect per file). The `concat` and `Range`
  comments no longer document parameters that are not in the signature. `Unit.divideInto` documents
  its result with `@returns`, not with a false `@param result`.
- The `code-docs` gate (`code_docs.py check core/src`) now passes: 253/253 exported symbols
  documented, 0 MUST issues (before: 52 MUST issues). Comments only; no code changes.
- `docs/Architecture/OVERVIEW.md`: `totalLinesOfCode` is 335572 (the new comment lines).

### docs(compat): doc comments for every exported symbol

- `compat/src`: TSDoc comments for `createChain`, `asin`, `acos`, `atan`, `atan2`, `variance`, `std`,
  `isComplex_`, `isFraction_`, `isBigNumber_`, `isNumber_` and `isMatrix`. The `code-docs` gate
  (`code_docs.py check compat/src`) now passes: 31/31 exported symbols documented, 0 MUST issues
  (before: 12 MUST issues). Comments only; no code changes.
- `docs/Architecture/OVERVIEW.md`: `totalLinesOfCode` is 335356 (the new comment lines, after the pre-commit formatter).

### docs(autograd): doc comments for every exported symbol

- `autograd/src`: TSDoc comments for `DualTensor`, `ScalarFn`, `NumericInput`, `reverseGrad`,
  `Tape` and `TapedTensor`. The `code-docs` gate (`code_docs.py check autograd/src`) now passes:
  11/11 exported symbols documented, 0 MUST issues (before: 6 MUST issues). Comments only; no
  code changes.
- `docs/Architecture/OVERVIEW.md`: `totalLinesOfCode` is 335266 (the new comment lines, after the pre-commit formatter).
- Review fix: the `Tape` comment now says that `backward` REPLACES the output slot (`slot.set(outputGrad)`)
  and ADDS into the input and intermediate slots. The first draft said it accumulated into every slot.

### chore(build): Bun migration Phase 4 - Node out of the dev toolchain

- `.github/workflows/ci.yml`: the `Compile & Lint`, `Coverage` and `Browser (WebGPU smoke)` jobs no
  longer install Node. Proof: CI run 35436728046 put a `node` that exits 97 first on `PATH` in these
  three jobs. All five jobs passed, and the log has no `PROBE: node was called` line.
- The probe found two hidden `node` calls, and both now run on Bun. `bun install` runs the root
  `prepare` script outside `bunfig.toml` `[run].bun`, so the husky bin used the system `node`. The
  script is now `bun --bun husky`. `bunx playwright install` did the same and is now
  `bunx --bun playwright install`.
- Kept: the `Test (20.x)`/`Test (22.x)` matrix and its `setup-node`. They run the suite
  (`tools/test/run-vitest-node.mjs`) and the dist smoke test (`tools/test/smoke-dist-node.mjs`) on
  real Node. Also kept: `setup-node` in `release.yml`, which the release process owns.
- Root `package.json`: `engines.node` removed (the root is private and describes only the
  toolchain). No published package's `engines`, `exports` or other metadata changes.
- `.nvmrc` removed: no workflow or script read it.
- `CONTRIBUTING.md`, `README.md`, `AGENTS.md`: development needs Bun only; Node is optional, for
  running the Node test matrix locally.

### test(ci): run the full suite and a dist smoke test on real Node in the test matrix

- Measured on this PR before the fix (CI run 35434515205): in both `Test (20.x)` and
  `Test (22.x)`, `tests/integration/runtime-probe.test.ts` printed
  `process.version=v26.3.0 typeof Bun=object`. Every test ran on Bun 1.4.2, not on the matrix
  Node: 22 `bun test` runs (5562 tests), `functions` vitest (4968) and root vitest (122).
- New `tools/test/run-vitest-node.mjs`. It runs `vitest run` in every package that has a
  `vitest.config.ts`, then the root config, then the `assembly` `node` test scripts. It spawns
  each child with `process.execPath` and refuses to run under Bun.
- New `tools/test/smoke-dist-node.mjs`. It imports each of the 24 published packages by name, so
  Node resolves the `exports` entry of the built dist, and calls one representative function.
- `.github/workflows/ci.yml`: the `Test` matrix legs run both scripts with `node` after
  `bun run test`. The stale comments that said vitest still runs under Node are corrected, in
  `ci.yml` and in `bunfig.toml`.
- `plot`: vitest cannot read the Bun snapshot file (`// Bun Snapshot v1`). `plot/vitest.config.ts`
  now sets `resolveSnapshotPath` to `tests/__snapshots__/vitest/`, which holds the vitest copy of
  the 15 golden SVG snapshots. New `plot/tests/snapshot-parity.test.ts` fails when the Bun copy
  and the vitest copy hold different values (it runs under both runners).
- No package is excluded from the Node run, and no test is skipped or weakened.
- `docs/roadmap/BUN_MIGRATION.md` describes the two Node scripts.
- `docs/Architecture` census tables updated for the 5 new files (`repo_map.py check` passes):
  1913 TypeScript files, 7659 exports, 335224 lines.

### test(ci): runtime probe for the Node test matrix

- New `tests/integration/runtime-probe.test.ts` prints `process.version` and `typeof Bun` at run
  time. It measures which runtime executes the tests in the `Test (20.x)` and `Test (22.x)` jobs.

### chore(build): Bun migration Phase 3 - `[run] bun = true`

- `bun run` now executes every package script on the Bun runtime. `node` calls and node-shebang
  bins (`asc`, `tsc`, `tsup`, `vitest`, `turbo`, `prettier`) run on Bun 1.4.2.
- Bun reads `bunfig.toml` from the working directory only. Measured: with only the root flag set,
  a script started by turbo in `core/` still ran on Node. So the `[run] bun = true` block is in the
  root `bunfig.toml` and in the `bunfig.toml` of all 24 workspace packages (new for `assembly`).
- Verified before the flip, Node vs Bun on the same inputs:
  - `asc` debug + release: all 10 files in `assembly/build` are byte-identical (wasm, wat, source
    map, JS/`.d.ts` bindings, manifest). `mathts.wasm` sha256 `6773913c...b04a77f3`.
  - `bun run build`: all 2333 files in the 23 `dist` directories are byte-identical.
  - `query-dependency-graph` (`--emit`, query, `--check-browser-safety`), `check-duplicates`,
    `roadmap-check`, both `copy-wasm.mjs`, `workerpool` `postbuild.mjs`, `gen-wasm-manifest.mjs`:
    same stdout, exit code and written files.
- Two tools differed; each is fixed in `package.json`:
  - `generate-functions-reference.mjs` failed under Bun (`__PKG_VERSION__ is not defined`).
    Cause: Bun applies the root `tsconfig.json` `paths` at run time, so the tool imported
    `core/src` instead of `core/dist`. `docs:functions` and `docs:functions:check` now pass
    `--tsconfig-override=tsconfig.base.json` (no `paths`). The output is then identical to Node.
    Bun 1.4.2 prints a harmless `Internal error: directory mismatch` line on Windows for this flag.
  - `node --test` fails under Bun ("Cannot use test outside of the test runner"). A script cannot
    reach the real Node under this setting. `docs:graph:test` and `docs:roadmap-check:test` now use
    `bun test`; the counts are the same (6/6 and 4/4).
- Gate after the flip: install, `build:wasm`, `build`, `typecheck`, `lint`, `docs:functions:check`,
  `check:browser-safety`, `bun audit`, `test` (48/48 tasks, same counts as Node), `test:coverage`.
- `docs/roadmap/BUN_MIGRATION.md`: non-goal line and Node-on-PATH paragraph updated; note 4 added.

### fix(plot): tie-tolerant depth sort with a stable key; `plot` on `bun test`

- Bug: the `surface` painter's sort was `b.depth - a.depth`. Two quads of equal true depth then
  sorted on the last bit of a float. V8 and JavaScriptCore return `Math.sin(Math.PI / 4)` 1 ulp
  apart, so Node and Bun drew the two quads in different orders. The order was wrong in BOTH
  runtimes: it was not decided by the geometry.
- Fix: `compareDepth` in `plot/src/three/surface.ts`. Depths within `DEPTH_EPS = 1e-9` are a tie,
  and a tie falls back to the face index (lower index first). Every vertex is normalised into
  [-1, 1]^3 before projection, so |depth| <= sqrt(3). Rounding noise is ~1e-16; a real depth
  difference is >= ~1e-6 for any grid up to 10^6 cells per side. Other orders do not change.
- New tests in `plot/tests/surface.test.ts`: two quads 1 ulp apart sort by face index in both
  directions, and a real depth difference still wins.
- `surface` golden regenerated. A field-by-field diff of all 15 `golden-svg` snapshots shows
  14 identical and, in `surface`, only elements 4 and 5 (the two tied quads) swapped.
- `plot` now runs `bun test --isolate --timeout 30000` (`bunfig.toml`, `bun-test-preload.mjs` as
  in `core`). The Bun golden has content identical to the new vitest golden (15/15). Counts:
  vitest on main 100 tests / 21 files; now 104 / 21 (100 + the 4 new tests) under both runners.

### chore(test): Bun migration Phase 2e - root aggregate, coverage; `plot` stays on vitest

- Root `bun run test` is now `turbo run test && vitest run`. Each package runs its own runner
  (`bun test` for 21 packages, vitest for `functions` and `plot`). The root `vitest.config.ts`
  now includes only the root suites (`tests/integration`, `tests/wasm`). Its former glob ran every
  package a second time under vitest, whatever runner the package declares. The root suites were
  in no CI job before; the CI Test job now runs them (121 tests: 105 pass, 16 skip).
- Counts: every package is equal to the former root aggregate, except `functions`: its own config
  runs 4968 tests, and the root glob ran only 4909 of them. Total 10588 -> 10647.
- `test:coverage` is `bun test ... --coverage` in the 21 `bun test` packages. Each `bunfig.toml`
  sets `coverageReporter = ["text", "lcov"]` (Codecov reads `coverage/lcov.info`) and
  `coveragePathIgnorePatterns = ["../**"]`, so that the report counts only the package's own
  files, as vitest did. There are no coverage thresholds. The numbers are NOT comparable: Bun
  reports only functions and lines, and only for files the tests load (vitest also listed
  never-loaded files at 0 %). `functions` and `plot` keep `vitest run --coverage`.
- `plot` STAYS on vitest. Under Bun 14 of the 15 `golden-svg` snapshots have identical content,
  but `surface` draws two polygons in the other order. The two quads have equal true depth, and
  the engines' `Math.sin(Math.PI / 4)` differ by 1 ulp (V8 0.7071067811865475, JavaScriptCore
  0.7071067811865476), so the painter's sort breaks the tie differently. Moving `plot` needs a
  tie-tolerant sort in `plot/src/three/surface.ts`, which changes the `surface` golden under
  Node too: a separate decision.

### fix(workerpool): real workers answer under Bun; matrix, parallel, workerpool move to bun test

Root cause of the Phase 2c/2d holdouts. Bun exposes the Web Worker globals (`self`,
`postMessage`, `addEventListener`) inside a `node:worker_threads` worker. workerpool's worker
runtime tests for those globals first, so under Bun it took its BROWSER branch and listened with
the global `addEventListener('message')`. Bun delivers a parent's `worker.postMessage()` only to
`parentPort`, so the worker sent `ready` and never received a task: every dispatch timed out. The
browser branch also has no `worker.exit`, so a graceful `terminate()` waited the full
`workerTerminateTimeout` (60 s). This was not specific to `bun test`: `bun run` hung the same way.

- `packages/workerpool/src/bun-worker-bridge.ts` (new): `registerWorkerMethods()` hides
  `addEventListener` only while workerpool's `worker(methods)` call picks its branch, and only in
  a Bun `worker_threads` worker. workerpool then uses its Node path (`parentPort`,
  `process.exit`). No effect under Node or in a browser.
- `matrix`, `parallel` and `packages/workerpool` now run
  `"test": "bun test --isolate --timeout 30000"`. Counts are identical per file: matrix 915 pass
  + 4 skip (51 files), parallel 435 (23 files), workerpool 87 (4 files). No crash in 12 runs each.
- `functions` passes under `bun test --isolate --timeout 30000` with identical counts (4874 pass +
  94 skip, 290 files; Bun also lists 16 skipped "(unnamed)" entries, which are the
  `beforeAll`/`afterAll` hooks of skipped `describe` blocks), but it STAYS on vitest: Bun 1.4.2
  segfaults (`panic(main thread): Segmentation fault at address 0x8`) in about 1 of 5 full runs.
  The crash also occurs in runs that spawn no worker, and `--parallel` crashes too, so it is a Bun
  defect and not this fix. The test changes below make `functions` ready to switch.
- Test changes for Bun 1.4.2 runner differences; none weakens an assertion:
  - `functions/bunfig.toml`: `pathIgnorePatterns` for `tests/diff-*.test.mjs`. These are node
    scripts that call `process.exit()`; `bun test` collected them and ended the run early with
    exit 0. vitest never collected them.
  - `matrix`: `it.runIf(c)` -> `it.skipIf(!c)` (39 sites). Bun has no `runIf`; the throw at load
    dropped the rest of each file, which was the 37-test gap (882 vs 919).
  - `matrix/tests/parallel-matrix.test.ts`: import the module under test after `vi.mock`. Bun does
    not hoist the mock, and `src/parallel-matrix.ts` copies `computePool` into a const at load.
  - `matrix`: `vi.stubGlobal` / `vi.unstubAllGlobals` -> the `gpu` helper (copied to
    `matrix/tests/helpers/stub-global.ts`).
  - `matrix/tests/wasm/loading.test.ts`: `.resolves.not.toThrow()` -> `.resolves.toBeUndefined()`
    (`initialize()` is `Promise<void>`; Bun treats the resolved value as thrown).
  - `functions`: the two closure-capture tests use `Number('3')` / `Number('2')`, because Bun's
    runtime transpiler inlines a `const` literal into the closure source; one also invokes its async
    wrapper because Bun's `.rejects` needs a promise.
  - `parallel/tests/WorkerPool.test.ts`: mark the task promises handled before `terminate()` rejects
    them; Bun reports the rejection as unhandled, Node does not. The three assertions are unchanged.

### chore(test): Bun migration Phase 2d - vi.* packages

Third package batch of the vitest -> `bun test` phase (see `TODO.md`).

- `core` and `gpu` now run `"test": "bun test --isolate --timeout 30000"`. Test counts are
  identical before and after: core 811 tests in 34 files, gpu 26 tests in 7 files. A
  deliberately broken assertion fails under `bun test`.
- `core` gains `bunfig.toml` (`[test] preload`) and `bun-test-preload.mjs`, which define
  `__PKG_VERSION__` the way `vitest.config.ts` and `tsup.config.ts` do.
- `gpu/tests/helpers/stub-global.ts` replaces `vi.stubGlobal` / `vi.unstubAllGlobals`, which Bun
  1.4.2 does not have. The helper keeps vitest's semantics (save the first descriptor, restore it).
- `core/tests/types/unit-external-reference.test.ts` wraps two `Fraction` results in `Number()`.
  Bun's `toBeCloseTo` rejects a non-number; vitest coerces the value. The tolerance is unchanged.
- `functions`, `matrix` and `parallel` stay on vitest: their worker-dispatch suites time out or
  hang under Bun 1.4.2, as for `workerpool` in Phase 2c.
- `TODO.md`: Phase 2b is ticked (merged in #281).

### chore(test): Bun migration Phase 2c - plain-vitest packages

Second package batch of the vitest -> `bun test` phase (see `TODO.md`).

- `autograd`, `compat`, `expression`, `tensor`, `workbook` and `packages/typed-function` now run
  `"test": "bun test --isolate --timeout 30000"`. The 30 s value is the `testTimeout` from each
  package's `vitest.config.ts` (all seven were 30 s).
- `--isolate` is required. `bun test` shares one global across test files, so `compat` (a shared
  `config().precision`) and `expression` (`addConversion` twice) failed without it.
- `workbook` gains `bunfig.toml` (`[test] preload`) and `bun-test-preload.mjs`, which define
  `__PKG_VERSION__` the way the vitest config and `tsup.config.ts` do.
- Test counts are identical before and after: autograd 259, compat 165, expression 1949,
  tensor 390, workbook 337, typed-function 55. A deliberately broken assertion fails under
  `bun test`.
- `packages/workerpool` stays on vitest. Its worker-dispatch suites time out under `bun test`
  because the `workerpool` library never answers under Bun 1.4.2 (the same probe passes under Node).
- Updated with `main` by merge (after #281 and #282). Generated docs regenerated with `docs:deps` on a
  built WASM bundle; Verification tables now read 1903 files and 334757 lines (`repo_map.py map`).

### fix(docs:deps): wasm-pairing regenerated without the WASM bundle; generator now refuses

- **Degraded report restored**: `wasm-pairing.md` and `wasm-pairing.json` were regenerated when
  `functions/dist/wasm/mathts-as.wasm` was not built. The runtime probe then reported backend
  "unknown" and 0 of 41 functions executing wasm. The doc gates check shape, not truth, so they passed.
  Rebuilt (`bun run build:wasm && bun run build`) and regenerated: backend **assemblyscript**, **39 of
  41** execute wasm, identical to `origin/main` except the Generated date. The other 16 `docs:deps`
  outputs do not read build outputs and match `origin/main` except the date.
- **Guard**: `create-dependency-graph.ts` now calls `checkWasmBuildOutputs()` before any scan or write.
  A missing, unreadable or non-AssemblyScript bundle exits 1 with a rebuild instruction, and no file
  is written. Test: `tools/create-dependency-graph/wasm-build-guard.test.mjs` (`bun test tools`).
- **Verification tables**: counts updated for the new export and files (7650 exports, 1902 files,
  334749 lines) so `repo_map.py check` stays green.

### docs: both documentation gates green - root causes fixed

- **architecture-docs gate (`repo_map.py check`)**: the hand-written Verification tables quoted stale
  counts (1881 files, 7620 exports, 332379 lines). Corrected to the fresh `repo_map.py map` values (1901,
  7649, 334654). Each row's Source cell now names the command that produces the number, so the next
  drift is traceable. The committed dependency-graph reports were regenerated with `bun run docs:deps`.
- **code-docs gate (`code_docs.py check <pkg>/src`)**: `ast` and `parser` failed because their
  `index.ts` uses `export type * from ...` (TypeScript 5.0). The source is valid; tree-sitter-typescript
  0.23.2 cannot parse it. Fixed in the checker (skills repo `64a678d`, code-docs 0.3.4), not here.
- **Pre-commit reflowed ~1000 lines of `TODO.md`**: `bun.lock` pinned prettier 3.9.6, but `TODO.md` was
  last formatted by prettier >= 3.9.7, which changed markdown list-continuation indentation. Measured on
  an LF export of `origin/main`: 3.9.6 flags 44 files, 3.9.8 flags 43, and the only difference is
  `TODO.md`. prettier devDependency raised to `^3.9.8`, so the hook and the file agree.
- **`assembly/src` excluded from the code-docs gate by configuration**: it is AssemblyScript compiled
  by `asc` (`@inline`, `i32`/`f64`), not TypeScript, so it can never parse as TS. `.code-docs.json`
  records the exclusion with its reason (code-docs 0.3.5, skills `01cc8d7`), and the gate report prints
  it. `assembly/tests` and `assembly/scripts` stay checked. Whole-repo gate: UNPARSED 1 -> 0, 27 files
  excluded. The ~658 missing docstrings elsewhere are pre-existing and get one PR per package.

### chore(test): Bun migration Phase 2b - 8 drop-in packages to `bun test`

- `arithmetic`, `ast`, `evaluator`, `linalg`, `numbers`, `parser`, `signal` and `units` now run
  `"test": "bun test"`, the same one-line change as the Phase 2a pilot. Test files are unchanged.
- Test counts are identical before and after (arithmetic 3, ast 1, evaluator 2, linalg 1, numbers 3,
  parser 5, signal 1, units 2). A deliberately broken assertion fails under `bun test`.

### chore(test): Bun migration Phase 2a - assessment and pilot (`bun test` for trigonometry, statistics)

Phase 1 (#274) made Bun the package manager and script runner; vitest stayed. This is the first step of
the vitest -> `bun test` phase, and the phases are now tracked in `TODO.md`.

- `trigonometry` and `statistics` now run `"test": "bun test"`. Test files are unchanged: `bun test`
  resolves the `vitest` import specifier to `bun:test`, so their `vitest.config.ts`, the root aggregate
  run and `test:coverage` keep working.
- Test counts are identical before and after (trigonometry 1 -> 1, statistics 6 -> 6). A deliberately
  broken assertion fails under `bun test`, so the runner is not a no-op.
- Assessment of all 23 workspace packages is recorded in `TODO.md`: 10 are drop-in, 7 need timeout and
  concurrency checks, 5 use `vi.*` mocks, and `plot` uses snapshots. Nothing is blocked outright; the
  browser config and coverage stay on vitest for now.

### chore(security): dismiss the stale Workbook vitest alert (#79)

The alert the de-index above was meant to stop: Dependabot alert **#79**, `vitest`,
against `docs/Architecture/Workbook/package.json` — a path that no longer exists.

**Nothing in this repository was ever in range.** The advisory covers
`>= 2.1.0, < 4.1.11`; every real manifest here specifies `vitest: ^5.0.0` — one
distinct spec across all workspace packages, resolved **5.0.0**, already past the
fix. The surviving `workbook/package.json` is a real workspace member at a
different (lowercase) path and is also `^5.0.0`.

Dismissed as `not_used`. The rationale lives here rather than on the alert because
the dismissal could not carry a comment — see below.

Two things worth knowing if this recurs:

- **GitHub returned HTTP 500 for every valid `dismissed_reason`** for roughly an
  hour (four reasons tried, twice, 25 s apart), while omitting the reason returned a
  clean 400 and the token carried the required `repo` scope. So it was server-side,
  not payload and not permissions. It succeeded unchanged on a retry an hour later.
  A 500 here is worth retrying before it is worth debugging.
- **The dismissal is one-shot.** Once dismissed, a further `PATCH` returns
  `409 Alert is already dismissed`, so `dismissed_comment` cannot be added
  afterwards. The comment was lost here because the payload had been reduced to
  `state` + `reason` while probing which reason the failing endpoint would accept.
  **Keep the full payload when probing an API: the probe that succeeds is the write.**

### fix(deps): de-index the Workbook doc fixture that was failing Dependabot

`docs/Architecture/Workbook/package.json` -> `package.json.txt`.

GitHub's dependency graph indexes any file named `package.json` anywhere in the
repository, installable or not. This one is documentation: not a declared
workspace (the root globs are `packages/*` plus named directories, and `docs/`
matches neither), no lockfile, sitting among `.md` specs and `.mtsw` examples.
Indexed as a production manifest, it made Dependabot attempt a `vitest` update
inside it and fail the entire run with `dependency_file_not_supported` -- which
is what turned the **Dependabot check red on `main`** while all 24 real packages
updated normally.

A previous pass recorded this as "⚠ Noted, not changed" and cited
`reference_doc_fixture_manifests_alert_forever`. It has now come due: the
predicted cost arrived as a red check.

Two independent mechanisms, so neither has to be right on its own:

- **The rename takes it out of the graph.** A `README.md` beside it explains the
  convention and says not to rename it back, because the obvious "helpful" fix
  is to restore the name.
- **The pin is bumped anyway**, `vitest ^3.2.6` -> `^5.0.0`, matching the 24 real
  packages. Bumping alone would have been a symptom fix: it clears today's
  advisory and guarantees the same class returns on the next CVE, with no
  security value.

Verified: the fixture no longer appears in `git ls-files '*package.json'`,
nothing references the old path, `typecheck` passes, and `core` runs 811 tests
green.

### Fixed

- **CI was red on `main` for two consecutive commits while the build reported success.**
  Every test job failed `wasm-resolve.test.ts` with *"run `npm run build` in matrix/ first"*,
  while `Compile & Lint` — which runs the same `bun run build` — passed throughout.

  `bun run build` only **copies** the AssemblyScript wasm (`matrix/scripts/copy-wasm.mjs`); it
  never compiles it. The source lives in `assembly/build/`, which is **gitignored**, so a fresh
  runner never has it — and when the source is missing `copy-wasm.mjs` warns and **exits 0**.
  The build therefore succeeds while emitting no wasm, and the test then fails on the absent
  artifact. `ci.yml` had **zero** references to `build:wasm`.

  It passed locally only because a developer's ignored `assembly/build/` still held a wasm from
  a manual run on 2026-09-01 — the whole "green locally, red on CI" gap.

  Fixed by adding a **Build AssemblyScript wasm** step before `bun run build` in all four jobs.
  Verified from a genuinely cold state (artifact deleted, then `build:wasm` → `build` → tests):
  **6 passed in `matrix`, 6 in `functions`**.

  Worth naming as a class: **a build step that cannot produce its artifact should fail, not
  warn and continue.** That silent `exit(0)` is what let a broken build report success for two
  commits. It is left as-is because the wasm is genuinely optional for *consumers* (there is a
  JS fallback) while the *test* treats it as required — reconciling that mismatch is the real
  follow-up, and is filed in `todo.md`.
- **`core` failed declaration emit under TypeScript 7 (TS4094).** `Range`'s four
  `#cache*` fields are ES-private on a class returned from a `factory()` call, so
  declaration emit describes it as an ANONYMOUS class type -- and TS4094 forbids
  private members there, because an anonymous type has no name to refer them to.
  They are now `_`-prefixed and marked `@internal`, with the reason recorded in the
  source so the next reader does not "restore" the `#`.

- **`functions` typecheck was broken BEFORE this migration (TS6059).** Its tsconfig
  mapped five sibling packages to their SOURCE (`../core/src` and friends), which
  with `rootDir: "./src"` makes tsc reject every file it pulls in. The mappings are
  removed; resolution now goes through the workspace symlinks to each package's
  published types -- what consumers actually get. turbo builds dependencies first,
  so the declarations exist when typecheck runs.

- **`assembly`'s loader bindings** needed `types: ["node"]` in
  `tsconfig.bindings.json` for `process`, `crypto` and `Buffer`. My earlier sweep
  skipped it because the file already had a `types` key.

### Changed

- **Affine units in compounds are refused; `to()` converts intervals (UPT U3/U4).** `degC/s`, `degC*m`, `1*degC`, `degC^2` and `J/degC` throw `UnitParseError` unless parsed with `{ affine: 'difference' }`; `unit.to(target, { reading: 'difference' })` converts a temperature interval with no offset shift.
- **TypeScript raised to `^7.0.2` across all 25 manifests.** This monorepo hit both
  TS 7 blockers, in 23 packages at once.

  **Build:** 22 packages moved from `tsup --dts` to `tsup` + `tsc -p
  tsconfig.dts.json`. tsup emits declarations via `rollup-plugin-dts`, which needs
  TypeScript's programmatic Compiler API -- TS 7.0 does not ship it (expected in 7.1).
  tsup's bundling is esbuild and unaffected. **The pattern was not invented: `functions/`
  already did exactly this**, so its `tsconfig.dts.json` is the template and there is
  still one way to build declarations here, not two.

  **Lint:** ESLint replaced by `oxlint`, at the root and in all 22 packages that had
  their own lint script. oxlint resolves the root `.oxlintrc.json`, so the rule set
  lives in one place instead of 23. `no-unused-vars` (`^_` patterns) stays an error;
  `no-explicit-any` stays a warning; the AssemblyScript and `.d.ts` exclusions carry
  over verbatim.

  **Three sweeps missed things that only checking caught:**
  - `core`, `plot` and `workbook` set `dts: true` in `tsup.config.ts` rather than on
    the command line, so a scan for `--dts` skipped them.
  - Those three also have MULTIPLE entries (`internal.ts`, `render-file.ts`,
    `cli.ts`, `run-worker.ts`). A declaration config including only `src/index.ts`
    built fine and silently omitted `dist/internal.d.ts`, which broke `expression`
    downstream with TS7016.
  - `packages/workerpool` has an ambient `src/workerpool.d.ts` declaring an untyped
    dependency. It is not reachable from the entry files, so a narrow `include`
    dropped it -- and the declaration build failed while `tsc --noEmit` passed.

- **`types: ["node"]` added to 19 tsconfigs.** TypeScript 7 does not auto-include
  `node_modules/@types`; without it `packages/workerpool` failed with `Cannot find
  name 'require'`/`'process'`, which then surfaced as misleading TS7016/TS2339 errors
  about an unrelated dependency.

### Fixed

- **`isNode(indexed && indexed)` in `expression/src/node/FunctionNode.ts`** -- a
  duplicated operand that always evaluates to `indexed`. Found by oxlint's
  `const-comparisons` rule, which the previous config did not have.
- **Two unused test-file bindings** (`gpu/tests/context-mocked.test.ts`,
  `expression/tests/access.test.ts`), now `_`-prefixed to match the project's own
  ignore pattern.

### Known

- **`no-eval` (10 hits) and `erasing-op` (4) are WARNINGS, not errors.** Every
  `no-eval` is in `packages/workerpool/src/worker.ts`, which deserialises function
  bodies to run them in workers -- that is what the package does. `erasing-op` flags
  `x * 0` patterns in a maths library, which need a human read rather than a blanket
  fix. Left visible rather than silenced or force-fixed.

### Changed

- **`engines.bun` raised from `>=1.2.0` to `>=1.4.2`,** matching the `packageManager`
  field which already said `bun@1.4.2`. The two had drifted, so the manifest declared
  a floor two minor versions below the toolchain it actually pins.

- **TypeScript stays at `^5.3.0`: TypeScript 7 is BLOCKED here TWICE over.** `tsup`'s
  declaration emitter crashes on it (`useCaseSensitiveFileNames`; upstream tsup #1405
  and #1408) and `typescript-eslint` refuses it outright
  (`typescript-eslint does not support TS 7.0.`). Both trace to TS 7.0 shipping
  without the stable programmatic Compiler API, expected in 7.1.

### Removed

- **`docs/Architecture/dependency-layers.json` and `docs/Architecture/unused-analysis.json` are no longer tracked.** The external `repo-tools map` wrote them, and the pre-commit hook staged them with the folder. No generator, consumer or gate of this repository uses them, so they went stale. `.gitignore` now names both. `repo-tools map . --out=<tmp>` gives a current copy of each, and that copy of `unused-analysis.json` holds the list of unused exports that repo-tools measures.

### Fixed

- **Dependabot switched back from the `bun` ecosystem to `npm`.** The Bun migration (#274)
  pointed it at `bun`, but Dependabot's bun support parses only `bun.lock` lockfileVersion 1
  while Bun 1.4.2 writes 2, so the first run after the merge failed with
  `Unsupported bun.lock 'lockfileVersion' 2` and no dependency update could be proposed.
  Already diagnosed and fixed twice in this fleet (deepthinking-mcp `524ada7f`, fzf-mcp
  `387ee494`); Phase 1 re-introduced it here.
  Worth stating plainly because of how it hides: security **alerts** keep working (they are
  dependency-graph based), so nothing turns red — it is automated **remediation** that dies, and
  "0 open PRs" then reads as health when it partly means Dependabot cannot open one.
  `bun.lock` remains authoritative and is regenerated by `bun install`; the npm ecosystem updates
  `package.json` ranges only, so there is no second lockfile.

### Fixed

- **Release workflow: pin npm >= 11 too (completes the fix below).** `release.yml` runs its own
  `npm ci` on Node 22 and failed on the identical `edgesOut` git-dep-prepare crash immediately
  after the CI fix landed -- the fix had been applied per-file rather than per-repo, so the one
  workflow not named `ci.yml` was missed. Every workflow in the repo that runs `npm ci` is now
  pinned; verified by grep, not by memory.
- **CI: pin npm >= 11 before `npm ci` (all four jobs).** The `Test (22.x)` leg failed three
  consecutive runs on an unchanged SHA with `git dep preparation failed` /
  `Cannot read properties of null (reading 'edgesOut')`. Root-caused to npm 10's arborist
  crashing while preparing a git dependency: npm runs a nested `npm install --force` for
  `github:danielsimonjr/workerpool`, and npm 10 throws where npm 11 succeeds. Reproduced
  deterministically outside CI (`npx npm@10 install github:danielsimonjr/workerpool` fails with
  the identical error; npm 11 exits 0), which is what distinguished it from the unrelated npm
  advisory-endpoint incident happening the same morning. Only the Node 22 leg was affected
  because the Node 20 leg's bundled npm predates the regression -- so it presented as a flaky
  install for a day when it is in fact deterministic and client-version-specific.
  This fixes the trigger; the underlying fragility (a git dependency has no integrity check and
  its nested prepare resolves with no lockfile, so its transitive tree floats) is unchanged and
  is a dependency-strategy decision, not a CI one.

### Released

- **`@danielsimonjr/mathts-core@0.14.3` published to npm** (release PR #273). The registry had
  been two versions behind at 0.14.1: 0.14.2 was version-bumped but never published, so the
  gap was not visible from the repo alone -- only from comparing every workspace manifest
  against the registry.
  Built explicitly before publishing. These packages define no `prepublishOnly`, so
  `npm publish` ships whatever already sits in `dist/` without building it.
  **Verified against the registry, and it took two instruments to get the truth.**
  `npm publish` printed `+ @danielsimonjr/mathts-core@0.14.3` while `npm view` still reported
  **0.14.1**. The registry endpoint itself resolved it -- `dist-tags.latest` = 0.14.3, published
  2026-09-02T04:15:48Z -- and `npm view --prefer-online` then agreed. **`npm view` serves a
  stale cache immediately after a publish**; trusting it would have reported a failed publish
  that had in fact succeeded, and invited a pointless republish.

### Fixed

- **CI could not run on a bot-pushed branch, so the Changesets release PR was permanently
  ungaugeable.** `ci.yml` fired only on `push` and `pull_request`. GitHub's recursion guard
  suppresses both for a branch pushed with `GITHUB_TOKEN`. Added `workflow_dispatch` (gauge any
  branch on demand) and a nightly `schedule` at 07:00 UTC (exercise `main` regardless of who
  pushed it). This closes on MathTS the same gap already closed across the other six owned repos;
  MathTS had been missed.

  **Correction, same day:** this change is right, but the cause first committed with it was not.
  The Changesets release PR sat at `BLOCKED` with all five required contexts (`Coverage`,
  `Browser (WebGPU smoke)`, `Test (20.x)`, `Test (22.x)`, `Compile & Lint`) absent, and that was
  attributed to the recursion guard. It was not: the run existed, and its conclusion was
  **`action_required`** -- the workflow-approval gate for a bot-authored pull request, which
  presents as the identical zero-jobs / missing-contexts shape. The discriminator is the run's own
  conclusion, and it was readable before the theory was written. The remedy is
  `POST /actions/runs/<id>/approve`, not a trigger change.

### Added

- **Risch Layer 3** (`functions/src/cas/layer3.ts`): Hermite reduction + Rothstein–Trager /
  residue-formula integration for rational functions with degree-≥3 irreducible denominators
  (and repeated positive-discriminant quadratics). `1/(x^3-2)` and `1/(x^3+x+1)` now return
  closed forms that differentiate back to the integrand. `1/(x log x) → log(log x)`.
- **Spheroidal wave functions**: `spheroidalLambda` / `spheroidalAngular` / `spheroidalRadial`
  / `ferrersP` (prolate angular characteristic values and `S_mn(c, η)` via the
  associated-Legendre expansion).
- **Workbook `--expect-hash`**: `mtsw run --expect-hash <sha256>` is an optimistic lock —
  refuse to execute if the file's SHA-256 does not match.
- **SVG math typesetting**: `mathMLToSVG` wraps MathML in an SVG `foreignObject`.
- **Public-API smoke coverage**: representative (and heuristic) calls across the functions,
  core, matrix, workbook, expression, tensor, autograd, plot, gpu, parallel, and compat
  export surfaces so `test:coverage` exercises nearly every published function.

### Fixed

- **Root vitest aggregate no longer crashes on VERSION-bearing packages.** `npx vitest run`
  and `test:coverage` import `core`/`plot`/`workbook` source directly; without the per-package
  tsup `define` those modules threw `ReferenceError: __PKG_VERSION__ is not defined` (20 test
  files). Root `vitest.config.ts` now applies a small transform plugin that injects each
  package's version from its nearest `package.json`, matching the per-package vitest configs.

### Security

- **Workbook code cells: regression tests for the expression sandbox.** `executor.test.ts` now
  asserts that `import(...)` and `f(x) = …` assignments are rejected when evaluated through the
  workbook executor (the path `.mtsw` notebooks actually use).

### Fixed

- **The documented `esbuild` advisory was WITHDRAWN, and was the wrong one.** `CLAUDE.md` named
  `GHSA-gv7w-rqvm-qjhr` and carried its rationale — that the exploit *"needs a malicious
  `NPM_CONFIG_REGISTRY` at install time"*. That advisory is **withdrawn**, and describes a different
  vulnerability from the one `npm audit` reports. The live one is `GHSA-g7r4-m6w7-qqqr` (**low**):
  arbitrary file read when running esbuild's **development server** on Windows. `tsup` uses the
  build API and never starts that server, so the vulnerable path is unreachable — that is the
  correct reachability argument, and it was not what was written down. A security note reasoning
  about the wrong advisory is worse than no note: it reads as a considered acceptance while covering
  nothing that is open.
  Also recorded, measured rather than assumed: the root `overrides` reach `node_modules/esbuild`
  (0.28.1) but **not** `tsup/node_modules/esbuild` (0.27.7), and an in-range fix **does** exist —
  `0.27.0`–`0.27.2` sit below the `0.27.3` vulnerable floor. Applying it is blocked by an unrelated
  pre-existing `ERESOLVE`, so it is *untested* rather than *unavailable*; the previous note implied
  no in-range fix existed.

- **The weekly dev-dependencies PR is no longer permanently red.** Every group PR pulled
  typescript 7.x, which `npm ci` rejects with ERESOLVE because
  `@typescript-eslint/eslint-plugin` (8.68.0, current stable) still declares
  `peer typescript ">=4.8.4 <6.1.0"`. One blocked package held back the other 19 updates in the
  group (PR #265). Dependabot now ignores **major** typescript updates only; 6.x minor and patch
  updates still flow. Remove that ignore when typescript-eslint raises its ceiling, and bump
  typescript and typescript-eslint together in one PR.

- **Architecture Verification claims refreshed after the #263 release.** `totalTypeScriptFiles`
  1880 -> 1881 and `totalLinesOfCode` 332049 -> 332379 across six documents. `totalExports` was
  already correct at 7620.

### Fixed

- **Architecture Verification blocks were stale; the drift gate is green again.** Six documents
  claimed `totalTypeScriptFiles` 1824, `totalExports` 7564 and `totalLinesOfCode` 333583, against
  an actual 1880 / 7620 / 332049 — about 56 files of real growth since the blocks were last
  written. Checked rather than assumed: running discovery both by git file list and by filesystem
  walk gives 1880 and 1882, so the gap is code drift and not a change of instrument.
  Regenerate with `npm run docs:deps`; check with
  `repo_map.py check . --docs docs/Architecture`.

### Fixed

- **The Release workflow could not create a version PR** — `@changesets/cli` bumped to
  `^3.0.0`. `changesets/action` had been upgraded to v2.0.0 while the CLI stayed on
  `^2.27.0`, and action v2 refuses CLI v2 outright: *"This version of the Changesets action
  is designed to work with Changesets CLI v3."* The Release job therefore failed on every
  push to `main`, which is why the standing `chore: release packages` PR (#209) went stale.
  A companion-version pair upgraded on one side only — bump both together.
- **Branch protection on `main` required two status checks that no longer exist.**
  `Build & Test (20.x)` / `Build & Test (22.x)` were renamed to `Test (20.x)` / `Test (22.x)`
  by `104a1c90`, but the protection rule was never updated, so two required contexts could
  never report and **every pull request was permanently `BLOCKED`** — which is the real
  explanation for the 41-PR backlog. Required contexts now match the emitted job names, and
  `Compile & Lint` was added: typecheck and lint were previously **not gating merges at all**.

- **`derivative()`'s `order` option was silently removed, along with the test that proved it
  worked.** `{ order: 0 }`, `{ order: 2 }` and `{ order: 3 }` all returned the **first**
  derivative, and a negative or non-integer `order` was accepted instead of throwing. Both
  the loop and the `TypeError('Option "order" must be a non-negative integer')` guard are
  restored.
  - **`simplify` also regressed.** `options.simplify !== false` had become a truthiness test,
    so any options object omitting `simplify` — including `{ order: 2 }` — silently returned
    an unsimplified tree (`3 * 1 * x ^ (3 - 1)` rather than `3 * x ^ 2`), contradicting the
    `{ simplify: true }` default used when no options are passed.
  - **Root cause, and why CI never caught it:** both entered in `d25f00a9` — *"Fix dynamic
    code execution vulnerability in CAS evaluator"* — a 56-file commit (+3,059/−4,492) whose
    only parent is PR #153's merge commit and which **deleted 6 test files**, including
    `functions/tests/derivative.test.ts`. The capability and its evidence were removed
    together, so the suite stayed green. Three of those six test files were restored weeks
    later by PRs #203/#204/#205; the remaining three are restored here
    (`derivative.test.ts`, `matrix/tests/backends/ParallelBackend.test.ts`,
    `matrix/tests/parallel-matrix.test.ts` — 426 lines).
  - `ParallelBackend.ts` (370 lines) and `parallel-matrix.ts` (1,078 lines) had **no test
    coverage at all** in the interim: the commit deleted their tests but kept the source,
    which continued to ship.
  - The restored `derivative.test.ts` fails against the regressed implementation and passes
    against the fix, so it gates the behaviour rather than merely documenting it. The genuine
    security fix from that commit (`functions/src/typed/cas.ts`, removing an
    `evaluate(tensorDef, scope)` dynamic-evaluation path) is untouched.

- **`Complex.fromPolar(Infinity, 0)` is `Infinity+0i`, not `NaN`.** IEEE 754 makes
  `Infinity * 0` a NaN, so `fromPolar` (and therefore `z^w` for a denormal positive
  real raised to a negative power) returned `NaN` on the imaginary part. Restore the
  signed-zero trig component when the magnitude is infinite and `cos`/`sin` is
  exactly 0. Pinned by the CI counterexample
  `pow(Complex(5e-324, 0), -0.953…)` that was failing `toBeCloseTo(NaN, NaN)` on
  `main`.

### Security

- **Expression object literals go through `setSafeProperty` at parse and compile.**
  `{__proto__: …}` assigned into a plain object during parse, which sets
  `[[Prototype]]` rather than creating an own key. `ObjectNode._compile` also wrote
  `obj[key] =` directly, bypassing the sandbox helper the tree-walking compiler
  already used. Both paths now fail closed.
- **Workbook chart-spec YAML uses the pollution guard.** `validate` / SVG render
  parsed visualization-cell YAML without walking for `__proto__`/`constructor`/
  `prototype`. New `parseYamlSafe` is the fail-closed entry; `importWorkbook` now
  rejects polluted input before the serialize round-trip.

### Changed

- **CI is a compile gate plus parallel test/coverage/browser.** Coverage and the
  browser smoke no longer wait for the full Node 20+22 test matrix. Workflows pin
  `actions/checkout` / `setup-node` / `codecov-action` to SHAs, run with
  `contents: read`, and add `docs:functions:check`,
  `check:browser-safety`, and `npm audit --audit-level=high`. Dependabot no longer
  targets the phantom `/packages/{core,matrix,workbook}` directories (the real
  packages live at the repo root; those jobs were failing weekly).

### Removed

- Deleted 13 stale source files that sat on disk, were never in any commit, and had made the
  repo **uncommittable**: the `check:file-census` pre-commit hook correctly rejected every
  commit while they were present, which is how a routine lockfile bump surfaced them.

  They are leftovers from two *completed* consolidations, not lost work:

  - `expression/src/{error/MathjsError,utils/switch,utils/bignumber/formatter}.ts`,
    `functions/src/{error/MathjsError,utils/bignumber/formatter}.ts` and their three tests
    predate the move onto `@danielsimonjr/mathts-core/internal`. `core/src/switch.ts`,
    `core/src/bignumber-formatter.ts` and `core/src/error/MathjsError.ts` are the tracked
    canonicals, **no file under `expression/src` or `functions/src` imports the local
    copies**, and the census flagged three of them as orphans outright. The repo says so in
    its own words — `functions/tests/dedup-bucketB-equivalence.test.ts` records that these
    copies "became thin re-export shims of core and were deleted".
  - `docs/Architecture/Workbook/*.ts` is an earlier prototype of the tracked `workbook/`
    package (25 files; its `cli.ts` is 1,471 lines against the prototype's 676).

  Committing them would have resurrected code that was deliberately removed. Also drops three
  tracked `.d.ts.map` files whose `.ts` sources were never in git — generated artifacts swept
  in by a build step, which is the tell that first exposed the whole inconsistency.

### Security

- `js-yaml` 4.3.0 -> 4.3.1 in the ROOT lockfile, clearing the last open alert here. PR #207
  patched only `tools/create-dependency-graph/package-lock.json`; the same advisory applied
  to both manifests and the root one was left behind.


### Added

- **Architecture docs are now drift-gated.** Every authored document under `docs/Architecture/`
  carries a `## Verification` block naming the metrics it depends on, so `repo_map.py check`
  fails when the code moves underneath them. Nothing verified these documents before.

  **Reachability metrics are deliberately absent from those blocks.** `repo_map` treats this repo
  as a single package and finds **0 entry-point roots** for the workspace umbrella, so
  `reachableFiles`, `dormantFiles`, `orphanedFiles` and `testOnlyFiles` would be artifacts of that
  empty root set rather than measurements — it emits a warning saying exactly that. CDG runs in
  monorepo mode with per-package roots and remains authoritative for reachability; the blocks say
  so and point at `FILE_INVENTORY.md`. The two tools disagree by scope, not correctness.

  `COVERAGE_POLICY.md` and `duplicate-backlog.md` carry an explicit
  `<!-- repo-map:no-verification -->` opt-out instead: a policy document and a working list make
  no repo-wide metric claim. The opt-out is visible in the source, never inferred from a missing
  section.

- **`npm run docs:deps:full`** — regenerates every report including `TEST_COVERAGE.md`, which
  needs `--include-tests`. Plain `docs:deps` silently omits it, so that file could only be
  refreshed by a manual invocation nobody would guess: a staleness trap in itself.

### Changed

- **CDG now emits a do-not-edit banner** at the top of all eight generated Markdown reports
  (`DEPENDENCY_GRAPH`, `FILE_INVENTORY`, `TEST_COVERAGE`, `duplicate-symbols`, `unused-analysis`,
  `wasm-pairing`, `parallel-pairing`, `webgpu-pairing`), carrying the drift gate's
  `<!-- repo-map:no-verification -->` marker and naming the regeneration command. Emitted by the
  generator rather than added by hand: a hand-added marker survives only until the next
  regeneration, and then the gate fails a cycle later looking like a new bug.


### security: clear the vitest critical — a stale LOCK, not a loose range

Four open advisories, all resolved in the lockfiles rather than by loosening anything:
**`@vitest/browser`** (critical — arbitrary file read/execute while the Vitest UI server listens),
**`postcss`** (high), and **`tar`** in both `tools/*/package-lock.json` (medium).

**The manifests already permitted the fix.** Root declared `@vitest/browser ^4.1.7`, which admits
4.1.10 — the lock had simply resolved 4.1.8 and npm will not move a resolution that still satisfies
its range. Same shape as the json-render strand: *manifest fixed, lock not*, and reading the manifest
would have reported the repo healthy.

Neither `npm update` nor `npm audit fix` could move it, and the reason is worth recording:
**`@vitest/browser@4.1.10` peers on `vitest@4.1.10` exactly**, so the whole `@vitest/*` set has to
move in lockstep — and any one of the 23 workspaces holding a lower floor pins the entire tree.
Raising the root alone produced `ERESOLVE`. The floor is now `^4.1.10` across the root and all 23
workspaces, which is the only state npm can satisfy.

Verified against **installed** `node_modules`, not the lock: `vitest` 4.1.10, `@vitest/browser`
4.1.10, `postcss` 8.5.25; `tar` 7.5.16 → 7.5.22 in both tool lockfiles.

⚠ Noted, not changed: `docs/Architecture/Workbook/package.json` declares `vitest ^3.2.6` and is
**not** a declared workspace — the globs are `packages/*` plus named directories and it matches
neither. It is a documentation fixture that the dependency graph will index like a real manifest.
See `reference_doc_fixture_manifests_alert_forever`.

### ci(release): make the Release workflow versioning-only — it must never publish

`release.yml` ran `changesets/action` with `publish: npx changeset publish` on every push to
`main`. That input makes the action dual-purpose: with pending changesets it opens the version PR,
but with **none** pending it runs the publish command — so an ordinary commit tried to push all 24
packages to npm.

It failed **every single time it had something to publish** — 4 runs, each one a version-bump
commit (2026-07-16, two on 07-21, 07-27); the other 176 runs were "green" only because the
registry already had those versions and `changeset publish` no-op'd. On 2026-07-27 it also **raced
a local publish** for the same version numbers.

The failure was not simply a missing secret. `NPM_TOKEN` was empty, but the workflow also granted
`id-token: write`, so changesets **skipped the empty token and fell back to npm trusted publishing
over OIDC** (`No NPM_TOKEN found, but OIDC is available`) before dying `ENEEDAUTH`. A permission
granted "just in case" selected a different, equally dead code path.

Publishing is deliberately a **local, manual step** — only one machine holds a valid npm token, and
that is where releases are cut and verified against the registry. CI's job is the gate, not
delivery.

- **Removed** the `publish:` input, `NODE_AUTH_TOKEN`/`NPM_TOKEN` env, `id-token: write`, and
  `setup-node`'s `registry-url` (which exists only to write a publish-time `.npmrc`).
- **Removed** the build step — `changeset version` only rewrites `package.json` + `CHANGELOG.md`;
  building was for the publish that no longer happens here. `ci.yml` remains the workflow that
  builds and tests.
- **Kept** the half that is genuinely in use: opening the `chore: release packages` PR from pending
  `.changeset/*.md` files.
- Job renamed `Release` → `Version`, and a header comment records why re-adding a publish step
  would be a regression.

### feat(functions): positive-discriminant quadratic integration (Risch Layer 2)

- **`symbolicIntegral` / `integrate`** now integrate rational functions whose denominator has a
  **positive-discriminant irreducible quadratic** factor (irrational real roots, e.g. `1/(x^2-2)` →
  `√2/4·log|x-√2| − √2/4·log|x+√2|`), which Layer 1 declined. Covers non-monic (`1/(2x^2-3)`), shifted
  (`1/(x^2+x-1)`), non-trivial numerators, and denominators mixing negative- and positive-discriminant
  quadratics.
- **Method:** a small exact **quadratic-surd** type (`a + b√Δ`, one radicand per factor) factors the
  quadratic over ℝ and emits `A·log|x-r₁| + B·log|x-r₂|` with `rᵢ = (−b±√Δ)/(2a)`. Reuses Layer 1's
  parse / partial-fraction machinery; only a surd type + one `integratePFTerm` branch were added.
  Differentiation-verified. **Repeated** positive-discriminant quadratics and degree-≥3 irreducible
  denominators still return the marker (general Rothstein–Trager / transcendental Risch — future
  layers, which need algebraic-number-field arithmetic).

### fix(functions): Landau–Mignotte bound — use the coefficient 2-norm, not the leading coefficient

- **Critical correctness fix to the polynomial factorizer** (`factorUnivariateZ`, shipped in 0.58.0):
  the Landau–Mignotte factor-coefficient bound used only `|lc|` instead of the polynomial's Euclidean
  coefficient norm, so a polynomial whose interior/constant coefficients dwarf its leading one was
  **wrongly reported irreducible** — `factorUnivariateZ(x^2-10000)` returned it whole (lc=1, but the
  true factors `x±100` have coefficient 100, far above the ~8 bound), because the Hensel lift target
  `p^k` came out too small and recombination missed the factors. Now uses `2^deg·‖f‖₂`.
- **Impact:** corrects univariate factorization, the multivariate Kronecker path, and rational-function
  integration for any large-coefficient input. Was masked in the public `factor()` by its rational-root
  fast path, but live for `casFactor` and direct engine consumers. Found by the Risch Layer 2
  adversarial review; regression: `x^2-10000`/`x^2-10^6` split, `x^2-9999` stays irreducible.

### feat(functions): complete rational-function integration (Risch Layer 1)

- **`symbolicIntegral` / `integrate`** now integrate any rational function `p(x)/q(x)` over ℚ whose
  denominator factors into linear + irreducible-quadratic factors, in closed form: `1/(x^2+1)` →
  `atan(x)`, `(3x+2)/(x^2+1)` → `(3/2)·log(x^2+1) + 2·atan(x)`, `1/((x-1)^2(x+2))` (repeated linear),
  `x^3/(x^2+1)` (improper → polynomial part + log), content>1 denominators (`1/(2x^2+2)`). Previously
  these returned an unevaluated `integral(...)` marker.
- **Method (the rational-function case of Risch):** parse → polynomial-part division → factor the
  denominator via the #7 engine (`factorUnivariateZ`) → exact-ℚ partial fractions (Gauss–Jordan over
  bigint rationals) → per-factor closed form (log for linear, `arctan`+`log` via completing the square
  for irreducible quadratics, reduction formula for repeated quadratics). Exact rational arithmetic
  throughout; surds appear only in the final `sqrt(...)` rendering.
- **Honestly bounded (ADR):** denominators with a **degree-≥3 irreducible factor** or a
  **positive-discriminant quadratic** (real irrational roots → real `log`/`atanh`, e.g. `1/(x^2-2)`)
  still return the marker — those need the Rothstein–Trager / transcendental Risch layers (documented
  follow-ups). A final adversarial review caught and fixed a Critical case here: irreducible-over-ℚ
  does **not** imply negative discriminant, so a discriminant guard was added rather than emit a wrong
  `arctan` answer.
- **Verified by differentiation** (the implementation-independent oracle: `d/dx F == f`) plus sympy
  form-comparison; existing `symbolicIntegral` behavior preserved (345-test regression), one gap test
  upgraded from a stale marker assertion to differentiation-verified integration.

### feat(functions): complete multivariate polynomial factorization over ℤ/ℚ (Kronecker) — completes #7

- **`factor(expr)` / `casFactor(expr)`** now factor **multivariate** integer polynomials completely
  into irreducible factors over ℤ/ℚ, not just the previous content/monomial/difference-of-squares
  subset: `x^2 - y^2` → `(x-y)*(x+y)`, `(x+y+1)(x+2y+3)` expanded → its two linear factors,
  `(x+y)^2*(x+2y)` with multiplicity, three-variable products, non-primitive inputs
  (`2*x^2*y-2*y` → `2 * y*(x-1)*(x+1)`). Irreducible multivariate polynomials (`x^2 + y^2`) are
  returned unchanged. Together with the univariate Zassenhaus engine, this **completes A-list #7 —
  polynomial factorization over ℤ/ℚ, univariate and multivariate**.
- **Method — Kronecker substitution** (ADR: chosen over Wang/EEZ for v1). Each variable `xₖ` is mapped
  to `x^{bₖ}` with `bₖ = ∏_{i<k}(degᵢ+1)`, reducing the multivariate polynomial to a **univariate**
  image factored by the shipped Layer-1 `factorUnivariateZ`; true factors are recovered by
  **recombination** — enumerate subsets of the univariate factors, back-substitute (mixed-radix, with
  an invalid-carry reject), and keep a candidate **iff it exactly divides** over ℤ (`multiExactDivide`
  is the sole arbiter, so no unverified factor is ever emitted). Multiplicity is captured by repeated
  division. This reuses Layer 1 rather than adding the multivariate-Hensel / leading-coefficient
  machinery Wang/EEZ needs — correct and self-contained; Wang/EEZ is the documented future
  performance upgrade.
- **`bigint` throughout** the new engine (`functions/src/typed/factorization/{multi-poly,kronecker,kronecker-factor}.ts`);
  a `MultiPoly` sparse-distributed representation with exact multivariate division.
- **Caps:** a substituted-degree cap (2000) and a 24-factor recombination cap; beyond either, `factor`
  returns via the existing fast path and logs — never a wrong answer or a hang.
- **Routing:** `factor()`'s ≥2-variable branch keeps the content/monomial/difference-of-squares fast
  path **byte-identical**, and supersedes it with the complete Kronecker factorization only when the
  latter yields strictly more irreducible factors (a reducible cofactor left whole). 346-test
  algebra/cas regression unchanged.
- Oracle-pinned against **sympy `factor_list`** (unit tests + a 320-case randomized adversarial review
  with exact bigint reconstruction: 0 soundness failures, 0 reducible-emitted-whole, 0 missed
  multiplicity).

### feat(functions): complete univariate polynomial factorization over ℤ/ℚ (Zassenhaus)

- **`factor(expr)` / `casFactor(expr)`** now factor any single-variable integer polynomial
  **completely into irreducible factors over ℤ/ℚ**, replacing the previous rational-linear-root-only
  path. New capability: `factor('x^4-1')` → `'(x - 1)*(x + 1)*(x^2 + 1)'`, `factor('x^4+3*x^2+2')`
  → `'(x^2 + 1)*(x^2 + 2)'`, repeated factors and irreducible higher-degree factors are captured, and
  polynomials irreducible over ℚ (`x^4 + 1`, `x^2 + x + 1`) are returned unchanged — matching sympy.
- **Engine — the Zassenhaus algorithm** (`functions/src/typed/factorization/`, `bigint`-only):
  integer content + **Yun square-free decomposition** → factor **mod a good prime** (distinct-degree +
  deterministic **Cantor–Zassenhaus** equal-degree, no `Math.random`) → **Hensel lift** to `pᵏ >
  2·Landau–Mignotte` via a multifactor factor tree → **subset recombination** by exact division over
  ℤ. Non-monic inputs use the **leading-coefficient method** (`4*x^2-9` → `(2*x-3)*(2*x+3)`).
- **bigint throughout** by necessity: `pᵏ` exceeds 2⁵³ during Hensel lifting for moderate degrees, so
  float64 would silently corrupt the lift. Coefficients are exact at every step.
- **Cap:** recombination is bounded at 24 modular factors (Zassenhaus is worst-case exponential in the
  factor count); beyond it the square-free level is returned whole and a notice is logged — never a
  silently dropped factor. van Hoeij/LLL recombination is a documented future upgrade.
- **Routing:** `algebra.ts`'s `factor` keeps its cheap fast-paths (content, monomial, rational-linear)
  and routes only the residual higher-degree work into the engine, so all previously-correct outputs
  stay byte-identical (346-test algebra/cas regression suite unchanged). A rational-root-plus-irreducible
  remainder now renders without redundant unit coefficients (`(x^2 + x + 1)`, not `(1*x^2 + 1*x + 1)`).
- **Multivariate** factorization (Wang/EEZ) is unchanged — the follow-up Layer 2 effort.
- Oracle-pinned against **sympy `factor_list`** (v1.14.0) throughout: cyclotomics, Swinnerton-Dyer-style
  recombination stress, repeated factors, non-monic multi-factor inputs, irreducible polynomials.

### feat(functions): halfspace intersection — vertex enumeration of a bounded polytope

- **`halfspaceIntersection(halfspaces, interiorPoint)`** — given halfspaces `A·x + b ≤ 0` and a
  strictly **interior** point, returns the `vertices` of the bounded polytope plus `incidences`
  (which halfspaces are tight at each vertex). Completes the computational-geometry engine: the
  V-representation ⇢ H-representation direction was the one piece the hull/Delaunay/Voronoi sweep
  left unshipped.
- **Convention** matches `scipy.spatial.HalfspaceIntersection`: each row is `[a_1, …, a_d, b]`
  denoting `a·x + b ≤ 0` (SciPy's stacked `[A | b]`). To express `a·x ≤ c`, pass `[a…, −c]`.
- **Method — the dual-hull route.** With a strictly interior `x₀`, each halfspace maps to a dual
  point `yᵢ = aᵢ / −(aᵢ·x₀ + bᵢ)`. The convex hull of `{yᵢ}` is the polar dual, so **each dual-hull
  facet corresponds to a primal vertex** — recovered by solving the `d × d` system `aᵢ·x = −bᵢ` over
  the `d` halfspaces spanning that facet. Redundant halfspaces map to interior dual points and
  contribute no vertex, exactly as SciPy discards them. Reuses the maintained `convexHull`
  (monotone-chain / QuickHull) — no new hull engine.
- **Boundedness** is decided structurally: the polytope is bounded **iff** the dual-space origin lies
  strictly inside `conv{yᵢ}` (equivalently, the normals `aᵢ` positively span `ℝᵈ`). Unbounded input
  throws, mirroring SciPy's `QhullError`; 2-D vertices are returned counter-clockwise.
- **Scope: 2-D and 3-D.** `d > 3` throws a clear error naming what the general case needs (an n-D
  hull or the double-description method) rather than half-shipping a wrong answer.
- **All tolerances are relative, and the dual cloud is normalised to unit scale.** A halfspace row
  `[a, b]` may be multiplied by any positive constant without changing the inequality, and polytope
  coordinates carry units — so every threshold is applied to a scale-free quantity: the facet
  singularity test compares against the **Hadamard bound** (product of row norms); the boundedness
  test divides each facet's cross/dot product by its edge length / normal magnitude, making it a true
  **geometric distance** (a merely *thin* facet — a legitimate near-degenerate vertex — no longer
  reads as "unbounded"); tightness and vertex dedup are scaled to the term and coordinate
  magnitudes. Code review caught the absolute-epsilon versions of all five: rows scaled by `1e-8`
  silently returned an **empty** vertex list, a 3-D cube of side 2000 threw a false `unbounded`, and
  side `1e6` collapsed the dual points enough to break the hull step itself. Pinned by regression
  tests across coordinate scales `1e-4 … 1e6` and row scales `1e-8 … 1e8`.
- Oracle-pinned against `scipy.spatial.HalfspaceIntersection`
  (`functions/tests/geometry-halfspace-oracle.test.ts`, 14 tests) — vertex sets matched
  order-independently, plus the implementation-independent invariant that every returned vertex
  satisfies all halfspaces and is tight on at least `d` of them. The regular-hexagon vertex set was
  verified **byte-identical** to scipy's.

### docs(functions): curated computational-geometry reference

- Added a **Computational geometry structures** table to `docs/api/functions.md` covering
  `convexHull` / `delaunay` / `voronoi` / `sphericalVoronoi` / `alphaShape` / `halfspaceIntersection`
  — these had only ever appeared in the generated index, never in a curated user-facing section.
- **Fixed a wrong signature**: `convexHull` was documented as `(pts) => number[][]`; it actually
  returns a structured `ConvexHullResult` (`{vertices, simplices, area, volume}`).

### feat(functions): Mathieu functions — characteristic values + angular functions

- **`mathieuA(n, q)` / `mathieuB(n, q)`** — the characteristic values `a_n(q)` (even, `ce_n`) and
  `b_n(q)` (odd, `se_n`, `n ≥ 1`) of the Mathieu equation `y'' + (a − 2q·cos 2x)·y = 0`, i.e. the
  values of `a` admitting a `2π`-periodic solution. **`mathieuCe(n, q, x)` / `mathieuSe(n, q, x)`** —
  the angular Mathieu functions `ce_n(x, q)` / `se_n(x, q)` (`x` in radians), summed from their
  Fourier coefficients.
- **Method — the symmetric tridiagonal eigenvalue problem.** Expanding the periodic solutions in a
  Fourier series yields a three-term recurrence among the coefficients — a symmetric tridiagonal
  eigenproblem in each of the four parity classes (`ce_{2m}`, `ce_{2m+1}`, `se_{2m+1}`, `se_{2m+2}`;
  DLMF §28.4). Eigenvalues (ascending) are the characteristic values; eigenvectors are the Fourier
  coefficients. Truncated at N=50 (coefficients decay super-exponentially) and solved by **reusing
  the maintained symmetric eigensolver in `@danielsimonjr/mathts-matrix` (`eig`)** — no new
  eigensolver.
- **Normalization / sign** — standard DLMF / Abramowitz & Stegun convention (identical to `mpmath`/
  `scipy`): `(1/π)∫₀^{2π} ce_n² = 1` (so `ce_0(x,0) = 1/√2`, `ce_n(x,0) = cos nx`, `se_n(x,0) =
  sin nx` for `n ≥ 1`), global sign fixed so the dominant Fourier coefficient is positive.
- **Oracle-pinned** against `scipy.special` (the installed `mpmath` 1.3.0 does not ship the Mathieu
  family; scipy uses the identical DLMF normalization, verified `mathieu_cem(0,0,0)=1/√2`):
  `a_n`/`b_n` relative error ≤ 1.2e-14, `ce_n`/`se_n` absolute error ≤ 7.8e-15 over `n ∈ 0..6`,
  `q ∈ {0.5, 1, 2, 5, 10}`; the `q → 0` limits `a_n, b_n → n²` and `ce_n → cos nx`, `se_n → sin nx`;
  and an implementation-independent ODE-residual check (`f'' + (a − 2q·cos 2x)·f ≈ 0`, residual
  ≤ 2e-7, finite-difference-limited). `functions/tests/gap-special-mathieu-oracle.test.ts`.

### feat(functions): constant-delay DDE solver `solveDDE` (method of steps + continuous extension)

- **`solveDDE(f, tspan, history, delays, options?)`** — solves the constant-delay **delay
  differential equation** `y'(t) = f(t, y(t), [y(t−τ₁), y(t−τ₂), …])` on `t ∈ [t0, T]` with a
  **history function** `φ(t)` giving `y(t)` for `t ≤ t0` (initial state `y(t0) = φ(t0)`) and one or
  more positive constant delays `τ_k`. Method: the standard **method of steps** — the adaptive
  **BS23** (Bogacki–Shampine 3(2)) embedded RK pair (the pair MATLAB `dde23` uses) with a
  **cubic-Hermite continuous extension** (C¹, O(h⁴) dense output built from the stored per-step
  `(t, y, y')`) as the history interpolant. Each delayed argument `y(t − τ_k)` is read from `φ` when
  `t − τ_k ≤ t0`, else from the dense output of the already-computed solution.
- **Step cap (the standard MOS constraint):** each step is capped at `h ≤ min(τ)`, which guarantees
  every delayed argument lies in already-accepted history — the method stays fully **explicit** (no
  implicit self-coupling). Adaptive local-error control still chooses `h` freely within that cap.
- **Discontinuity propagation:** `y'` generically jumps at `t0` (the history need not satisfy the
  DDE) and that low-order discontinuity propagates to `t0 + τ_k, t0 + 2τ_k, …`, smoothing one order
  at each. The integrator **lands exactly on each `t0 + m·τ_k` breakpoint** (steps are trimmed never
  to cross one), so no dense-output interval straddles a derivative jump.
- Supports **multiple constant delays** and **vector state**; `history` may be a function or a
  constant. Returns `{ t, y[t], yInterp }` where `yInterp` is the dense-output evaluator over
  `[t0, T]`; `y` is unwrapped to `number[]` for a scalar DDE, else `number[][]`. Plain-number state
  only. Lives in `functions/src/numeric/solveDDE.ts`; re-exported from `functions/src/typed/numeric.ts`.
- **Oracle-pinned (scipy has no DDE; Julia `DelayDiffEq` / MATLAB `dde23` are references), all
  implementation-independent** — `functions/tests/dde.test.ts` (14 cases): method-of-steps EXACT
  piecewise-polynomial solutions of `y'=−y(t−1)` over 3 delay intervals (max abs err **4.996e-16**,
  machine precision — cubic Hermite reproduces the piecewise polynomials exactly); growing
  `y'=y(t−1)` and two-delay `y'=−y(t−1)−y(t−2)` closed forms (~1e-7); linear-DDE **characteristic
  roots** of `s = a·e^{−sτ}` — real dominant root decay rate of `y'=−0.25 y(t−1)` matched to
  **−0.357403** and the complex principal-root period **4.698** / decay **−0.31818** of `y'=−y(t−1)`
  extracted from the dense output; breakpoint landing + C⁰ continuity + the `y″` jump at `t=1`;
  ODE-degeneration (τ=100 never bites → reduces to a plain ODE, cross-checked vs `solveODESystem`,
  Δ **2.4e-10**); callable-history and vector cases; input validation. All exact-form derivations
  independently verified (fine fixed-step MOS reference + scipy root solves).
- Part 3 (final) of the surfaced PDE/DAE/DDE ODE-family sub-projects — the trio is now complete
  (part 1 `solveParabolicPDE`, part 2 `solveDAE`).

### feat(functions): semi-explicit index-1 DAE solver `solveDAE` (BDF + coupled Newton)

- **`solveDAE(f, g, tspan, y0, z0?, options?)`** — solves the semi-explicit **index-1**
  differential-algebraic system `y' = f(t, y, z)` (differential `y`), `0 = g(t, y, z)` (algebraic
  `z`) on `t ∈ [t0, T]`. "Index-1" means `∂g/∂z` is nonsingular. Method: a **variable-step,
  variable-order (1–2) BDF** discretisation of `y'` (variable-step coefficients from the
  Lagrange-basis derivative, so BDF1/BDF2 work on the non-uniform adaptive grid); each step solves
  the **combined** nonlinear system — the BDF equation for `y` AND `g(t_{n+1}, y_{n+1}, z_{n+1}) = 0`
  — for `(y_{n+1}, z_{n+1})` by **Newton**, with the block iteration matrix
  `[[c₀I − ∂f/∂y, −∂f/∂z], [∂g/∂y, ∂g/∂z]]` (finite-differenced by default, or built from analytic
  blocks via `options.jacobian`) LU-solved through the shared matrix-package factorisation
  (`_factorSolver`, reused from `solveODE.ts`). Adaptive step size via a predictor/corrector local
  error estimate. The initial `z0` is treated as a **guess** and Newton-refined onto the constraint
  manifold `g(t0, y0, z0) = 0` (or solved from scratch when omitted). A **higher-index** input is
  detected as a singular `∂g/∂z` and reported (it is not silently integrated to garbage). Returns
  `{ t, y[t], z[t] }` (`y`/`z` unwrapped to scalars when the initial value was scalar). Plain-number
  state only. Lives in `functions/src/numeric/solveDAE.ts`.
- **Oracle-pinned** (scipy has no DAE solver, so every oracle is implementation-independent).
  Manufactured coupled DAE `y' = z − 2y`, `0 = z − (t+y)` (reduces to `y' = t − y`,
  `y = t − 1 + 2e^{−t}`): over `t ∈ [0,3]` at `tol=1e-9`, max abs error **2.35e-7** (both `y` and
  `z`). **Constraint residual `|g(t,y,z)|` ≤ 8.9e-16 at every output step** (machine zero — the
  defining DAE invariant; the algebraic block is solved exactly each step). Reduce-to-ODE
  cross-check vs an independent RK4 integration of `y' = t − y`: Δ **2.13e-7**. Classic **RC-circuit**
  index-1 DAE (`C·V' = i`, `i·R = Vs − V` → `V = 1 − e^{−t}`, `i = e^{−t}`), a **vector** system with
  non-identity `∂g/∂z = diag(2,1)`, consistent-`z0` auto-solve, inconsistent-`z0` refinement,
  analytic-vs-FD Jacobian agreement, and higher-index (singular `∂g/∂z`) detection all pinned. Tests
  in `functions/tests/dae.test.ts` (11 cases).
- Part 2 of the surfaced PDE/DAE/DDE sub-projects (part 1 was `solveParabolicPDE`; DDE remains).

### feat(functions): general 1-D parabolic PDE solver `solveParabolicPDE` (method-of-lines + BDF)

- **`solveParabolicPDE({ diffusion, advection?, source?, x0, x1, T, nx, u0, bcLeft, bcRight, tol?, maxStep?, times? })`**
  — solves the general 1-D parabolic PDE `u_t = D(x)·u_xx + c(x)·u_x + f(x, t, u)` on `x ∈ [x0, x1]`,
  `t ∈ [0, T]` by the **method of lines**: a uniform `nx`-point grid with the second-order central
  second/first differences semi-discretises the PDE into a **stiff** ODE system in the nodal values,
  integrated with the variable-order **BDF** stiff solver (`bdfSolve`) — implicit, so no explicit-Euler
  CFL step cap. Supports **Dirichlet** (`u = g(t)`) and **Neumann** (`u_x = g(t)`, second-order
  ghost-node closure) boundary conditions at each end; `D`/`c` may be constants or functions of `x`,
  `g` constant or a function of `t`. Returns `{ x, t, u[t][x] }` (full grid including boundary nodes);
  optional `times` interpolates the solution onto explicit output times. Lives in
  `functions/src/numeric/solveParabolicPDE.ts`.
- **Oracle-pinned.** Exact heat `u_t = u_xx`, `u(x,0)=sin(πx)`, Dirichlet 0 → `u = e^{−π²t}sin(πx)`:
  max relerr **1.27e-4** at `nx=81`, with **exactly O(h²)** spatial convergence (measured rate **2.000**
  across two grid halvings, 21→41→81→161). Manufactured reaction-diffusion (`u=e^{−t}sin(πx)`, derived
  source): relerr **1.19e-4**. Neumann insulated ends (`u=e^{−π²t}cos(πx)`): relerr **1.27e-4**.
  Cross-checked vs `scipy.integrate.solve_ivp(method='BDF')` on the identical MOL semi-discretisation
  (advection-diffusion): agreement to **≤ 1.0e-12** — confirming the MOL + BDF pipeline is wired
  correctly. Tests in `functions/tests/parabolic-pde.test.ts`.
- The legacy explicit-Euler heat-only **`solvePDE` is unchanged** (a shipped function's numerics are
  ADR-level); `solveParabolicPDE` is a distinct, additive public entry point.

### feat(functions): irregular Coulomb wave function `coulombG` (+ `coulombFG` bundle)

- **`coulombG(L, eta, rho)`** — the irregular Coulomb wave function `G_L(η, ρ)`, the second solution
  of the Coulomb radial equation, completing the `coulombF` (regular) sibling. Implemented by
  **Steed's continued-fraction method** (Barnett 1982 / DLMF §33.8): CF1 for `u = F′_L/F_L`
  (DLMF 33.8.1, real modified-Lentz), CF2 for `(G′+iF′)/(G+iF) = p+iq` (DLMF 33.8.2, complex
  modified-Lentz), then Steed recovery of `{F, F′, G, G′}` via the Wronskian `F′G − FG′ = 1`
  (DLMF 33.8.4–5). The sign of the regular solution is taken from the existing `coulombF` series.
- **`coulombFG(L, eta, rho)`** — returns the whole bundle `{ F, Fp, G, Gp }` in one pass (the four
  values satisfy `F′G − FG′ = 1` to machine precision by construction).
- Both live in `functions/src/special/wave-functions.ts`. Oracle-pinned vs `mpmath.coulombg`
  (dps=30): over a 192-point corpus (L ∈ {0,1,2,3}, η ∈ {−5,…,5}, ρ ∈ {0.5,…,20}) the Wronskian
  residual is **≤ 6.7e-16** and, at/above the turning point `ρ_tp = η + √(η²+L(L+1))`, the relative
  error is **≤ 6.9e-13**. Accuracy holds below 1e-6 down to ρ ≈ 0.15·ρ_tp; **validated domain**
  excludes the deep-sub-turning-point corner (large positive η with ρ ≪ ρ_tp, e.g. η = 5, ρ ≤ 1),
  where CF2 degrades — the well-known limit of Steed's method deep in the classically-forbidden
  region (documented in the `coulombG` docstring). Special value `G_0(0, ρ) = cos ρ` at machine
  precision. `G` is singular at `ρ = 0`, so `coulombG`/`coulombFG` throw for `ρ ≤ 0`.

### feat(functions): stiff-ODE breadth — BDF + Radau IIA methods for `solveODE`, adaptive `solveODESystem`

- **`solveODE(func, tspan, y0, { method: 'BDF' })`** — variable-order (1–5) variable-step backward
  differentiation, scipy `solve_ivp`'s default stiff method (NDF-enhanced). Faithful port of
  `scipy.integrate.BDF`: the difference-array representation `D`, quasi-constant step size
  (`change_D`), and simplified-Newton on the implicit `(I − c·J)` system. The general-purpose stiff
  workhorse, robust across a wide tolerance range.
- **`solveODE(func, tspan, y0, { method: 'Radau' })`** — 3-stage, 5th-order, L-stable Radau IIA
  implicit Runge-Kutta (scipy's `method='Radau'`). Real-arithmetic simplified-Newton on the full
  3n×3n collocation system (the matrix package's dense LU is real; scipy's complex-eigenvalue
  transform is an efficiency-only variant), with scipy's exact third-order embedded error estimate.
  High-order accuracy on very stiff systems.
- Both new methods live in `functions/src/numeric/solveODE.ts` (`bdfSolve`/`radauSolve`, module-level
  like `rosenbrockSolve`/`rodasSolve`), finite-difference the Jacobian by default or use an analytic
  one via `jac`, and reuse the matrix-package LU `_factorSolver`. Plain-number state only.
  Oracle-pinned vs `scipy.integrate.solve_ivp` (1.17.1): Robertson kinetics t=40 — BDF Δ≤2.2e-8,
  Radau Δ≤3e-10 (mass invariant `y1+y2+y3=1` exact); Van der Pol μ=1000 t=3000 — BDF Δ=9.5e-7,
  Radau Δ=3.3e-9; linear stiff exact closed forms (`e^-10`, `e^-1`) to <1e-6.
- **`solveODESystem`** gained an **adaptive** embedded RK45 (Dormand-Prince) default path with
  local-error control (scaled-RMS error under `tol`); passing an explicit `dt` still selects the
  legacy fixed-step RK4 (back-compat — the BVP shooting driver is unaffected). Pinned vs the exact
  harmonic oscillator and scipy RK45 Lotka-Volterra (~1e-6).
- Surfaced (scoped designs, not started): general 1-D parabolic PDE via method-of-lines onto the new
  BDF (`solvePDE` is explicit-Euler heat-only — ADR-level to change its method); index-1 DAE via BDF;
  DDE via continuous extension + history buffer. See `TODO.md`.

### feat(functions): computational-geometry engine — convex hull (2-D/3-D), Delaunay, Voronoi, spherical Voronoi, alpha shapes

- **`convexHull(points)`** — public, structured 2-D/3-D convex hull returning
  `{ vertices, simplices, area, volume }` (fields mirror `scipy.spatial.ConvexHull`:
  2-D `area` = perimeter, `volume` = enclosed area; 3-D `area` = surface area, `volume` = volume).
  2-D via Andrew's monotone chain (hull-vertex indices in CCW order); 3-D reuses the QuickHull
  kernel. Pinned vs `scipy.spatial.ConvexHull`: 2-D random-30 vertex set + area/perimeter to **1e-10**;
  3-D random-40 vertex set (20 verts) + volume/surface-area to **1e-8**; unit cube (vol 1, area 6)
  and tetrahedron exact.
- **`delaunay(points)`** — 2-D Delaunay triangulation → `{ simplices }`. Pinned by
  implementation-independent invariants (every input point is a vertex; triangles partition the hull
  to **1e-10**; the **empty-circumcircle** property holds for every triangle) plus a triangle-count
  cross-check vs `scipy.spatial.Delaunay` (31 on the general-position set).
- **`voronoi(points)`** — 2-D Voronoi diagram (dual of Delaunay) → `{ vertices, simplices, regions }`.
  Pinned by invariants: one Voronoi vertex per Delaunay triangle (= its circumcenter, equidistant to
  its 3 generators to **1e-9**), and the dual empty-circumcircle (a vertex's generators are its
  nearest generators).
- **`sphericalVoronoi(points[, radius, center])`** — Voronoi diagram of points on a sphere via the
  3-D hull → `{ vertices, regions, areas }`. Pinned vs `scipy.spatial.SphericalVoronoi`: vertex count
  `= 2N − 4` (46 for N=25), vertices on the sphere, geodesic cell **areas sum to `4πr²`** to **1e-8**
  (and `4πr²` under a radius change), spherical empty-cap property.
- **`alphaShape(points, alpha)`** — 2-D alpha shape → `{ triangles, edges }` (Delaunay triangles with
  circumradius `≤ 1/alpha`; boundary = edges in exactly one kept triangle). Pinned on a general-position
  annulus: the right `alpha` recovers the hole (exactly **two** boundary loops, all boundary vertices
  degree 2).
- All five are pure `number[][]`-in / structured-out functions in `functions/src/geometry/`
  (`hull.ts`, `delaunay.ts`, `voronoi.ts`, `spherical-voronoi.ts`, `alpha-shape.ts`), exported from
  `functions/src/index.ts` and documented in the curated Geometry table of `docs/reference/functions.md`.
  Oracle tests in `functions/tests/geometry-{hull,delaunay,consumers}-oracle.test.ts` (27 tests).
- **Bug fixed at root (preexisting):** the `delaunay_wasm` acceleration kernel returned a bogus
  triangle count (1363 vs 197 true triangles for a 119-point set), reading past its output buffer and
  yielding garbage — never correctness-tested. Its dispatch in `delaunayTriangulation` is now
  **disabled** (always uses the correct JS Bowyer–Watson path); the internal test-only 2-D
  coordinate hull was renamed `convexHull` → `convexHull2D` to free the public name.
- **Surfaced, not shipped:** (1) **halfspace-intersection / vertex-enumeration** — needs a
  double-description or LP-based vertex enumeration engine (design in `TODO.md`); (2) the Bowyer–Watson
  Delaunay does not resolve **perfectly cocircular** inputs (a joggle/symbolic-perturbation problem,
  as in Qhull) — documented as a known limitation; (3) fixing/replacing the `delaunay_wasm` kernel.

### feat(functions): advanced niche special functions — Riemann–Siegel Z, Lerch Φ, parabolic-cylinder D_ν, Coulomb F_L

- **`siegelZ(t)` / `riemannSiegelZ(t)`** — the Riemann–Siegel Z-function
  `Z(t) = e^{iθ(t)} ζ(1/2 + it)`, real-valued on the critical line (its real zeros are the
  imaginary parts of the non-trivial ζ zeros). Computed by evaluating ζ(1/2 + it) via a
  self-contained Borwein-accelerated series in explicit complex arithmetic (the same algorithm the
  factory `zeta` uses, specialized to `Re(s) = 1/2` so it needs no Complex constructor) and the
  theta function **exactly** through a complex Lanczos log-gamma — the exact-θ path stays accurate at
  the small `t` of the first few zeros, where the classical Riemann–Siegel asymptotic series does
  not. Even in `t`; `Z(0) = ζ(1/2)`. Pinned vs `mpmath.siegelz` (dps=30): max rel err **4.3e-15**
  for O(1) values, abs err **2.0e-15** near the first zeros (t ≈ 14.13, 21.02, 25.01), |t| ≤ 40.
- **`lerchPhi(z, s, a)`** — the Lerch transcendent `Φ(z, s, a) = Σ_{k≥0} z^k/(a+k)^s` by its
  defining series (converges for `|z| < 1`, `a > 0`; `|z| ≥ 1` throws, analytic continuation out of
  scope). Cross-checked by the polylog relation `Li_s(z) = z·Φ(z, s, 1)`. Pinned vs
  `mpmath.lerchphi`: max rel err **1.0e-14**.
- **`parabolicCylinderD(nu, x)`** — the parabolic-cylinder function `D_ν(x)` (Whittaker form) via the
  even/odd confluent-hypergeometric representation (reusing `hyp1f1`), valid for any real ν and
  moderate `|x|`. Pinned vs `mpmath.pcfd`: max rel err **6.4e-15**.
- **`coulombF(L, eta, rho)`** — the regular Coulomb wave function `F_L(η, ρ)` via its ascending power
  series (DLMF 33.6) with the exact normalization constant `C_L(η)` from the complex log-gamma.
  Special case `F_0(0, ρ) = sin ρ` (a zero-term early-break bug that truncated the η = 0 case was
  caught and fixed). Pinned vs `mpmath.coulombf`: max rel err **3.6e-13** (L ∈ {0..3}, |η| ≤ 5,
  ρ ≤ 10).
- All four are pure real-valued `number`-in/`number`-out functions in
  `functions/src/special/wave-functions.ts`, following the `niche.ts`/`hypergeometric.ts` pattern;
  oracle-pinned in `functions/tests/gap-special-wave-oracle.test.ts` (45 tests). Documented in the
  curated Special Functions table of `docs/reference/functions.md`.
- **Surfaced, not shipped (documented as out of scope):** the *irregular* Coulomb wave `coulombG`
  (needs a numerically-delicate asymptotic/continued-fraction treatment, not the simple series);
  and the **Mathieu** (`ce_n`/`se_n`, characteristic values `a_n`/`b_n`) and **spheroidal** wave
  functions (eigenvalue continued-fraction / infinite-recurrence problems). See `TODO.md` for the
  scoped designs.

### feat(functions): CAS breadth — multivariate `expand`/`factor`, wired `casExpand`/`casFactor`, partial-fraction + by-parts integration

- **`casExpand`/`casFactor` are no longer pass-through stubs.** They were crude string
  manipulators (`casExpand('(x+1)^2')` → `'x*x + x*1 + 1*x + 1*1'`; `casFactor` did integer-GCD
  only, leaving `x^2-1` unchanged). Both now **delegate to the real `expand`/`factor` engines**
  (`typed/algebra.ts`): `casExpand('(x+1)^2')` → `'1*x^2 + 2*x + 1'`, `casFactor('x^2-1')` →
  `'(x - 1)*(x + 1)'`. The batch-array overload keeps its `Promise<string[]>` signature but runs
  in-process (the polynomial engine can't be serialised to a worker), so batch results are always
  identical to the per-element single call. The dead worker-fanout kernels were removed.
- **`expand` now handles MULTIVARIATE polynomials exactly**, collecting like terms via the exact
  `polyFromExpression`/`polyToString` engine: `(x+y)^2` → `1*y^2 + 2*x*y + 1*x^2`,
  `(x+y)*(x-y)` → `-1*y^2 + 1*x^2` (the `x*y` terms cancel), `(x+y+z)^2` exact. Non-polynomial
  pieces (function calls, non-integer exponents) still fall back to the regex distributor.
- **`factor` gains a multivariate tractable subset**: integer-content + common-monomial extraction
  and monomial difference-of-squares — `x^2*y + x*y^2` → `x*y*(1*y + 1*x)`,
  `4*x^2 - 9*y^2` → `(2*x - 3*y)*(2*x + 3*y)`, `3*x^3*y - 3*x*y^3` → `3*x*y*(x - y)*(x + y)`.
  Full multivariate factorization into irreducibles (Wang/Zassenhaus/EEZ) is documented OUT OF SCOPE
  and returns the partially-factored or unchanged expression rather than a wrong answer.
- **`symbolicIntegral` gains two extension methods** (`cas-integration.ts`): **partial-fraction
  integration** of single-variable rational functions (composes the CAS `apart` decomposition with
  term-wise `A/(x−r)` → `A·ln|x−r|` integration — `1/(x^2-1)`, `(x+3)/(x^2-x-2)`, improper
  `x^3/(x^2-1)`) and **tabular integration by parts** for polynomial·{`exp`,`sin`,`cos`}
  (`∫ x·eˣ = (x−1)·eˣ`, `∫ x·sin x = sin x − x·cos x`, `∫ x²·e^x`, `∫ x³·e^x`, `∫ x²·sin(3x)`).
  General u-substitution / a full Risch integrator, non-linear inner arguments, and
  irreducible-quadratic denominators remain out of scope (return the `integral(…)` marker).
- Oracle-pinned against **sympy** (`sympy.expand`/`sympy.factor` for the algebra transforms;
  differentiate-back `d/dx(∫f) ≡ f` for every integral, verified with sympy/numpy — max residual
  ~3e-9): `functions/tests/cas-multivariate.test.ts` (new, 22 tests), plus new partial-fraction and
  by-parts case tables in `functions/tests/gap-symbolic-integral.test.ts`. Existing CAS
  characterization tests updated from the old crude behavior to the new real behavior (pinned by
  implementation-independent numeric evaluation). Full functions suite: 4285 passing.

### feat(functions): Gaussian-process regression (`gaussianProcessRegression` / `gpRegression`)

- New stats-breadth public API: fit a zero-mean GP to training `(X, y)` under i.i.d. Gaussian noise
  `α`, and predict the **posterior mean AND variance** (the GP's key output) at test points. Kernels:
  **RBF/squared-exponential** plus **Matérn 3/2** and **Matérn 5/2**, each with `lengthScale` (ℓ) and
  `signalVariance` (σ_f²) hyperparameters. Standard Rasmussen & Williams Alg. 2.1: `K = k(X,X)+αI`,
  `L = chol(K)`, `ᾱ = Lᵀ\(L\y)`, `mean = k(X*,X)·ᾱ`, `var = k(X*,X*) − vᵀv` with `v = L\k(X,X*)`; also
  exposes the marginal log-likelihood `log p(y|X)`. The Cholesky routes to the maintained,
  oracle-pinned matrix-package primitive (native-accel "prefer the matrix decomposition" pattern);
  triangular solves are local forward/back substitution.
- Oracle-pinned (`functions/tests/gp-regression-oracle.test.ts`, 15 tests) against
  `sklearn.gaussian_process.GaussianProcessRegressor` with the matching `ConstantKernel(σ_f²)·RBF(ℓ)`
  / `·Matern(ℓ, ν)` kernel and `alpha=α` (`optimizer=None`, `normalize_y=False`): posterior mean and
  std match to **machine precision** (max |Δ| mean 5.6e-16, std 1.9e-15). Implementation-independent
  limits also pinned: a noiseless GP interpolates the training targets (mean → y, variance → 0), and
  far from the data the posterior returns to the prior (mean → 0, variance → σ_f²).

### feat(functions): Dirichlet + Wishart sampling (`dirichletSample` / `dirichletPdf` / `wishartSample`)

- New multivariate sampling beyond MVN. **Dirichlet** draws use the Gamma-normalization method
  (`gᵢ ~ Gamma(αᵢ,1)`, `xᵢ = gᵢ/Σⱼgⱼ`); **Wishart** draws use the Bartlett decomposition
  (`W = (L·A)(L·A)ᵀ`, `L = chol(scale)`, lower-triangular `A` with `√χ²(df−i)` diagonal + N(0,1)
  below). Both accept a `seed` for reproducible draws via the package's seeded RNG (matching
  `mvnSample`). `dirichletPdf(x, α)` provides the closed-form density via `lgammaNumber`.
- The Marsaglia & Tsang gamma sampler is now shared (`functions/src/probability/util/gammaSample.ts`,
  `gammaSampleRng`/`normalSampleRng`); the distribution objects (`typed/dist-objects.ts`) were
  refactored to delegate to it, removing the two pre-existing in-file copies (no behavior change —
  235 distribution tests still green).
- Oracle-pinned (`functions/tests/multivariate-sampling-oracle.test.ts`, 9 tests): `dirichletPdf`
  matches `scipy.stats.dirichlet.pdf` on fixed simplex points to ~1e-12. Being random, the samplers
  are pinned by implementation-independent invariants + seeded determinism: Dirichlet draws lie on
  the simplex with sample mean → αᵢ/Σα (within ~1 SE over 200k draws) and sample covariance → the
  Dirichlet closed-form covariance; Wishart draws are SPD with sample mean → df·scale (within ~2 SE)
  and E[tr(W)] → df·tr(scale).

### fix(functions): `qz` QZ-hardening — route the Schur step to the Francis double-shift `matrixSchur`

- `qz(A, B)` (generalized/QZ Schur of the pencil `(A, B)`) built its Schur factor with a homegrown
  **single-shift** QR iteration that ran on the *full* `B⁻¹A` (no Hessenberg reduction). It stalled and
  **threw** "realSchur: QR iteration failed to converge to (quasi-)triangular form" on non-symmetric
  pencils with an all-real spectrum — e.g. `A=[[1,2,0],[0,3,1],[1,0,4]]`, `B=diag(2,1,3)`. Root-caused
  and fixed by delegating the Schur step to the matrix package's hardened `matrixSchur` (Householder →
  upper Hessenberg → **Francis double-shift** implicit QR with exceptional-shift stall breaking) — the
  maintained, oracle-pinned matrix-layer primitive (the native-accel "prefer the matrix decomposition"
  pattern). The dead single-shift QR + its `identityArr` helper were removed.
- Verified (`functions/tests/qz-hardening.test.ts`): `qz` no longer throws on that pencil and satisfies
  the decomposition contract (`A = Q·AA·Zᵀ`, `B = Q·BB·Zᵀ` to 9 digits; orthogonal `Q`/`Z`;
  quasi-triangular `AA`/upper-triangular `BB`; generalized eigenvalues `diag AA / diag BB` = scipy's
  `[0.758963, 1, 3.07437]`). `generalizedEig` (which already routed through the hardened `eig`) is now
  locked to `scipy.linalg.eig(A, B)` across real, complex-pair (`±i`) and clustered (`[2, 2, 2.0001]`)
  spectra, with the implementation-independent `det(A − λB) ≈ 0` oracle.
- Scoped follow-up (not blocking): `generalizedEig` still forms `B⁻¹A`, which is adequate for a
  nonsingular `B` (scipy-matched) but breaks down for a *singular / near-singular* `B`. Extracting the
  pencil eigenvalues directly from the `qz` factors (`diag AA / diag BB`, with 2×2-block handling for
  complex pairs) is the future enhancement for that regime.

### feat(functions): ILU(0) / IC(0) preconditioners for the Krylov solvers

- The `cg`/`gmres`/`bicgstab`/`minres` solvers now accept `preconditioner: 'ilu'` (ILU(0) — incomplete
  LU with zero fill on `A`'s sparsity pattern, for general `A`) and `'ic'` (IC(0) — incomplete
  Cholesky, for SPD `A`), alongside the existing `'jacobi'` and custom-callback options. Like
  `'jacobi'`, both read `A`'s entries and so require a dense matrix (they throw a clear error for a
  matvec-only operator).
- The factorizations are also exported directly: `incompleteLU(A) → { L, U }` and
  `incompleteCholesky(A) → { L }`, each reproducing `A` on its sparsity pattern (dropping fill outside
  it). `incompleteCholesky` throws on a non-positive pivot (SPD precondition failed).
- Verified (`functions/tests/krylov-preconditioners.test.ts`): factor correctness `(L·U)ᵢⱼ = Aᵢⱼ` /
  `(L·Lᵀ)ᵢⱼ = Aᵢⱼ` on the pattern (2D Poisson, which has fill-in) and exactly for a tridiagonal (no
  fill); on the ill-conditioned Poisson SPD system IC(0)-CG converges in 12 iterations vs 22
  unpreconditioned/Jacobi, and ILU(0)-BiCGSTAB in 7 vs 15 — same solution (residual pinned < 1e-7).

### feat(functions): `svds` — sparse / partial SVD (top-`k` singular triplets via Lanczos)

- New `svds(A, k)` returns the `k` **largest** singular values and their left/right singular vectors
  of a dense `m × n` matrix, for large/sparse problems where the full `svd` (which factors the whole
  matrix) is wasteful. Runs the Lanczos iteration (via `eigsh`) on the smaller normal operator —
  `AᵀA` (`n×n`) when `m ≥ n`, else `A Aᵀ` (`m×m`) — never forming that product (each matvec is a
  matvec by `A` then by `Aᵀ`); singular values are `√λ` of the Ritz eigenvalues, complementary
  vectors from `A vⱼ = σⱼ uⱼ` / `Aᵀ uⱼ = σⱼ vⱼ`. Result `{ U (m×k), s (descending), V (n×k) }`, vectors
  as columns.
- Singular values are returned **descending** (matching this library's `svd`), the opposite of
  `scipy.sparse.linalg.svds` (ascending) — documented. Pinned to `numpy.linalg.svd`/scipy `svds`: top-k
  values to 7–8 digits, the SVD defining relation `A vⱼ = σⱼ uⱼ` (implementation-independent) to < 1e-6,
  orthonormal `U`/`V` columns, and the Eckart–Young rank-`k` truncation error `‖A − UΣVᵀ‖_F =
  √(Σ_{i>k} σᵢ²)`; covers both the tall (`AᵀA`) and wide (`AAᵀ`) paths (`functions/tests/svds.test.ts`).

### perf(functions): `minres` short-recurrence rewrite — O(k³) → O(k·n)

- `minres` (Krylov solver for symmetric indefinite `A`) was reformulated from the "re-solve the
  growing `(k+1)×k` tridiagonal least-squares each iteration" form (O(k³) per step) to the classic
  **Paige–Saunders short recurrence** (Lanczos tridiagonalization + incrementally updated
  Givens-rotation QR, advancing the solution through a running 3-term `w`-recurrence). Each iteration
  now does a fixed number of length-`n` vector ops and O(1) scalar work — one matvec per step, no
  growing matrix ever formed — so the whole solve is **O(k·n)** for `k` iterations. The unused dense
  `solveLeastSquaresQR` helper was removed.
- Behaviour preserved: pinned to `scipy.sparse.linalg.minres` on the 4×4 indefinite pencil (solution
  to 9 digits) and a 30×30 indefinite system (relres < 1e-10). A structural test asserts exactly one
  matvec per iteration (`calls == iterations + 2`), confirming the O(1)/iteration cost
  (`functions/tests/krylov.test.ts`). With a preconditioner the loop gates on the `M⁻¹`-norm relative
  residual (what MINRES minimizes); the reported `residual`/`converged` remain the true Euclidean
  residual.

### feat(functions): `solveODE` event detection (`events` option) — scipy `solve_ivp` parity

- `solveODE(f, tspan, y0, { events })` now locates zero crossings of event functions `g(t, y)`,
  scipy-`solve_ivp`-style. `events` is one function or an array; each function may carry `terminal`
  (`true` → stop at the first crossing, a positive integer → stop after that many, else record all)
  and `direction` (`+1` → only `−`→`+` crossings, `−1` → only `+`→`−`, `0` → either) — as properties
  on the function or via the `{ event, terminal, direction }` object form.
- Crossings are located by cubic-Hermite dense interpolation of the accepted step + bisection, run
  as a **method-agnostic post-pass** over the trajectory (explicit RK and stiff Rosenbrock/RODAS
  alike). Results gain `tEvents`/`yEvents` — one list per event function of crossing times/states
  (states unwrapped to scalars for a scalar `y0`); a `terminal` event truncates `t`/`y` at its
  crossing. Requires plain-number state. Absent the `events` option the result shape is unchanged.
- Pinned to `scipy.integrate.solve_ivp(..., events=)`: terminal projectile ground-hit to 4e-15,
  direction-filtered harmonic up-crossings to ~3e-13, multi-event sin/cos crossings to ~4e-9, and
  `terminal` counts (`functions/tests/solveode-events.test.ts`).

### feat(matrix): `luSolve` primitive + stiff-ODE per-step solve routed onto it

- New `luSolve(fac, b)` in `@danielsimonjr/mathts-matrix` — solves `A·x = b` from a precomputed
  `lu()` factorisation (`P·A = L·U`: permute `b`, forward-solve unit-lower `L`, back-solve `U`).
  O(n²) per RHS, so factor once and solve many. Pinned to `numpy.linalg.solve`
  (`matrix/tests/operations/lu-solve.test.ts`).
- `solveODE`'s stiff methods (`Rosenbrock`/ode23s and `RODAS`) previously hand-rolled a dense
  Gaussian-elimination solve of the iteration matrix, **re-factorising on every one of the 3–6 RHS
  a step solves**. They now factor once per step and route via a **threshold hybrid** (`_factorSolver`):
  inline elimination below n=8, the matrix `lu()`+`luSolve` primitive at n≥8. The threshold is
  measured — for the tiny iteration matrices real stiff systems use (n=1–3 across the whole test
  corpus) inline is 1.8×–8× faster (the `DenseMatrix`/`lu()` allocation overhead dwarfs the trivial
  O(n³) work); factor-once via the matrix primitive only overtakes it at n≈8 (up to 4× faster by
  n=40), the same crossover the `matrix/native-accel.ts` `det`/`inv` fast-paths use.
- **Behaviour is unchanged on the small path** (identical inline code — verified bit-for-bit on the
  full stiff corpus: linear stiff, Van der Pol μ=1000, Robertson) and correct on the large path
  (n=12 heat-equation MOL system pinned to the exact decaying mode: RODAS to 1e-8, Rosenbrock to
  ~5e-7). `functions/tests/solveode-jspath.test.ts`.

### feat(functions): `buttord` — bandpass/bandstop array form

- `buttord` now accepts `[low, high]` frequency pairs for `wp`/`ws` and returns the `[low, high]` natural
  frequency array `Wn`, covering bandpass and bandstop specs in addition to the existing scalar
  lowpass/highpass. Bandstop reproduces scipy's passband-edge order-minimization exactly — ports
  `scipy.signal.band_stop_obj` plus `optimize.fminbound` (bounded Brent) into `iir-design.ts`.
- Filter-type selection follows scipy (`_validate_wp_ws`): scalar `wp<ws` lowpass / `wp>ws` highpass;
  array `wp[0]>ws[0]` bandpass / `wp[0]<ws[0]` bandstop. Order matches scipy **exactly**; `Wn` to ~1e-8
  (`functions/tests/iir-design.test.ts`, bandpass + bandstop cases). Scalar behavior is unchanged.

### feat(functions): `remez` — exact Parks-McClellan replacing the Lawson-IRLS approximation

- `remez` (optimal equiripple FIR design) now runs the **exact** Parks-McClellan / Remez exchange
  algorithm — a faithful TypeScript port of the McClellan-Parks-Rabiner program that `scipy.signal.remez`
  wraps (scipy's `_sigtoolsmodule.cc`: `pre_remez` + `remez`), in `functions/src/signal/remez-exchange.ts`.
  It replaces the previous Lawson-IRLS approximation (documented as approximate).
- **API now matches `scipy.signal.remez` exactly** (a convention change from the old signature): band
  edges are normalized to `[0, 0.5]` (`fs = 1`, `0.5 = Nyquist`); `desired` and the new optional `weight`
  carry **one value per band** (`bands.length / 2`), not per edge; the new optional `type` is `'bandpass'`
  (default, symmetric), `'differentiator'`, or `'hilbert'` (antisymmetric). Note this differs from `firls`,
  which keeps scipy's `firls` convention (`1 = Nyquist`, per-edge desired) — mirroring scipy's own
  inconsistency between the two.
- Taps match `scipy.signal.remez` to **machine precision (~1e-16)** for all four linear-phase families
  (Type I/II symmetric; Type III/IV antisymmetric), pinned in `functions/tests/remez-pm.test.ts`
  (lowpass, highpass, bandpass, weighted multiband, Type II even, hilbert, differentiator).

### fix(functions): resolve the care/dare eigenvector-routing TODO — measured, sign-function/SDA retained

- Follow-up to matrix `eig` gaining complex eigenvectors (`vectorsIm`, 2026-07-16), which unblocked the
  classical **Hamiltonian-eigenvector** construction for `care` (`X = U₂U₁⁻¹` over the stable invariant
  subspace). Prototyped that path and **measured it against the retained matrix-sign-function `care`**
  (RFL R4 — measure before deciding) on a corpus including complex-Hamiltonian-eigenvalue cases
  (double-integrator −0.87±0.5i, oscillator −0.68±0.98i, 3×3 companion −0.48±0.58i) and ill-conditioned
  ones (near-uncontrollable, lightly-damped chain).
- **Result: the eigenvector path is strictly LESS accurate on every case, never better.** Both are
  machine-precision on well-conditioned inputs, but the Riccati residual gap widens on ill-conditioned
  Hamiltonians — near-uncontrollable **3.3e-10** (eig) vs **2.3e-13** (sign); chain5×5 **7.1e-13** vs
  **3.7e-14**. Eigenvector-basis subspace extraction is the numerically inferior classical method (why
  LAPACK/scipy use ordered Schur, not eigenvectors). Per the task's own rule ("keep/improve accuracy;
  if equal prefer the codebase pattern"), the self-contained **sign-function `care` / SDA `dare` are
  retained** — routing to eigenvectors would be a robustness regression for no gain.
- Corrected the now-**stale** `control-equations.ts` docstring (it claimed `eig` "only returns real
  eigenvector columns … so a Hamiltonian-eigenvector approach isn't usable here" — false since
  `vectorsIm`) to state the accurate, measured reason the sign function is kept.
- **+3 oracle+residual-pinned tests** (`control-equations.test.ts`, 6 total) locking in the retained
  solvers on complex-spectrum cases: `care` oscillator (−0.68±0.98i) & 3×3 companion (−0.48±0.58i),
  `dare` rotation (open-loop 0.9±0.3i) — each pinned to `scipy.linalg.solve_{continuous,discrete}_are`
  (relerr ≤1e-15) AND the implementation-independent Riccati residual (<1e-10) + symmetry.

### test(functions): lock in `funm`/`cosm`/`sinm` on complex-spectrum defective matrices

- Closed the last untested `funm` coverage gap (functions@0.39.0 follow-up): the **complex-spectrum
  defective** case — a repeated complex-conjugate eigenvalue pair with geometric multiplicity < algebraic,
  where the confluent Hermite branch evaluates `f` (and its derivatives) at **complex** eigenvalue nodes.
  The minimal such matrix is 4×4 (a 2×2 real-Jordan block `[[C,I],[0,C]]`, `C=[[a,b],[-b,a]]`); also
  pinned a 6×6 multiplicity-3 block to exercise the 2nd-derivative confluent path.
- **Measured, not assumed (RFL R4):** the previously-untested real-direction finite-difference derivative
  path was verified against `scipy.linalg.{expm,cosm,sinm}` and is well within its documented ~1e-6 budget —
  `funm(·, exp)` numeric FD: maxErr **6.6e-11** (4×4) / **1.1e-8** (6×6); analytic-derivative `cosm`/`sinm`
  and `funm(·, exp, expDerivs)`: **~2e-16** (machine precision). Imag parts of `f(real matrix)` cancel to
  <1e-8 as required. **No bug found** — coverage-lock only; the impl was already correct on this case.
- +8 oracle-pinned tests in `functions/tests/gap-funm-defective-oracle.test.ts` (15 total in the file).

### docs(test): correct fft-wasm-mock header + resolve the WASM-FFT-retire decision (KEEP)

- Re-verified the "retire the dead WASM FFT kernel" TODO before acting: the premise was half-wrong. The AS
  binary **does** export `fft`/`rfft`/`powerSpectrum`, a matrix wrapper (`backends/wasm/fft-wasm.ts`) consumes
  them, and a **live passing 24-test suite** (`matrix/tests/wasm/fft-wasm.test.ts`) exercises the real kernel as
  the `__new`-allocator regression guard. Decision: **KEEP** — a functional, correctness-tested internal
  accelerator whose 6× slowness never bites (nothing in `src` routes to it); retiring a tested coherent
  subsystem is a destructive ADR, not an auto-purge. Fixed the doc-drift the audit surfaced:
  `fft-wasm-mock.test.ts`'s header wrongly claimed the AS artifact "does not export fft/rfft/powerSpectrum".

### fix(core): update physical constants CODATA-2018 → CODATA-2022 (oracle-pinned to scipy.constants)

- MathTS's physical `constants` (`functions/src/type/unit/physicalConstants.ts`) were CODATA-2018, one
  cycle behind `scipy.constants` (CODATA-2022). Updated the **27 measured constants that genuinely
  shifted** to their CODATA-2022 values, copied verbatim from `scipy.constants`:
  `electronMass` 9.1093837015e-31 → 9.1093837139e-31, `protonMass` 1.67262192369e-27 → 1.67262192595e-27,
  `neutronMass` 1.6749271613e-27 → 1.67492750056e-27, `deuteronMass` 3.3435830926e-27 → 3.3435837768e-27,
  `atomicMass` 1.66053906660e-27 → 1.66053906892e-27, `fineStructure` 7.2973525693e-3 → 7.2973525643e-3,
  `rydberg` 10973731.568160 → 10973731.568157, `bohrRadius` 5.29177210903e-11 → 5.29177210544e-11,
  `bohrMagneton` 9.2740100783e-24 → 9.2740100657e-24, `nuclearMagneton` 5.0507837461e-27 → 5.0507837393e-27,
  `hartreeEnergy` 4.3597447222071e-18 → 4.359744722206e-18, `classicalElectronRadius` 2.8179403262e-15 →
  2.8179403205e-15, `thomsonCrossSection` 6.6524587321e-29 → 6.6524587051e-29, `quantumOfCirculation`
  3.6369475516e-4 → 3.6369475467e-4, `magneticConstant` 1.25663706212e-6 → 1.25663706127e-6,
  `electricConstant` 8.8541878128e-12 → 8.8541878188e-12, `vacuumImpedance` 376.730313667 → 376.730313412,
  `coulomb`/`coulombConstant` 8.987551792261171e9 → 8.987551786170797e9, `planckCharge` 1.87554603778e-18 →
  1.8755460384151476e-18, `sackurTetrode` -1.16487052358 → -1.16487052149, `weakMixingAngle` 0.2229 →
  0.22305, `molarMass` 0.99999999965e-3 → 1.00000000105e-3, `molarMassC12` 11.9999999958e-3 →
  12.0000000126e-3, `planckMass` 2.176435e-8 → 2.176434e-8, `planckTime` 5.391245e-44 → 5.391247e-44,
  `planckTemperature` 1.416785e32 → 1.416784e32. Also refined `wienDisplacement` and `stefanBoltzmann`
  literals to scipy's fuller precision (both SI-exact — value physically unchanged between cycles).
- The **5 SI-fixed constants** (`speedOfLight`, `planckConstant`, `elementaryCharge`, `boltzmann`,
  `avogadro`) and every constant derived purely from them (`faraday`, `gasConstant`, `klitzing`,
  `josephson`, `conductanceQuantum`, `magneticFluxQuantum`, `molarPlanckConstant`, `firstRadiation`,
  `secondRadiation`, `loschmidt`, `molarVolume`, `reducedPlanckConstant`, …) were left **untouched** —
  identical in CODATA-2018 and 2022. `gravitationConstant` and `fermiCoupling` also unchanged in 2022.
- Added a standing oracle guard `functions/tests/physical-constants-codata2022.test.ts` that pins every
  exported physical constant to its `scipy.constants` CODATA-2022 value (relative tolerance 1e-13), so
  they can no longer silently drift a CODATA cycle behind. Updated the 3 stale expectations in
  `functions/tests/physical-constants.test.ts` to CODATA-2022.

### fix(tools): wire the file-census gate into pre-commit + regenerate on any `.ts` change

- The file census (`file-inventory.json`) tracks EVERY tracked `.ts`, but `docs:deps` (which rebuilds it)
  was gated on `src/`/`assembly/` changes only, and `check:file-census` was never wired into the hook — so a
  `docs/`/`tests/`/`tools/` `.ts` add/delete left the census stale and the commit succeeded anyway (caught
  when the Workbook-snapshot deletion above left the census at 1705 vs disk 1700). Fixed both: the pre-commit
  hook now regenerates `docs:deps` on **any** `.ts` change (not just `src/`), and runs `check:file-census`
  (maximal-walk self-check, <1s) on **every** commit as the loud backstop. A stale or incomplete census now
  fails the commit.

### chore(cleanup): delete stale docs/Architecture/Workbook/*.ts snapshots

- Removed 5 rotted snapshot files under `docs/Architecture/Workbook/` (`cli.ts`, `executor.ts`, `graph.ts`,
  `index.ts` — a 446-line stale copy of the YAML parser, not an index — and `types.ts`). They were stale
  copies of `workbook/src/`, referenced by nothing (only listed in the file-census inventory), unbuilt, and
  had already drifted from the real source. File census 1705 → 1700; self-check gate green.

### feat(tools): complete file census (FILE_INVENTORY) + maximal-walk self-check gate in CDG

- Added a **complete file census** to `tools/create-dependency-graph` (`buildFileInventory`): EVERY tracked `.ts`
  in the repo — package `src/` + `tests/`, PLUS the repo-ROOT cross-package `tests/`, `tools/`, build/test
  `*.config.ts`, `examples/`, and `docs/` reference sources — enumerated with a disposition (`reachable`,
  `build-entry`, `test-only`, `orphan`, `test`, `tool`, `config`, `example`); src dispositions come from the
  existing module-graph reachability/root data (no second graph). Emits `docs/Architecture/FILE_INVENTORY.md`
  (summary + per-disposition/per-area/per-package counts + alphabetized `file | package | area | disposition`
  table) and `file-inventory.json`. Wired into `npm run docs:deps` (+ prettier-formatted). **Census: 1705 files**
  (== the git-tracked `.ts` set; excludes only `node_modules`/`dist`/`*.d.ts`/dot-dirs) = 1091 `src` (1055
  reachable + 33 build-entry + 3 test-only + 0 orphan) + 550 `test` + 25 `tool` + 29 `config` + 10 `example`.
- Added a **self-check gate** (`verifyFileCensus`) whose ground truth is a MAXIMAL, location-agnostic repo walk
  (`walkRepoTsFiles`) — deliberately BROADER than the census's enumerated discovery, so it catches a scoping gap
  the census would miss (a `.ts` in a new/unenumerated top-level dir), plus any `orphan`. It HARD-FAILS
  `npm run docs:deps` (throws → non-zero exit; top-level `.catch` now `process.exit(1)`s), and a standing no-regen
  gate `npm run check:file-census` (`--check-census`, analogous to `check:duplicates:fast`) fails if a `.ts` was
  added anywhere in the repo since the last `docs:deps`. Proven both classes: a temp `parallel/src/__censusprobe.ts`
  (src) fails `docs:deps` naming it as an orphan; a temp `tests/integration/__probe.test.ts` (OUT of the old
  per-package scope) fails `check:file-census` naming it as unaccounted-on-disk; both pass once deleted.
- **Defect fixed (independent review):** the first cut scoped BOTH the census and its self-check walk per-package
  `src/`+`tests/`, so the gate shared the census's blind spot and silently missed 11 repo-root cross-package
  tests (`tests/integration/*`, `tests/wasm/*`, `tests/benchmark/*`) while the gate passed — a false
  "avoid-missing-anything" guarantee. The gate now walks the whole repo maximally and the census enumerates all
  source roots, so maximal-walk count == census totalFiles (1705) with zero unaccounted files.

### fix(tools): CDG reads config-driven `tsup.config.ts` entries — repairs a build-root regression

- CDG's build-root detection parsed only the package.json build/dev **script string** for `tsup src/*.ts` args.
  When `plot`/`workbook` moved their multi-entry lists into `<pkg>/tsup.config.ts` (bare `tsup` script — a
  side effect of the VERSION-derive change that made those configs read `package.json` at build time),
  CDG could no longer see `plot/src/render-file.ts` and `workbook/src/run-worker.ts`, silently dropping them
  from the module graph (**1088 → 1086**). Added `tsupConfigEntries`: when a `build`/`dev` script invokes `tsup`
  with no explicit `src/*.ts` arg, also parse `tsup.config.ts`'s `entry:[…]` array and seed each as a build root.
  Both files return to the graph (**module total 1086 → 1088**) and drop off the orphan/dormant lists in
  `unused-analysis.md` (orphaned 1 → 0, dormant 5 → 3). Also deduped `entryPoints` (config-driven configs re-list
  `index.ts`/`cli.ts`).

### fix(test): repair cov-numeric `cond` import broken by the dedup

- The matrix-domain dedup slice (`a99029c2`) removed the shadowed power-iteration `cond` from
  `functions/src/typed/numeric.ts` (redundant with the canonical SVD `cond` in `typed/matrix-ops.ts`), but its
  "no caller" check missed a direct *test* import: `functions/tests/cov-numeric.test.ts` imported `cond` from
  `numeric.ts`, so 3 tests threw "cond is not a function." Removed the obsolete `cond` import + the 3 tests that
  covered the deleted shadow (the public SVD `cond` is oracle-pinned in `gap-matrix-domain-dedup-parity.test.ts`).
  `cov-numeric` 48/48 green. Found while sweeping dedup leftovers — a regression the campaign introduced and never
  caught because the full-suite failure was mislabeled "pre-existing."

### chore(cleanup): retire dead-ship dedup leftover copies (switch/formatter), migrate coverage to core

- Retired three **dead-ship** Bucket-B consolidation leftovers — package-local copies/shims that were kept alive
  only by their own unit tests, with no runtime consumer (unreachable from any package `src/index.ts`, and every
  live caller already imports the `@danielsimonjr/mathts-core` canonical):
  - `expression/src/utils/switch.ts` (full local copy of `core/src/switch.ts`'s `_switch`).
  - `expression/src/utils/bignumber/formatter.ts` and `functions/src/utils/bignumber/formatter.ts` (thin re-export
    shims of `core/src/bignumber-formatter.ts` — museum pieces once redirected).
- **No coverage lost.** Core had no dedicated unit test for `_switch` or the BigNumber formatter, so their tests
  were migrated (retargeted at core's canonical imports) into new `core/tests/switch.test.ts` (8 cases) and
  `core/tests/bignumber-formatter.test.ts` (28 cases, merged from `expression`'s two formatter test files).
- Deleted the now-redundant package-local direct tests: `expression/tests/utils-switch.test.ts`,
  `expression/tests/utils-bignumber-formatter.test.ts`, `expression/tests/utils-bignumber-formatter-extra.test.ts`.
- Retired the `bignumber/formatter` section of `functions/tests/dedup-bucketB-equivalence.test.ts` (it pinned the
  now-deleted shims ≡ core — a museum piece); the `factory`/`string` sections stay (they still protect the live
  `factory.ts`/`string.ts` copies).
- **KEPT (reported, not deleted): `expression/src/error/DimensionError.ts`** — although also a re-export shim of
  core, it has a *live* consumer beyond its unit test: the frozen slice-2 snapshot
  `functions/tests/fixtures/dedup-bucketB-slice2/expression-array-original.ts` imports it. Deleting it would break a
  protected fixture, so it stays. `unused-analysis.md` test-only dormant count 7 → 4; orphaned unchanged at 1.

### chore(cleanup): delete dedup-orphaned MathjsError.ts copies

- Removed `expression/src/error/MathjsError.ts` and `functions/src/error/MathjsError.ts` — dead orphans left by
  the Bucket-B error consolidation (the canonical `MathjsError` lives in `@danielsimonjr/mathts-core`, re-exported
  via `core/internal`; these package-local copies had no importer in src or tests and were reachable from nothing).
  Confirmed by the regenerated `unused-analysis.md` (orphaned files 3 → 1; the remaining one,
  `workbook/src/run-worker.ts`, is a `worker_threads` build entry the graph can't trace, not dead). No shipped
  behavior change — the files were never reachable from any package entry, so they were never in any bundle.

### fix(core,plot,workbook): derive VERSION from package.json (was drifted)

- The exported `VERSION` constant in `core`, `plot`, and `workbook` was a hardcoded literal that Changesets never
  bumped, so it had silently drifted from each package's real published version: **core `0.1.0` → 0.13.0**, **plot
  `0.2.0` → 0.3.29**, **workbook `0.1.0` → 0.3.3**. Workbook's is user-facing — `mtsw version` printed the wrong
  number (`mtsw version 0.1.0` instead of `0.3.3`), as did `capabilities`/`introspect`.
- Root-cause fix (not a re-hardcode): `VERSION` is now injected at build time from each package's own
  `package.json` via a new per-package `tsup.config.ts` (esbuild `define: { __PKG_VERSION__ }`, read Node-side so
  `package.json` is never bundled into `dist`). The source declares `export const VERSION: string = __PKG_VERSION__`.
  Build scripts changed to `tsup` (load the config). The same `define` is mirrored in each package's
  `vitest.config.ts` so source-importing tests resolve the global. `core/tests/version.test.ts` now pins `VERSION`
  to `package.json` instead of a literal (the literal was exactly what let it drift). VERSION can no longer drift.

### docs: comprehensive API reference expansion

- `docs/Architecture/API.md` expanded 456 → 1088 lines: verified method-level signatures for all 24 packages
  (numeric-type methods, class APIs, domain function maps, typed-dispatch mechanism), extracted from the built
  `.d.ts` files. Added full sections for `gpu` and `plot`, promoted `tensor`/`autograd` from stubs, and added a
  focused-re-export-packages table. Header reworded as hand-maintained (was "Generated").
- New per-package API references under `docs/api/`: `gpu.md`, `tensor.md`, `autograd.md`, `expression.md`,
  `workbook.md`, `plot.md` (the six packages that lacked one); `docs/api/README.md` index updated to list all 11.
  The generator-owned "Complete export index" appendix in the existing 5 files is untouched (`docs:functions:check`
  passes).

### docs: add COMPONENTS.md component reference

- New `docs/Architecture/COMPONENTS.md` — a per-package component reference (purpose, key exported types,
  dependencies) for all 24 workspace packages, modeled on the MemoryJS COMPONENTS.md style (layered overview
  diagram, per-component API blocks, dependency tree). Linked from `docs/README.md`.

### docs: deduplication-campaign milestone sync

- Marked the cross-package deduplication campaign **COMPLETE (`TRUE_DUPLICATE` 253 → 0)** across the repo docs:
  `TODO.md` (campaign banner), `docs/Architecture/duplicate-backlog.md` (header → historical disposition record).
- `docs/api/compat.md` — corrected the `zeros` / `ones` signatures to `(n) => number[]` (vector, mathjs parity)
  vs `(rows, cols) => Matrix`, matching the compat behavior fix below.
- `CLAUDE.md` — documented the now-permanent `check:duplicates` pre-commit gate and CDG's duplicate-symbol
  detection under Tools; updated the **WASM SHA-384 security invariant** to point at the new canonical
  `core/src/wasm-loader.ts` (the hash logic moved there this milestone — was `functions/src/wasm/WasmLoader.ts`).
- `docs/Architecture/ARCHITECTURE.md` — §6b (WASM Bridge Layer) now describes the shared `core/src/wasm-loader.ts`
  (single-sourced SHA-384 integrity + artifact resolution, injected paths, browser-safe) alongside the
  per-package `WasmLoader` classes.
- `tools/create-dependency-graph/duplicate-allowlist.json` — refreshed the compat `zeros`/`ones` reason
  (was "n×n square — SURFACED"; now the shipped mathjs-parity vector fix) and the `bitXor` reason (dropped the
  stale "stays TRUE_DUPLICATE pending" note — all three definers are resolved); report regenerated.

## [2026-07-18] — Cross-package deduplication campaign (`TRUE_DUPLICATE` 253 → 0)

Released across `ad45a7c5` (core@0.12.0 · functions@0.43.1 + 14-pkg cascade) and `6d7a9df4`
(compat@0.4.0 · core@0.13.0 · functions@0.43.2 · matrix@0.6.3 + cascade); earlier slices shipped in
core@0.11.0 / functions@0.43.0. The classification-aware CDG finder + the `check:duplicates` pre-commit
gate drove every cross-package duplicate to eliminated / allowlisted-with-reason / executed-keep-decision,
and the oracle audits fixed 7 real public-API correctness bugs along the way. All entries below are
released and live on npm.

### fix(compat): `zeros(n)` / `ones(n)` return a length-`n` vector (mathjs parity)

- **compat** — `zeros(n)` / `ones(n)` (single-arg) now return a length-`n` **vector** matching mathjs
  (`math.zeros(3)` → `[0,0,0]`, size `[3]`), instead of the former **n×n square** matrix (`cols ?? rows`).
  Two-arg `zeros(r,c)` / `ones(r,c)` is unchanged (an r×c DenseMatrix). matrix's DenseMatrix is strictly
  2-D, so the single-arg vector is returned as a `number[]`. This is a **public behavior change** for
  compat's mathjs-compatibility surface → warrants a **compat release**. Guarded by
  `compat/tests/parity-oracle.test.ts` (the test that previously pinned the square bug now asserts mathjs
  parity). No other package/consumer relied on the square behavior (only the migration example, which uses
  the 2-arg form).

### Dedup — floor-decisions slice (`TRUE_DUPLICATE` 12 → 0)

Daniel took the 4 remaining HUMAN-DECISION calls and they were executed here; **`TRUE_DUPLICATE` is now 0**
(baseline re-seeded to empty). No runtime behavior change beyond the compat fix above; 0 cycles;
`check:browser-safety` 23/23.

- **WasmLoader security cluster (7 → 0)** — the byte-identical SHA-384 integrity logic
  (`sha384OfBuffer`/`loadWasmManifest`/`verifyWasmIntegrity`) and packaged-artifact resolution
  (`resolvePackagedWasm`/`defaultWasmLocation`) consolidated into **`core/src/wasm-loader.ts`**, exported
  via `@danielsimonjr/mathts-core/internal` (reachable from both `functions` and `matrix` without a cycle).
  Each package's `wasm/integrity.ts` + `wasm/resolve.ts` now re-export the shared logic and inject their own
  `import.meta.url`. **SHA-384 verify-before-instantiate preserved byte-for-byte** (Security Invariant #1);
  node `fs`/`crypto` stays behind lazy dynamic `import()` so core's `.` entry remains browser-safe. The
  `WasmLoader` class + `wasmLoader` singleton stay per-package (allowlisted) — genuinely different
  allocation models (simple single-pointer vs AS managed-runtime header+data handle). Guarded by both
  packages' `tests/security/wasm-integrity.test.ts`.
- **`qr` (1 → 0)** — KEPT both bodies (routing would drop the mathjs Matrix contract + `qr_wasm` fast path);
  allowlisted as a distinct-contract dispatch-variant, guarded by new `functions/tests/gap-qr-parity.test.ts`
  (functions ≡ matrix ≡ NumPy on |diag R| + A=Q·R + Qᵀ·Q=I; no divergence to full double precision).
- **workerpool caps (4 → 0)** — `canUseWasm`/`canUseSharedMemory` allowlisted as an intra-workerpool
  node/browser-shim dispatch-variant; `initializePool`/`terminatePool` allowlisted as distinct-by-target
  (functions' wrap a `ComputePool` from `parallel`, workerpool's wrap a `MathWorkerPool` — verified: they
  are different pool singletons, so the original "delegate" hypothesis would have been a regression).

### Dedup — closing tail slice (`TRUE_DUPLICATE` 89 → 12 = the floor)

Classified and dispositioned **every** remaining non-ADR cluster; the 12 that remain are exactly the
three already-surfaced HUMAN-DECISION clusters (WasmLoader SHA-384 security ×7, workerpool caps / #27
×4, `qr` keep-vs-route ×1) — the irreducible floor. No user-facing behavior change; no release warranted.

- **Consolidated `_switch`** (the one genuine merge): `functions/src/utils/switch.ts`'s byte-equivalent
  2-D transpose helper now re-exports the canonical `core/src/switch.ts` body via
  `@danielsimonjr/mathts-core/internal` (functions → core, no cycle). `cumsum`'s call site casts to
  `unknown[][]`; all cumsum coverage green.
- **Allowlisted the rest as legitimate independence**, each with a documented reason and, where they are
  independent reimplementations of the same semantics, a **parity guard**:
  - factory-layer scalar/array ops (`addScalar`/`subtractScalar`/`multiplyScalar`/`divideScalar`/
    `isNumeric`/`isInteger`/`factorial`/`concat`/`filter`/`flatten`/`forEach`/`map`/`reshape`/`resize`/
    `squeeze`) — new guard `functions/tests/gap-factory-core-parity.test.ts` pins functions ≡ core ≡ oracle.
  - compat homonyms (`zeros`/`ones`/`size`/`matrix`/`identity`/`transpose`/`bignumber`/`fraction`/`sparse`/
    `complex`/`e`/`pi`/`phi`/`tau`) — `compat/tests/parity-oracle.test.ts` extended with oracle pins.
  - hot-path type guards (`is*`/`typeOf`), distinct-by-domain homonyms (`scatter`/`area`/`histogram`/
    `line`/`derivative`/`jacobian`/`topologicalSort`/`dispatch`/`get`/`clone`/`format`/`reduce`/`norm2`/
    `round`/`fix`/`equal`/`compareText`/…), framework variants (`factory`/`create`/`createChain`/
    `getOperator`/`properties`/`printTemplate`), unit ops (`to`/`toBest`), and `bitXor`'s BigNumber body.
  - the coherent-but-unreferenced matrix WASM-FFT bridge (`fft`/`ifft`/`rfft`/`convolve`) kept as
    accelerator scaffolding rather than deleted (`feedback-dont-auto-delete-coherent-api`).
- **Surfaced (not changed):** `compat.zeros(n)`/`compat.ones(n)` return an **n×n square** matrix
  (`cols ?? rows`), diverging from mathjs's size-`n` vector semantics (`functions.zeros(3)` is the correct
  `[0,0,0]`). Pinned as compat's own contract in the parity test; a real fix would be an outward-facing
  behavior change (confirm-first).
- Baseline re-seeded to 12; `check:duplicates:fast` passes; 0 dependency cycles.

### Dedup — matrix-domain routing slice (`TRUE_DUPLICATE` 104 → 89)

Classified all 16 matrix-domain symbols defined in both `functions` and `matrix` (by reading BOTH
bodies) and resolved 15 (only `qr` remains, surfaced for a human keep-vs-route decision):

- **Routed `functions` cholesky to the matrix DenseMatrix primitive** (native-accel,
  `project-two-decomposition-layers-prefer-matrix`). `functions/src/typed/matrix-ops.ts`'s `number[][]`
  Cholesky now delegates to `matrix`'s maintained primitive, keeping only a symmetry pre-check (the
  primitive reads the lower triangle only) and a `DenseMatrix → number[][]` conversion. A pre-routing
  NumPy audit (`np.linalg.cholesky`, SPD corpus) confirmed both bodies were already correct to full
  double precision — **no behavior change, no bug**. Public signature/throws unchanged.
- **Removed a dead, shadowed `cond`.** The power-iteration `cond` in `functions/src/typed/numeric.ts`
  was unreachable via the public barrel (an `export *` collision with the SVD-based matrix-ops `cond`,
  explicitly overridden) and had no internal caller. Deleted at root; the public `cond` (SVD-based,
  delegates to the matrix primitive) is unchanged.
- **Allowlisted the dispatch-variant matrix primitives** for `pinv`, `singularValues`, `normFro`,
  `lowRankApprox`, `cond`, `matrixExpm`, `matrixLogm`, `matrixSqrtm` — the `functions` typed wrappers
  already route to them (verified by call chain), so `matrix` owns the single canonical body.
- **Allowlisted `trace`/`diag`/`dotMultiply`/`row`/`column`/`subset` as independent-by-design** — the
  `functions` mathjs-factory bodies (mathjs `Matrix`/`number[][]` contract) vs the `matrix`
  `DenseMatrix` typed-ops are different type surfaces across two packages, pinned together by a parity
  guard rather than merged.

New `functions/tests/gap-matrix-domain-dedup-parity.test.ts` (16 tests) pins cholesky + the six
factory ops to the NumPy oracle AND to the matrix primitives (per `feedback-allowlist-needs-parity-guard`).
Baseline re-seeded to 89; `check:duplicates:fast` passes, 0 cycles. `qr` (mathjs factory + WASM path vs
DenseMatrix primitive) left on the backlog as a keep-vs-route ADR — see `docs/Architecture/duplicate-backlog.md` §1.

### Fixed — two BigNumber/Complex correctness bugs found by the transcendental dedup audit

Oracle-auditing (mpmath / NumPy) the rich-type cases of the 12 transcendental scalars whose names
collide between `core` and `functions` (`sinh cosh tanh asinh acosh atanh cbrt log2 log10 log1p
expm1 sign`) surfaced two real, public-API correctness bugs — both fixed at root in `core`:

- **`BigNumber.divide` returned 0 / lost precision when the divisor coefficient had more digits than
  the scaled dividend.** The naive `10^(precision+10)` dividend scaling is only sufficient when the
  divisor has no more digits than the dividend; an un-rounded large product (e.g. `g*g` in Newton
  iteration) as divisor collapsed the integer-division quotient toward — or all the way to — zero.
  **Impact: catastrophic** — `cbrt(bignumber(2))` returned `~4.6e-18` instead of `1.2599…`, and
  `sqrt`/`asinh(BigNumber)` degraded to ~11 significant digits. Fix widens the scale by the digit
  deficit `max(0, bDigits - aDigits)`; when `bDigits ≤ aDigits` it is bit-identical to before, so no
  previously-correct division changes. `cbrt`/`sqrt`/`asinh(BigNumber)` now reach full precision
  (~50–63 digits, ln-dependent ones bounded by the ~50-digit LN2/LN10 constants); `asinh(BigNumber)`
  is once again an odd function (negative-argument cancellation resolved).
- **`Complex.acosh` returned the wrong branch (negative real part) for `Re(z) < 0`**, and the wrong
  sign of π on the `z < -1` real-axis cut. The principal value (C99 Annex G / DLMF 4.37 / NumPy) has
  `Re ≥ 0`. Fix uses the factored `ln(z + √(z-1)·√(z+1))` instead of `ln(z + √(z²-1))`, which selects
  the correct Riemann sheet. E.g. `acosh(-1+0.5i)`: `(-0.733, -2.467)` → `(0.733, 2.467)`.

New `functions/tests/gap-transcendental-richtype-oracle.test.ts` pins every BigNumber/Complex/Fraction
rich-type case of all 12 against the mpmath/NumPy oracle (relative tolerance `1e-40`…`1e-50` for
BigNumber, `1e-12` for Complex), plus IEEE-754 `sign` edges (`-0`, `NaN`) and regression guards for
both core fixes. This is the parity guard justifying the dedup allowlist below.

### Dedup — allowlist transcendental hot-path-inline collisions (`TRUE_DUPLICATE` 116 → 104)

The 12 transcendental name-collisions are **not** accidental duplicates: `functions` inlines `Math.*`
in the `number` case (V8 hot-path guard, kept local per `project-all-libraries-build-on-core`), while
`core/src/number.ts` exports the scalar `number→number` primitive for cold consumers. The functions
definer is already auto-tagged `DISPATCH_VARIANT` (a `mathTyped` registration); allowlisting the sole
remaining `core/src/number.ts` `PLAIN` definer flips all 12 to `ALLOWLISTED`. Guarded by the oracle
parity test above (not a bare allowlist). `duplicate-baseline.json` re-seeded to 104;
`check:duplicates:fast` passes; 0 cycles.

### Dedup — compat-parity guard + bitwise/fft allowlisting (`TRUE_DUPLICATE` 135 → 116)

Tail slice of the cross-package deduplication campaign. Two adversarial reviewers (Gemini + OpenAI)
converged on the classification; this executes their endorsed conclusions.

- **fftshift/ifftshift consolidated onto one roll algorithm** (real DRY elimination, wire-not-delete).
  `functions/src/signal/fft.ts` now defines a single generic `rollBy<T>`; the generic `fftshift<T>`/
  `ifftshift<T>` (complex-FFT toolkit) and the public `number[]` surfaces in
  `functions/src/signal/fft-helpers.ts` (package `index.ts` exports) both delegate to it — one algorithm,
  two thin typed surfaces, no behavior change. New `functions/tests/signal/fftshift-parity.test.ts`
  asserts the two surfaces produce identical rolls on a shared even/odd/empty/single corpus + the numpy
  floor/ceil convention.
- **compat parity guards** (`compat/tests/parity-oracle.test.ts`). `compat/src/shims.ts` REIMPLEMENTS
  several homonyms independently of the `functions`/`core` twins to pin mathjs semantics (`std`/`variance`
  default 'unbiased'; self-contained `det`; `Math.*` trig wrappers; `Complex`-method `conj`/`re`/`im`/`arg`).
  Rather than allowlist blindly ("a divergent compat impl is exactly how a past 10⁶× variance bug hid"),
  each is now guarded by a test that anchors it to the **numpy oracle** AND cross-checks `compat.X ≡
  functions.X`. **Finding: no divergence — compat, functions, and numpy agree to full double precision**
  (variance `[1,2,3,4,5,8,13]` = 17.142857142857142; det `[[6,1,1],[4,-2,5],[2,8,7]]` = −306; etc.); the
  compat bodies are independent implementations that converge, which the guard now protects.
- **Allowlisted three verified-intentional categories** in
  `tools/create-dependency-graph/duplicate-allowlist.json`, each with a concrete reason:
  compat reimplementing homonyms (`variance`/`std`/`det`/`conj`/`re`/`im`/`arg`/`acos`/`asin`/`atan`/
  `atan2`, guarded by the parity test); `functions`+`parallel` **bitwise** dispatch-variants
  (`bitAnd`/`bitOr`/`bitNot`/`leftShift`/`rightArithShift`/`rightLogShift` — verified by reading both:
  `parallel` = chunked `Int32Array` worker kernel, `functions` = scalar/BigNumber `mathTyped` dispatch;
  `bitXor` stays flagged pending its 3rd BigNumber definer); and `fftshift`/`ifftshift` (public wrapper
  allowlisted so `fft.ts`'s generic is the single canonical body).
- **Runtime `TRUE_DUPLICATE` 135 → 116** (19 flipped: 11 compat + 6 bitwise + 2 fft);
  `duplicate-baseline.json` re-seeded to 116; `check:duplicates:fast` passes; 0 cycles.
- **Honest remaining-work inventory:** new `docs/Architecture/duplicate-backlog.md` groups the 116 residual
  eliminations (matrix-domain routing — with the already-routed dispatch-variants distinguished from the
  genuine independent bodies like `cholesky`; transcendental temperature-split; and two **HUMAN-DECISION**
  clusters: the WasmLoader SHA-384 security ADR and the workerpool `#27`-paused caps).

### Added — wire `check:duplicates` into the pre-commit hook (the "resolve forever" capstone)

`npm run check:duplicates` (added earlier, see "`check:duplicates` prevention gate" below) is now
wired into `.husky/pre-commit`: every commit fails if it introduces a NEW cross-package
`TRUE_DUPLICATE` beyond `docs/Architecture/duplicate-baseline.json` (the campaign's current 135
runtime accepted names), naming the offending symbol, its defining files, and the remediation
(consolidate onto the canonical, add to `duplicate-allowlist.json` if legitimately independent, or
re-run `gen-duplicate-baseline.mjs` if it's an accepted new backlog item).

- `tools/create-dependency-graph/check-duplicates.mjs` gained a `--no-regen` flag that skips the
  full CDG re-scan and reads the already-written `docs/Architecture/duplicate-symbols.json`
  as-is — new `check:duplicates:fast` npm script (`check:duplicates --no-regen`).
- `.husky/pre-commit` runs `check:duplicates:fast` on every commit, placed after the existing
  gated `docs:deps` regen step (which already refreshes `duplicate-symbols.json` whenever a
  commit touches package `src/`) and before `lint-staged` — so the gate reads fresh data without
  ever triggering a second `docs:deps`/`build:wasm` run. Cost: well under a second (measured
  ~0.3-0.4s), vs. minutes for a full CDG re-scan.
- Verified: a normal commit passes silently; injecting a synthetic duplicate
  (`export function __gateProbe()` in `core/src/constants.ts` + `matrix/src/config.ts`) and
  running the hook end-to-end (`sh -e .husky/pre-commit`, matching husky's actual invocation)
  correctly aborted the commit at the `check:duplicates:fast` step (exit 1, before `lint-staged`
  ever ran), naming `__gateProbe` and both files. The synthetic addition was then reverted.

### Dedup — cross-package TYPE declarations (core, expression, functions, matrix, parallel, tensor)

Triage + consolidation pass over the `docs/Architecture/duplicate-symbols.json` **`types`**
section (68 flagged `TRUE_DUPLICATE` type/interface names — distinct from the runtime-symbol dedup
passes above/below). Every declaration was read and structurally compared before deciding
consolidate vs. allowlist; the `is.ts`-guard-adjacent types found here follow the same
already-established "hot-path, kept local" rule as the runtime `is*` guards.

- **Consolidated onto a single canonical declaration + type-only re-export shims** (14 names,
  verified byte-identical or safely reconcilable before merging):
  - `FactoryMeta` (`expression`/`functions` → re-export from `@danielsimonjr/mathts-core/internal`;
    the surrounding header comment already *claimed* this was consolidated but the interface was
    still redeclared locally — fixed to match the claim).
  - `RangeForEachCallback`/`RangeMapCallback`/`RangeFormatOptions`/`RangeJSON` (`functions` → core's
    public `.` export). The callback pair differed only in `index: [number]` vs. core's
    `index: number[]` — a tuple is always assignable to the wider array type, so every real call
    site keeps type-checking under core's version.
  - `NestedArray` (`functions`, `tensor` → thin wrappers over core's generic `NestedArray<T>`;
    `functions` keeps its `T = MatrixValue` default via a local alias, `tensor` specializes to
    `NestedArray<number>` since Tensor is Float64Array-backed).
  - `MatrixDimensions` (`matrix` → re-export from core's public `.` export).
  - `ComplexValue` (`functions/src/numeric/matrix-functions.ts` → re-export from
    `@danielsimonjr/mathts-core/internal`; verified core's `ComplexValue` is the same minimal
    `{re, im}` shape, not a richer class as first assumed).
  - `ImportOptions` (`functions/src/core/create.ts` → import from the sibling
    `function/import.ts`, which the file already imported `importFactory` from).
  - `PoolOptions`/`ExecOptions`/`PoolStats` (`parallel/src/index.ts` → re-export from
    `@danielsimonjr/mathts-workerpool`, replacing a local copy whose own comment said "locally
    defined to avoid type resolution issues" — the re-export compiles cleanly).
  - `LoadingMetrics`/`WasmManifest` (`functions`, `matrix` → new shared home
    `core/src/types/wasm-loader.ts`, exported via `@danielsimonjr/mathts-core/internal`; both WASM
    loaders bind the same `mathts-as.wasm` binary and had byte-identical perf-metrics/manifest
    shapes despite the packages' documented functions↔matrix import-cycle constraint — core is
    reachable from both without recreating that cycle. `WasmModule` itself stays local per package:
    each declares a genuinely different subset of the AssemblyScript export surface.
- **Allowlisted as genuinely distinct** (`tools/create-dependency-graph/duplicate-allowlist.json`,
  ~40 names across ~20 entries): the AST-node/collection duck-type guards living beside the
  hot-path `is*` functions in `expression/src/utils/is.ts` + `functions/src/utils/is.ts`
  (`Node`/`AccessorNode`/…/`SymbolNode`/`PartitionedMap`/`ResultSet`/`Help`, plus
  `BigNumber`/`Complex`/`Fraction`/`Unit`/`Matrix`/`DenseMatrix`/`SparseMatrix`/`Range`/
  `IndexDimension`/`Index` and their additional per-consumer minimal-view copies in
  `functions/src/{types.ts,type/**,matrix/**,algebra/solver/**}`); `FactoryFunction`/
  `CreateFunction` (proven-incompatible generic constraints on `TDeps`, already documented in each
  file, PLUS a third unrelated `FactoryFunction` shape living in `core/src/factory/factory.ts`);
  `TypeDef`/`ConversionDef` (byte-identical shapes in `core/src/typed/mathts-typed.ts` and
  `packages/typed-function`, but core has no dependency edge onto the workspace typed-function
  package — it depends on the external `typed-function` github fork instead — so there is no valid
  import path without adding an unrelated coupling); `BackendType`/`MatrixBackend`,
  `BigNumberConstructor`, `ComplexConstructor`, `BigNumberValue`, `UnitDef`, `UnitInstance`,
  `ConfigOptions`, `WasmModule`, `CholeskyResult`, `FFTResult`, `ExecutionMode`,
  `MatrixConstructor`, `TypedFunction`, `TypeTest`, `SymbolicAnalysis`, `SparseMatrixData`,
  `MathNode`, `ParallelResult` (each independently verified structurally different — see the
  allowlist file for the exact shape comparison behind each verdict).
- **One diverged-but-unmerged finding, reported rather than forced:** `CompiledExpression`
  (`expression/src/compiler/compile.ts` vs. `expression/src/node/Node.ts`) — `compile.ts`'s
  `evaluate()` genuinely accepts `Record<string, unknown> | Scope` at runtime (used when
  `userScope` is a `Scope` map), while `Node.ts`'s declared type only allows
  `Record<string, unknown>`. `compile.ts` already imports `Node.ts`'s `MathNode`, so merging onto
  `Node.ts`'s (narrower) type would either need to widen `Node.ts` or silently narrow
  `compile.ts`'s real accepted input — left as a flagged, allowlisted divergence for a follow-up
  rather than forced in this type-only pass.

Type `TRUE_DUPLICATE` count: **68 → 0** (0 type duplicates remain; `duplicate-baseline.json`
regenerated down from 203 combined runtime+type entries to 135, all runtime). Runtime dedup is
unaffected (135, unchanged). `npm run typecheck` clean (32/32 tasks), `eslint` clean on all touched
packages (core/expression/functions/matrix/parallel/tensor), full `core`/`expression`/`functions`/
`matrix`/`tensor`/`parallel`/`typed-function`/`workerpool` suites green (functions alone: 4048
passed / 94 skipped, including `tests/is-guards-local.test.ts`), and `npm run check:duplicates`
passes (135 current == 135 baselined, 0 new).

### Dedup — math constants + DEFAULT_CONFIG cluster (core, compat, functions)

Cross-package dedup pass over the `docs/Architecture/duplicate-symbols.json` math-constant +
config cluster (starting point: 142 runtime `TRUE_DUPLICATE` names).

- **Math constants** (`LN2`/`LN10`/`LOG2E`/`LOG10E`/`SQRT2`/`SQRT1_2`): `compat/src/shims.ts` was
  redefining all six from `Math.*` directly instead of re-exporting `@danielsimonjr/mathts-core`'s
  canonical `core/src/constants.ts` copies. Confirmed byte-identical values (both derive from the
  same `Math.*` globals) before switching `compat` to import + re-export core's constants
  (alias-delegation form, matching the file's existing `add`/`sub`/… delegation pattern). The
  AssemblyScript mirror in `assembly/src/ops/scalar.ts` is untouched (separate compilation target,
  already allowlisted). `E`/`PI`/`PHI`/`TAU` were not flagged — compat's `e`/`pi`/`phi`/`tau` are
  lowercase mathjs-style names, not the same symbol as core's uppercase constants.
- **`functions/src/core/config.ts`**: was a byte-for-byte copy of `core/src/config.ts`'s
  `ConfigOptions`/`MathJsConfig`/`DEFAULT_CONFIG` (confirmed identical). Consolidated: added these
  to `@danielsimonjr/mathts-core/internal` (new export, no existing collision) and turned
  `functions/src/core/config.ts` into a thin re-export shim, so all ~50 existing
  `../core/config.js` import sites across `functions/src/` keep working unchanged.
- **`DEFAULT_CONFIG` verdict — package/module-specific, allowlisted (not consolidated).** After the
  above fix, three distinct `DEFAULT_CONFIG` definitions remain, each a genuinely different shape
  for a different subsystem: `core/src/config.ts`'s `ConfigOptions` (mathjs-style
  relTol/absTol/matrix/number/predictable tolerance config, internal-only), `core/src/factory/
  factory.ts`'s `MathTSConfig` (the public factory-registry/backend-routing config — precision/
  preferredBackend/wasmThreshold/gpuThreshold/parallelEnabled), and `matrix/src/config.ts`'s
  `MatrixConfig` (backend enable/preference/threshold + adaptive-tuning + profiling, matrix-only
  fields). Added all three to `tools/create-dependency-graph/duplicate-allowlist.json` with reason
  "package/module-specific default config" and regenerated `docs/Architecture/duplicate-
  baseline.json` accordingly.

Runtime `TRUE_DUPLICATE` count: **142 → 135** (all 7 targeted names — the 6 constants +
`DEFAULT_CONFIG` — now `ALLOWLISTED`). `npm run check:duplicates` passes (203 current == 203
baselined, 0 new). Full `core`/`functions`/`matrix`/`compat` suites green (functions: 4048 passed /
94 skipped), `npx tsc --noEmit` clean and `eslint` clean on all four touched packages.

### Guarded — remaining scalar arithmetic ops (Bucket C, slice 2) (functions)

Extends the Bucket-C "temperature split" equivalence sweep (slice 1, below) to the rest of the
inventory: every scalar op that exists BOTH as a plain primitive in `core/src/arithmetic/scalar.ts`
AND as a `mathTyped` dispatcher case in `functions/src/typed/arithmetic.ts` — `add`/`subtract`/
`multiply`/`divide`/`abs` (`pow`/`round`/`fix`/`equal` were slice 1).

**No divergence found.** Unlike slice 1 — where the typed dispatcher's rich-type cases
re-implemented DISTINCT policy that had silently drifted from core (three real bugs) — inspection
and a fast-check equivalence sweep confirm every case in these five ops is a direct one-liner
forward to the SAME shared instance method in both files (`a.add(b)`, `x.abs()`, same-type cases;
order-preserving `asComplex`/`asFraction`/`asBigNumber` promotion for the cross-type number+Complex/
Fraction/BigNumber cases — verified explicitly for the non-commutative `subtract`/`divide`, since
getting promotion order wrong is exactly the class of bug slice 1 found in `pow`). There is only one
implementation of the underlying policy being called from two sites, so **no delegation was made** —
delegating would add a redundant cross-module call with zero divergence-safety benefit.

**Rule applied:** DELEGATE to core when two call sites embody distinct branching/algorithm choices
that can drift apart (slice 1's case); GUARD BY TEST ONLY when both call sites are a direct forward
to the same shared method (this slice) — the equivalence test is the safety net that fires if that
ever stops being true. Hot `number`/`bigint` cases are untouched (still inline).

Added 24 fast-check properties + an edge corpus (±0, NaN, ±Infinity, denormals, negative inputs) to
`functions/tests/dedup-bucketC-arithmetic-equivalence.test.ts` (44 tests total, all green), covering
same-type and cross-type (number+rich-type, both operand orders) cases for all five ops. Full
`functions` suite green (4041 passed); the one failure seen in a full-suite run
(`gap-stats-breadth-oracle.test.ts`'s `tTestPower` `solveFor: 'nobs'`, a 5000ms vitest timeout) is
pre-existing and unrelated — reproduced identically on the clean `main` baseline via `git stash`, not
touched here. `npm run docs:deps` TRUE_DUPLICATE count unchanged (142 runtime / 69 types) — confirms
these are `DISPATCH_VARIANT`, not `TRUE_DUPLICATE`; the win is divergence-safety, not the count.

### Fixed — three live `pow`/`round`/`equal` bugs on BigNumber/Fraction/float (functions)

Three public-API correctness bugs, all from the typed dispatchers in
`functions/src/typed/arithmetic.ts` re-implementing scalar policy that had DIVERGED from the
correct, oracle-pinned version in `core/src/arithmetic/scalar.ts`:

- **`pow(bignumber(2), 0.5)` returned `1`** (should be `1.4142…`). The `BigNumber` case called
  `a.pow(b)` unguarded; a non-integer exponent of an exact decimal silently collapsed to 1. Core
  guards non-integer exponents and falls back to double-precision `Math.pow`. `pow(fraction(3),
  2.9)` had the same class of bug via `a.pow(Math.floor(b))` — it **silently floored the exponent**
  (returned `27` instead of `24.19…`).
- **`round(bignumber(-2.5))` returned `-3`** (should be `-2`). The `BigNumber` case used
  `a.round()` (half-away-from-zero); core uses `x.round(0, 'halfCeil')` so BigNumber rounding is
  type-consistent with `number`/`Fraction` (`round(-2.5) = -2` everywhere).
- **`equal(0.1 + 0.2, 0.3)` returned `false`** (should be `true`). The `number,number` case used
  strict `===`; mathjs parity (and core's `equal`) is **tolerance-based** via `nearlyEqual`
  (`relTol`/`absTol`). Floats are almost never bit-equal after arithmetic, so strict `===` was the
  wrong policy for a public math `equal`.

Fixed at root via the **Bucket-C "temperature split"**: the rich-type / policy dispatch cases
(`BigNumber`/`Fraction`/`Complex` for `pow`/`round`/`fix`/`equal`, plus the tolerance-based
`number,number` `equal`) now **delegate to core's scalar primitive** instead of carrying a
divergent copy, while the hot `number`/`bigint` arithmetic cases **stay inline** (delegating them
would route the hottest path through core's polymorphic ladder → type-feedback pollution). All
values cross-checked against numpy (`2**0.5`, `3**2.9`, `np.isclose(0.1+0.2, 0.3)`). A new
equivalence guard (`functions/tests/dedup-bucketC-arithmetic-equivalence.test.ts`) proves the
typed dispatcher's rich-type output ≡ core's primitive over a fast-check generator + an explicit
edge corpus, so the copies can never silently drift again. Microbench: the hot `number` path is
unchanged (inline); the delegation adds only ~0.13–0.41 µs/call on the inherently-slow rich-type
(BigNumber/Fraction) cases, negligible against those exact-arithmetic operations and justified by
fixing three wrong answers.

### Changed — CDG `duplicate-symbols` detector is now classification-aware (alias/dispatch/allowlist/true)

The `duplicate-symbols` detector's name-grouping over-counted: it flagged legitimate
typed-dispatch variants, const-alias delegations, deliberately-kept hot-path guards, and
AssemblyScript/`VERSION`-string false positives alongside real merge targets, reporting a flat
253 runtime "duplicates". `detectDuplicateSymbols` (`tools/create-dependency-graph/create-dependency-graph.ts`)
now classifies every flagged name into one of four `DupEntryTag`s: **ALIAS_DELEGATION** (a
definer whose body is `export const X = Y` where `Y` resolves to an imported symbol — e.g.
`compat/src/shims.ts`'s `export const abs = _abs` — excluded as a forward, not an independent
body; if <2 real bodies remain the whole name is dropped into this bucket); **DISPATCH_VARIANT**
(>=2 `export const X = mathTyped('X', {...})` registrations of the same public name across
packages — e.g. `abs`/`add` in `functions` vs `matrix` — distinct dispatch surfaces, Bucket C
delegation candidates, not copy-paste duplicates); **ALLOWLISTED** (matches the new
`tools/create-dependency-graph/duplicate-allowlist.json`, seeded with the hot-path `is*` guard
family kept local per `project-all-libraries-build-on-core`, the AssemblyScript `assembly/src/**`
mirror layer that can't import `core`, and the three per-package `VERSION` strings); and
**TRUE_DUPLICATE** — the actionable remainder. `duplicate-symbols.{json,md}` now report a
per-category summary line plus the existing per-name detail (each definer annotated with its
own sub-tag/reason); the runtime **TRUE_DUPLICATE count dropped from 253 to 142**
(17 DISPATCH_VARIANT, 7 ALIAS_DELEGATION, 87 ALLOWLISTED explain the rest).

### Added — `check:duplicates` prevention gate (baseline-diff, not yet hook-wired)

`npm run check:duplicates` (`tools/create-dependency-graph/check-duplicates.mjs`) regenerates
the duplicate-symbol analysis and fails on any `TRUE_DUPLICATE` name beyond
`docs/Architecture/duplicate-baseline.json` (the campaign's current, shrinking backlog — seeded
at 142 runtime + 69 type = 211 accepted names via the new one-off
`tools/create-dependency-graph/gen-duplicate-baseline.mjs` generator), naming the new
duplicate's defining files and suggesting reuse of the canonical definer (or an
`duplicate-allowlist.json` entry if it's legitimately independent). Verified to PASS on the
current tree and FAIL when a synthetic same-name duplicate is injected. Not yet wired into the
pre-commit hook — a deliberate follow-up so the full CDG re-scan doesn't slow down every commit
during the in-flight consolidation campaign.

### Changed — cross-package dedup, Bucket B slice 1: `factory`/`string`/`bignumber-formatter` utils → core/internal

`expression` and `functions` each carried duplicate mathjs-derived cold-utility copies (dead
`.ts→.ts` sync residue) for `factory` helpers, generic-value string formatting, and BigNumber
formatting. Consolidated the PROVEN-equivalent subset onto `@danielsimonjr/mathts-core/internal`
(alongside the existing `number.ts`/`object.ts` canonicals), following the
`project-all-libraries-build-on-core` principle. New `core/tests/helpers/equivalence.ts` —a reusable
fast-check property harness (`assertEquivalent`: structural/numeric comparison + input-mutation
detection via deep-freeze + snapshot diffing) — proved (or disproved) equivalence per function before
any redirect; see `functions/tests/dedup-bucketB-equivalence.test.ts` (18 property/regression tests).

**Consolidated** (redirected to core, re-exported under original names — zero API changes):
`isFactory`, `assertDependencies`, `isOptionalDependency`, `stripOptionalNotation` (+ `LegacyFactory`/
`DependencyName` types); `format`/`stringify`/`compareText`/`escape` (generic-value string
formatting, core exports as `formatGeneric` internally — `number.ts` already owns `format` for plain
numbers in the same barrel); `format`/`toEngineering`/`toExponential`/`toFixed` (BigNumber/decimal.js
formatting, core exports as `*BigNumber` internally, same collision-avoidance reason). `endsWith` in
`expression`'s `utils/string.ts` was ALSO redirected — it was already identical to (and redundant
with) `core/shared.ts`'s canonical `endsWith`.

**NOT consolidated — two divergences found and reported, not silently resolved:**
- `factory()`/`FactoryFunction`/`CreateFunction`: core's `CreateFunction<TDeps extends
  Record<string, unknown>, TResult>` constraint is measurably INCOMPATIBLE with real call sites —
  redirecting it broke `tsc --noEmit` (expression: dozens of TS2345 errors; functions has 259+
  `factory()` call sites in the activated mathjs-factory layer and would fail the same way). Both
  packages' local `CreateFunction` already carry an `any`-based workaround for exactly this
  (pre-existing, documented eslint-disable comments) — core's stricter version cannot be swapped in
  without a further type-level design change, which is out of this slice's scope. Kept fully local
  in both packages, unchanged.
- `sortFactories`/`create`: core's `sortFactories` THROWS on any circular dependency, direct or
  indirect (`core/tests/factory-sort.test.ts` pins this intentionally — commit `32fe7051`,
  "detect circular references in dependencies"). Both packages' local copies only special-case direct
  2-cycles (silently preserving input order) and otherwise break longer cycles via a visited-set
  guard WITHOUT throwing — proven via a dedicated property test
  (`functions/tests/dedup-bucketB-equivalence.test.ts`, "PROVEN DIVERGENCE" block: a direct A↔B cycle
  and an indirect A→B→C→A cycle both throw in core, don't throw in either package). `expression` and
  `functions` agree with each other; core's behavior is a later, deliberate fix that never propagated.
  Kept fully local in both packages pending adjudication.

**Side effect found (not fixed — flagged for a future slice):** with `assertDependencies` redirected,
`expression/src/error/MathjsError.ts` and `functions/src/error/MathjsError.ts` lost their only
in-package caller and are now unreferenced dead code (confirmed independently by
`docs/Architecture/unused-analysis.md`, which now lists both). `MathjsError` is itself a 3-way
mathjs-derived duplicate (core/expression/functions all define an identical class) — a natural Bucket
B follow-up, deliberately not folded into this slice.

`docs/Architecture/duplicate-symbols.json` runtime-duplicate count: **287 → 280** (types: 71 → 70).
`npm run typecheck` 32/32, `eslint` clean on touched files, full `core`/`expression`/`functions` test
suites green (760 / 1977 / 3942 passing, no regressions) plus the new equivalence suite (18/18).

### Changed — cross-package dedup, Bucket B slice 2: `array`/`collection`/`map` utils → core/internal

The big cold-util cluster: `expression` and `functions` each carried a full duplicate copy of
mathjs-derived `array.ts` (~1030 lines), `collection.ts` (~240 lines), and `map.ts` (~270 lines) —
`deepMap`/`deepForEach`/`flatten`/`reshape`/`resize`/`squeeze`/`map`/`forEach`/`filter`/`reduce`/
`concat`/`scatter`/`get`/`createMap`/`ObjectWrappingMap`/`PartitionedMap`, etc. Unlike slice 1, core
had NONE of these — the canonical bodies were newly relocated into `core/src/{array,collection,map}.ts`
and re-exported from `core/src/internal.ts` (aliased where needed: array.ts's `clone`/`get` collide
with `object.ts`'s generic `clone`/`get`; array.ts's and collection.ts's own `deepMap`/`deepForEach`
collide with each other). `IndexError`/`DimensionError` (thrown by array.ts/collection.ts) and the
sandbox helpers `getSafeProperty`/`setSafeProperty`/`isSafeProperty` (needed by map.ts's
`ObjectWrappingMap`) got internal-only, non-exported mirror copies in core (`core/src/error/
IndexError.ts`, `core/src/error/DimensionError.ts`, `core/src/customs.ts`, `core/src/switch.ts` for
collection's private `_switch`) — the packages' own copies of these remain untouched (they have many
other call sites; a future dedup slice), and are NOT part of this slice's public surface. The security
invariant is unaffected: `expression`'s real sandbox call sites (compiler, node accessors) still import
`getSafeProperty`/`setSafeProperty`/`getSafeMethod` from `expression/src/utils/customs.ts` unchanged.

Every shared function was proven equivalent via `core/tests/helpers/equivalence.ts`'s fast-check
harness against a FROZEN pre-redirect snapshot of both packages' original bodies (`functions/tests/
fixtures/dedup-bucketB-slice2/*-original.ts`, `git show`-captured before the redirect) — see the new
`functions/tests/dedup-bucketB-slice2-equivalence.test.ts` (43 tests: property-based for the pure
array/value functions, representative-example-based for the handful requiring Matrix/Index/
SparseMatrix-shaped mocks).

**Divergences found, reconciled, and reported (not silently merged):**
- `[Symbol.iterator]` on `ObjectWrappingMap`/`PartitionedMap` — expression's copy assigned it
  dynamically in the constructor via a type-erasing cast (`(this as unknown as {...})[Symbol.iterator]
  = this.entries`), which worked at runtime but was a latent `implements Map<K, V>` type-soundness
  bug: TS2420 ("incorrectly implements interface 'Map'... '[Symbol.iterator]' is missing") downstream
  under `skipLibCheck: false`. functions's copy had ALREADY fixed this with a real, correctly-typed
  method (`MapEntryIterator<K, V>` derived from the installed TS lib). core adopts functions's fix —
  this redirect actively FIXES the latent bug in expression, it doesn't just relocate it.
- `createEmptyMap`/`createMap` generic default — expression used `<K = string, V = unknown>`, functions
  used `<K = unknown, V = unknown>`. Compile-time-only (erased at runtime, no behavioral difference);
  reconciled to `K = string`, matching `ObjectWrappingMap`/`PartitionedMap`'s own `K = string` default
  already shared by both packages, and the semantically sensible default for a variable-name-keyed
  "scope" map. Verified the one real call site relying on inference (`functions/src/algebra/
  simplify.ts`'s `Map<string, unknown> = createEmptyMap()` parameter default) is satisfied directly.
- `initial()` (get-all-but-last-element) existed ONLY in expression's `array.ts` copy — and was dead
  code even there (unused outside its own definition). Re-exported from expression's shim only;
  functions never had it and doesn't get it in its own shim (back-compat, not an invented new surface).
- `toObject()` (unwrap a `Map`/`ObjectWrappingMap` to a plain object) existed ONLY in expression's
  `map.ts` copy, consumed by `expression/src/Parser.ts`. Re-exported from expression's shim only.
- `collection.ts`'s two copies were already functionally IDENTICAL (comment-only diff + one redundant
  cast) — straight consolidation, no reconciliation needed.
- Found (not fixed, out of scope, noted in `core/src/map.ts`'s header): `entries()` on
  `ObjectWrappingMap`/`PartitionedMap` returns a plain `{ next }` object via the shared `mapIterator`
  helper that is a real `Iterator` but was never decorated with `[Symbol.iterator]`, so
  `[...m.entries()]` throws — identically across all three copies (pre-existing, not a divergence).

`docs/Architecture/duplicate-symbols.json` runtime-duplicate count: **280 → 256** (types: 70 → 69).
`npm run typecheck` 32/32, `eslint`
clean on touched files, full `core`/`expression`/`functions` test suites green (760 / 1977 / 3985
passing [+94 skipped], no regressions) plus the new slice-2 equivalence suite (43/43).

### Changed — cross-package dedup, Bucket B commit 1: `MathjsError`/`DimensionError`/`IndexError` → core/internal

The error-class follow-up flagged in slice 1 (`MathjsError` was found unreferenced-in-package once
`assertDependencies` redirected, and is itself a 3-way duplicate) plus the internal-only mirror copies
`core` picked up in slice 2 for `array.ts`/`collection.ts` to throw correctly-shaped errors
(`core/src/error/{DimensionError,IndexError}.ts`) are now the single canonical classes for the whole
monorepo, exported from `@danielsimonjr/mathts-core/internal`. `expression/src/error/{MathjsError,
DimensionError,IndexError}.ts` and `functions/src/error/{MathjsError,DimensionError,IndexError}.ts`
are now thin re-export shims — every original exported name is preserved, including functions'
`createIndexError`/expression's `createIndexError` back-compat factory (both packages already had it;
core's canonical `IndexError.ts` gained it too).

Verified all three prior copies were behaviorally IDENTICAL before redirecting — same constructor
signatures, same message formats, same `actual`/`expected`/`relation` (DimensionError) and `index`/
`min`/`max` (IndexError) fields; the only differences were cosmetic (`captureStackTrace` destructured
vs. cast-and-check style). No divergence to reconcile, unlike slice 1's `sortFactories` finding.

**instanceof identity confirmed across package boundaries**: a `DimensionError`/`IndexError` thrown
deep in `functions` (e.g. `matrix/concat.ts`, the `matAlgo*` matrix kernels) or `expression`
(`transform/utils/errorTransform.ts`) is now `instanceof` the SAME class as core's, functions', and
expression's — there is only one class definition left. Full `core`/`expression`/`functions` test
suites re-verified green after the redirect (760 / 1977 / 3985 passing, no regressions), including the
packages' own direct-import unit tests (`expression/tests/{DimensionError,IndexError,
errorTransform}.test.ts`) which keep passing unchanged since they import from the same `../src/error/
*.js` paths, now shims.

`docs/Architecture/duplicate-symbols.json` runtime-duplicate count: **256 → 254** (types: 69 → 69,
unchanged — these are runtime classes). Note the detector only ever flagged `IndexError` (3 definers)
and `DimensionError` (2 definers — core + functions; expression's copy wasn't independently flagged by
the heuristic) as duplicates; `MathjsError` was already unreferenced-in-package on both sides post
slice-1 and never appeared in the detector's runtime-duplicate list even before this commit, so it
doesn't move the count further — it's still consolidated for identity/DRY reasons.

### Fixed — cross-package dedup, Bucket B commit 2: `sortFactories`/`create` — expression/functions adopt core's throw-on-cycle fix

Slice 1 found and deliberately did NOT redirect `sortFactories`/`create`: core's `sortFactories`
throws on ANY circular factory dependency (direct or indirect — `core/tests/factory-sort.test.ts`,
commit `32fe7051`), while `expression`'s and `functions`' local copies only special-cased a direct
2-cycle (silently preserving input order) and otherwise broke longer cycles via a visited-set guard
WITHOUT throwing — a real, if latent, correctness bug in both packages (an indirect A→B→C→A cycle
would silently produce a nonsensical load order instead of failing loudly).

**Safety verified before adopting (Rule 4) — no real cycle in either package's live factory graph.**
`sortFactories`/`create` are dead/unused machinery in BOTH packages today: neither is called from any
production code path (only from their own module and unit tests) — every real factory in both
packages is wired by hand with an explicit dependency object (`expression/tests/helpers/bootstrap.ts`
manually calls `createAccessorNode({ subset, Node })` etc.; `functions/src/factories/index.ts` +
`scope.ts` do the equivalent for the 251 activated mathjs factories), never through a name-sorted DAG
load. A static extraction of every `factory(name, dependencies, ...)` registration in each package
(regex over `const name =` / `const dependencies =` pairs, 46 in `expression`, 251 in `functions`) and
a from-scratch cycle-detection pass found **zero cycles in `functions`**. `expression`'s naive
whole-package extraction DID surface ~24 same-name self-loops (e.g. `and.transform.ts` intentionally
registers itself as `fn: 'and'` with `dependencies: ['and']`, referring to the BASE `and` factory that
lives in a different array entirely) — this is mathjs's known "transform factory shares its base
function's public name" pattern, not a real defect: it only self-loops because the synthetic
whole-package array never includes the base factory it's meant to resolve against (real bootstrap
code never assembles a factories array this way). Confirmed no real invocation anywhere combines these
name-colliding factories into one `sortFactories`/`create` call.

**Implementation:** both packages' `sortFactories`/`create` are now pure re-exports of core's
(`export { sortFactories as sortFactories, create as create } from
'@danielsimonjr/mathts-core/internal'` — internal.ts's existing `export * from './factory.js'`
already surfaced them, packages just didn't import them before). `factory()`/`FactoryFunction`/
`CreateFunction` remain local per slice 1's separate, still-valid finding (core's `CreateFunction`
generic constraint breaks real call sites) — only `sortFactories`/`create` moved, since they operate
solely on already-constructed `FactoryFunction`/`LegacyFactory` values and don't touch that generic.

**Tests added/updated:** `expression/tests/utils-factory.test.ts` and
`utils-string-object-factory-extra.test.ts`'s direct-2-cycle tests flipped from `.not.toThrow()` to
`.toThrow(/Circular dependency/)`; added an indirect 3-cycle throw test in both files. New
`functions/tests/utils-factory.test.ts` (functions had no dedicated test file for this module before)
covers the same direct/indirect-cycle-throws + non-cyclic-ordering-still-works cases.
`functions/tests/dedup-bucketB-equivalence.test.ts`'s "PROVEN DIVERGENCE (reported, not redirected)"
block is renamed "FIX ADOPTED" and its three tests flipped from asserting silent (non-throwing)
agreement to asserting all three packages throw identically on both direct and indirect cycles.

`docs/Architecture/duplicate-symbols.json` runtime-duplicate count: **254 → 253** (types: 69 →
69, unchanged). `sortFactories` drops off the list entirely (was 3 definers: core + both packages'
local copies — now 2 pure re-export forwards, 1 real definition). `create`'s count also drops (from 5
definers to 3): the 2 remaining `create`-named definitions left in the list
(`functions/src/core/create.ts`, `compat/src/index.ts`) are unrelated mathjs bootstrap functions, not
this dedup's target. `npm run typecheck` 32/32, `eslint` clean (`src` + touched `tests`), full
`core`/`expression`/`functions` test suites green (760 / 1979 / 4004 passing [+94 skipped] — +2 / +19
over the previous commit from the new/updated cycle tests).

### Added — CDG duplicate-symbols detector (`docs/Architecture/duplicate-symbols.{md,json}`)

`tools/create-dependency-graph/create-dependency-graph.ts` adds `detectDuplicateSymbols`: groups
every file's OWN-defined `functions`/`constants`/`classes` (runtime) and `interfaces`/`types`/`enums`
(type) exports by name across the whole monorepo, keeping only names with >=2 independent defining
files. A name landing in a file's `exports.reExported` (any `export { x } from './y'` /
`export type { x } from './y'` / workspace-scoped equivalent) is a re-export FORWARD, not an
independent body, and is excluded — this is the whole value of the detector, not a filter bolted on
after. The public-surface check that resolves each definer's canonical-candidate hint is refactored
out of `detectUnused` into a shared `computePublicSurface` (per-FILE, not per-package-name-union —
needed to correctly disambiguate two same-package same-name definitions like `fftshift`, which is
own-defined in both `functions/src/signal/fft.ts` and `functions/src/signal/fft-helpers.ts` but only
the latter is named-re-exported by `functions/src/index.ts`). Emits
`docs/Architecture/duplicate-symbols.json` + `.md` (runtime + type sections, sorted by definer count)
via `npm run docs:deps` (new `docs:duplicates` alias); found 287 runtime + 71 type duplicate names on
the current tree (the `is*` type-guard family, `format`/`create`/`transpose`/`abs`/`add` duplicated
across typed/factory/compat/core layers, the `fft`/`fftshift`/`ifftshift` family) — the measurement
that scopes the dedup campaign and seeds a future `check:duplicates` CI gate. Does NOT detect
typed-dispatch polymorphism (out of scope — call-graph analysis); each entry records defining files +
public flags for human triage instead.

### Added — kill-able worker-thread run timeout (`runWorkbookWithTimeout`, `mtsw run --timeout`)

`WorkbookExecutor#runReport` had no time budget — a runaway cell (e.g. an unbounded numeric
computation) hung the process forever. `workbook/src/timeout-runner.ts` adds
`runWorkbookWithTimeout(source, { timeoutMs })`: it runs the whole executor (parse + `runReport`)
inside a `worker_threads` Worker (`workbook/src/run-worker.ts`, now a third tsup build entry
alongside `index.ts`/`cli.ts`) and forcibly `terminate()`s it if it exceeds the budget, rejecting
with a `WorkbookTimeoutError`. Termination kills the worker's V8 isolate outright, so it interrupts
even a synchronous, CPU-bound runaway cell — something a same-thread `Promise.race`/`setTimeout`
budget cannot do (a blocking loop never yields back to the event loop for the timer to fire). Cell
outputs cross the worker boundary pre-formatted to strings (via the existing `formatResult`) since
class instances (Complex, matrices, …) don't survive `postMessage`'s structured clone. Wired as
`mtsw run --timeout <ms>` (routes through the worker; incompatible with `-c`/`-v`); the default
in-process path is unchanged when no timeout is given. Verified in
`workbook/tests/gap-worker-timeout.test.ts` (imports the **built** `dist/` — the worker's
`new URL('./run-worker.js', import.meta.url)` only resolves off a real on-disk file, so this suite
can't run against `src/` like its siblings) with a genuinely long CPU-bound cell (`isPrime` trial
division to the largest prime below 2^53, chained ×10 — MathTS's expression sandbox has no loop or
recursion constructs, so this is the sanctioned "very long computation" fallback for an
un-expressible `while(true)`): confirms the run is killed within the budget (not merely outraced by
a fast finish), the error message names the budget, and a normal fast run through the worker path
matches the in-process `runReport` result.

### Added — `mtsw export --format ipynb` (Jupyter notebook export)

`workbook/src/ipynb.ts` adds `toIpynb(doc)`, a sibling of the existing `toHTML`/`toTeX`/`toPDF`
exporters: renders the same `RenderDoc`/`RenderCell` model (built by the CLI's `buildRenderDoc`)
to a structurally conformant **nbformat v4** JSON document. `markdown` cells map to notebook
markdown cells; `code`/`equation`/`test`/`data`/`visualization` cells map to notebook code cells —
a computed result becomes an `execute_result` output, an error an `error` output, and a chart a
`display_data` output (inline SVG). Wired as `mtsw export --format ipynb` (alongside `html`/`tex`/
`json`/`pdf`), sharing the same run-then-render pipeline (`--no-run`, `--json`, `-o`). Covered by
`workbook/tests/gap-ipynb-export.test.ts` (structural conformance: JSON parses, nbformat v4
top-level shape, valid `cell_type`s, code cells carry `outputs`/`execution_count`, round-trips
through `JSON.parse(JSON.stringify(...))`) plus CLI export tests.

### Changed — reframe the mathjs-derived factory layer as owned first-party code

Comment/doc-only cleanup, no behavior change. The former `.ts→.ts` mathjs sync is dead (see
"Syncing from mathjs" in `CLAUDE.md`); `functions/src/factories/` and `functions/src/typed/` are
first-class active code, wired into the live graph via `factories/index.ts`. The remaining inline
comments still called this code a "synced factory"/"synced layer," misleadingly implying a
read-only mirror. Reframed ~30 comments across `functions/src/factories/index.ts`,
`matrix-bridge.ts`, `scope.ts`, `functions/src/typed/relational.ts`, `string.ts`, `bitwise.ts`,
`probability.ts`, `typed-bridge.ts`, and the top-level `functions/src/index.ts` as
"activated"/"owned" — preserving useful provenance ("mathjs-derived" as historical origin) while
dropping the live-mirroring implication. Resolves the "own the synced-mathjs layer" strategic
decision item in `TODO.md`.

### Added — B-spline fit/eval, Monte-Carlo/QMC integration

Two additive numeric routines (`functions/src/numeric/bspline.ts`, `functions/src/numeric/monte-carlo.ts`):

- **`bsplineFit(x, y, opts?)`** / **`bsplineEval(spline, xnew)`** — fit a B-spline of degree `k`
  (default cubic) to tabulated data, returned in scipy's `tck` tuple shape (`{t, c, k}`), and
  evaluate it via de Boor's algorithm (Piegl & Tiller `FindSpan`/`BasisFuns`). `s=0` (default) is
  the standard de Boor collocation construction — one basis function per data point, passing
  through every point exactly; `s>0` (or an explicit `nknots`) is a least-squares smoothing spline
  with fewer interior knots, solved via the existing `leastSquares` primitive. Distinct from the
  existing `bspline(controlPoints, degree, t)` control-point curve evaluator, which fits no data.
  Oracle-pinned: interpolation exactness (tol 1e-9), `sin` approximation at intermediate points
  (tol 1e-3), and a cross-check against scipy `splrep`/`splev` (`splev(1.0)` ≈ 0.84144992, tol 1e-4
  — knot conventions differ slightly between constructions, hence the looser tolerance).
- **`monteCarloIntegrate(f, bounds, opts?)`** — Monte-Carlo / quasi-Monte-Carlo integration over an
  axis-aligned box. `method: 'uniform'` (default) uses the package's existing seeded RNG
  (`createRng`) and returns a genuine sample-variance `stderr`; `'halton'` is a dimension-general
  low-discrepancy sequence; `'sobol'` is a genuine Antonov-Saleev (Gray-code) Sobol sequence
  restricted to 1-2 dimensions — the only two whose direction numbers are fully forced by the
  Sobol recurrence with no external Joe-Kuo lookup table (verified point-for-point against
  `scipy.stats.qmc.Sobol(d=2, scramble=False)`). QMC methods report `stderr: 0` (documented: their
  points aren't independent, so a variance-based CI isn't meaningful). Oracle-pinned: `∫_0^1 x² dx`
  and the unit-disk-indicator integral both land within a 4-sigma band of their known values, and
  Halton/Sobol both converge faster than uniform MC at matched `n`
  (`functions/tests/gap-numerics-bspline-mc-oracle.test.ts`, 18 tests).

Scope note: general PDE/method-of-lines (`solvePDE` remains 1-D-heat-only), BDF/Radau stiff solvers
(RODAS already covers tight-tolerance stiffness), `solveODESystem` error control, and DAE/DDE
support remain out of scope — a substantially larger sub-project each, deliberately deferred.

### Added — niche special functions: polylog, Struve H/L, Kelvin ber/bei, Barnes-G

Six additive `@danielsimonjr/mathts-functions` special functions (`functions/src/special/niche.ts`),
following the plain-exported-function pattern already used by `hypergeometric.ts` /
`polygamma-orthopoly.ts` (no typed-function array/WASM dispatch overloads):

- **`polylog(s, z)`** — polylogarithm `Li_s(z)` via its defining series (converges for `|z| < 1`);
  analytic continuation to `|z| >= 1` is out of scope and throws.
- **`struveH(v, z)`** / **`struveL(v, z)`** — Struve H and modified Struve L functions via their
  power series (DLMF 11.2.1), evaluated by a term-recurrence ratio seeded from two `lgamma` calls
  (avoids recomputing Gamma per order / overflow from large individual Gamma values).
- **`kelvinBer(x)`** / **`kelvinBei(x)`** — Kelvin functions ber(x), bei(x) (order 0) via their
  power series (DLMF 10.65.1).
- **`barnesG(z)`** — Barnes G-function for real `z > 0`, via the functional equation
  `G(z+1) = Γ(z)·G(z)` to shift `z` up until the DLMF 5.17.5 asymptotic expansion of `ln G`
  converges to machine precision, then unwinding the shift.

All six oracle-pinned against `mpmath` (dps=25): relative error < 1e-11 across every reference
value, most well under 1e-12 (`functions/tests/gap-special-niche-oracle.test.ts`, 23 tests). Lerch
Φ, Coulomb wave functions, Mathieu functions, parabolic-cylinder functions, spheroidal wave
functions, and the Riemann-Siegel Z function remain — highly specialized, deliberately deferred to
a future chunk.

### Added — stats breadth: GLM (Poisson/Gamma), multivariate-normal PDF/sampling, t-test power

Three additive `@danielsimonjr/mathts-functions` statistics primitives:

- **`glm(X, y, opts)`** (`functions/src/ml/glm.ts`) — generalized linear models via IRLS/Fisher
  scoring, generalizing the existing `logisticRegression` IRLS (whose Newton step is only equivalent
  to Fisher scoring because the logit link is canonical for Bernoulli) to `family: 'poisson'` (log
  link) and `family: 'gamma'` (log or inverse/canonical link). Same `opts.intercept` convention as
  `ols`. Mustart initialization matches R's `glm.fit`/statsmodels (`y + 0.1` for Poisson, `y` for
  Gamma). Oracle-pinned against `statsmodels.GLM.fit`: Poisson coefficients match to 1e-4, Gamma
  (both links) to 1e-4.
- **`mvnPdf(x, mean, cov)`** / **`mvnSample(mean, cov, n, opts?)`** (`functions/src/stats/mvn.ts`) —
  multivariate-normal density and Cholesky-based sampling (`x = mean + L·z`), handling both the 1-D
  scalar case and the general k-D case. `mvnPdf` is a thin wrapper over the existing
  `multivariateNormal` distribution object; `mvnSample` reuses that module's Cholesky factorization
  (now exported as `cholesky` from `typed/dist-objects.ts`) and the package's existing seeded-RNG
  infrastructure (`probability/util/seededRNG.ts`) for reproducible draws. `mvnPdf` pinned to `scipy
  multivariate_normal.pdf` (1e-6); `mvnSample`'s empirical mean/covariance over 20000 seeded draws
  matches the input parameters to ~0.1.
- **`tTestPower(effectSize, nobs, alpha, opts?)`** (`functions/src/stats/power-analysis.ts`) —
  two-sample t-test power via the existing `noncentralTCDF` (Phase 4) and `studentTQuantile`
  building blocks; no distribution math duplicated. `opts.solveFor: 'nobs'` solves (by bisection) for
  the per-group sample size needed to reach a target power. Matches
  `statsmodels.stats.power.tt_ind_solve_power` to 1e-3 (power) / 1e-1 (nobs).

Covered by `functions/tests/gap-stats-breadth-oracle.test.ts`. Follow-ups (Gaussian-process
regression; Dirichlet/Wishart and other multivariate-distribution sampling) are larger, separate
chunks — not part of this one.

### Added — stiff `solveODE`: 4th-order RODAS method + analytic Jacobian option

`@danielsimonjr/mathts-functions` `solveODE` gains `method: 'RODAS'` — Hairer & Wanner's 4th-order,
6-stage, L-stable, stiffly-accurate Rosenbrock method (`functions/src/numeric/solveODE.ts`,
`rodasSolve`). It reuses the existing linearly-implicit structure (form `E = I/(γh) − J`, one LU
factorisation per step solved against each stage), extended to six stages with 4th-order weights
and an embedded 3rd-order error estimate (the last stage increment `k6`). Being 4th order it reaches
tight tolerances in far fewer steps than the 2nd-order `Rosenbrock` (ode23s) — e.g. the linear stiff
`y'=-1000y` to `y(0.01)` at `tol=1e-8` takes **256 steps vs 1487** (≈5.8× fewer). The published
coefficient tableau is verified numerically (halving `h` drops the fixed-step error ≈16×, confirming
4th order) and against scipy Radau on the Robertson problem. RODAS retains the `h·d_i·∂f/∂t` term so
it stays 4th order on non-autonomous systems.

New `jac?: (t, y) => number[][]` option on `ODEOptions`: when supplied, the stiff methods
(`Rosenbrock` and `RODAS`) use this analytic Jacobian instead of the finite-difference one (faster,
more accurate); its shape is validated (n×n) with a clear throw on mismatch. When omitted the
finite-difference path is unchanged — fully backward compatible. RK23/RK45/Rosenbrock behaviour and
the default `RK45` method are unchanged. Covered by `functions/tests/gap-stiff-rodas-oracle.test.ts`
(linear-stiff exact, Robertson vs scipy with analytic jac, step-count improvement over ode23s,
jac-vs-FD consistency, shape-mismatch throw). Follow-ups (event detection, reusing the matrix
package's LU) remain separate.

### Added — linear-algebra extension: pivoted QR, RQ/QL/LQ, condest

Five new `@danielsimonjr/mathts-matrix` `DenseMatrix` primitives in
`matrix/src/operations/`: `qrPivoted` (`qr-pivoted.ts`, column-pivoted rank-revealing QR via
Householder reflections — Businger-Golub pivoting, guarantees `|diag(R)|` non-increasing and
returns a numerical `rank`), `rq`/`ql`/`lq` (`qr-family.ts`, the three QR-family variants, each
reduced to the existing Gram-Schmidt `qr()` via the standard row/column-flip-and-transpose
identities from Golub & Van Loan §5.2 — `lq` needs no flips, `rq`/`ql` reverse rows/columns then
un-flip the factors), and `condest` (`condest.ts`, Hager/Higham 1-norm condition-number
**estimator** — power iteration over `A⁻¹`/`A⁻ᵀ` applied via the existing `lu()` triangular
solves, O(n²) per iteration, never forming `A⁻¹`).

Along the way, found and worked around a latent bug in the shared `matrix/src/operations/common.ts`
`householder()` helper: its degenerate branch (`sigma === 0 && x[0] < 0`, i.e. a column already
antiparallel to `e₁`) defaults `beta = -2`, which is **not** an orthogonal reflection for a
length-1 sub-column (`(1-beta)² ≠ 1` unless `beta ∈ {0, 2}`) — `qrPivoted` hits this on its last
pivot step and now passes `degenerateBeta = 2` explicitly (matching `schur.ts`'s existing
override) rather than patching the shared default, since `eig.ts`/`svd.ts` never exercise a
length-1 sub-column and a shared-file change wasn't re-verified against their suites in this pass;
flagged as a follow-up.

Verified in `matrix/tests/gap-linalg-extension-oracle.test.ts` (22 tests) via
implementation-independent oracles (orthogonality `QᵀQ=I`/`QQᵀ=I`, exact triangularity,
reconstruction to 1e-9, rank on a full-rank vs. rank-deficient 3×3, and `condest` bracketed
against `numpy.linalg.cond(A, 1) = 133.0`, `condest(I) ≈ 1`, and a near-singular 2×2 `> 1e6`) —
never pinned to raw Q/R/L entries or exact pivot order, since those vary by tie-breaking
convention. `docs/api/matrix.md`'s generated export index updated via `npm run docs:functions`.

### Added — geometry breadth: quaternion exp/log/pow + 3-D ray/segment intersections

Closes part of the "Geometry breadth" follow-up logged from the Phase 8 oracle-gap roadmap.
Added `quaternionLog`/`quaternionExp`/`quaternionPow` to `functions/src/geometry/geometry-extra.ts`
(scalar-first `[w,x,y,z]` convention, matching the existing `quaternionInverse`/`quaternionSlerp`):
`log(q) = (0, θ·û)` with `θ = atan2(|v|, w)`; `exp(q) = eʷ·(cos|v|, sin|v|·v̂)`; `pow(q,t) =
exp(t·log(q))`. Also added a new `functions/src/geometry/intersect3d.ts` with
`rayTriangleIntersect` (Möller–Trumbore), `rayPlaneIntersect`, and `segmentSegmentClosest`
(Ericson's `ClosestPtSegmentSegment`), all operating on plain 3-element `number[]` points/vectors
matching `../typed/geometry.ts`'s convention.

Oracle-pinned in `functions/tests/gap-geometry-breadth-oracle.test.ts` (15 tests): `quaternionPow`
verified against `scipy.spatial.transform.Rotation`'s rotvec scaling (90°-about-z quaternion
halved/doubled/held/zeroed to 45°/180°/90°/identity, tol 1e-8/1e-9); `quaternionExp`/`quaternionLog`
round-trip to 1e-10 across five sampled unit quaternions plus the identity edge case;
`rayTriangleIntersect`/`rayPlaneIntersect`/`segmentSegmentClosest` pinned against hand-derived
closed-form hit points, misses, and a parallel-plane/parallel-ray null case. Documented in
`docs/reference/functions.md` (3 new quaternion rows + a new "3-D ray/segment intersections"
section); `SphericalVoronoi`, alpha-shapes, and halfspace-intersection remain — each needs a
Delaunay-triangulation/convex-hull engine MathTS doesn't have yet, a separate follow-up.

### Added — graph breadth: coloring, maxClique, Louvain, Katz centrality, isomorphism

Five new graph functions in `functions/src/graph/community-coloring.ts`, closing the "Graph
breadth" follow-up logged from the Phase 8 oracle-gap roadmap: `graphColoring` (greedy
Welsh-Powell proper vertex coloring, deterministic degree-descending/index-ascending tie-break),
`maxClique` (exact maximum clique via Bron-Kerbosch with pivoting), `louvainCommunities`
(Louvain modularity community detection — deterministic local-moving tie-break, no RNG),
`katzCentrality(adj, alpha[, beta=1])` (solves `x=(I-alpha·Aᵀ)⁻¹(beta·1)` then L2-normalizes,
matching `networkx.katz_centrality_numpy` exactly), and `isIsomorphic` (backtracking +
degree-sequence-pruned graph isomorphism test). Also added a `normalized` option (American
spelling) to the existing `betweennessCentrality` as an alias for `normalise`. Confirmed
`adjacencyMatrix`'s `directed` option (already present, default `false`) already produces an
asymmetric matrix for directed edge lists — no code change needed there, just test coverage;
the TODO note claiming it "still symmetrizes" was stale.

**Root-cause fix surfaced while oracle-pinning:** `betweennessCentrality`'s undirected
normalization divided by `(n-1)(n-2)/2` instead of `(n-1)(n-2)`, making normalised undirected
betweenness exactly 2x too large vs `networkx.betweenness_centrality(G, normalized=True)` — the
raw Brandes accumulation already double-counts each undirected unordered pair (BFS from both
`s` and `t`), so no extra `/2` belongs in the normalized divisor (matches networkx's `_rescale`
for both directed and undirected). Fixed in `functions/src/typed/graph.ts`.

Oracle-pinned vs networkx 3.6.1 in `functions/tests/gap-graph-breadth-oracle.test.ts` (18 tests):
exact match for `katzCentrality` and the fixed `betweennessCentrality` (tol 1e-5/1e-6),
exact boolean match for `isIsomorphic` (K3≅C3, P4≇star4, relabeled-G≅G, mismatched vertex
counts), and property-based checks for the heuristic algorithms — `graphColoring` verified as a
proper coloring using ≤3 colors on the test graph and exactly 3 on K3; `maxClique` verified as an
actual clique of size 3 with a brute-force check that no size-4 clique exists; `louvainCommunities`
verified as a valid partition reaching modularity ≥0.35 on Zachary's karate club graph (networkx
Louvain reaches ~0.42; this implementation reaches ~0.445). Documented in
`docs/reference/functions.md` (5 new curated rows + prose in the Graph Theory section).

### Added — `dwt`/`wavedec` support db1-4, sym2-4, coif1-2 wavelet families

`functions/src/typed/signal.ts`'s `dwt` and `functions/src/signal/wavelets.ts`'s `idwt` previously
implemented only the Haar/db1 2-tap wavelet (hardcoded closed-form; any other name threw). Both now
route through a new general orthogonal filter bank with **periodization** boundary handling
(`functions/src/signal/wavelet-filters.ts`), supporting 9 families: `haar`, `db1`-`db4`, `sym2`-`sym4`,
`coif1`-`coif2`. Each family's decomposition low-pass filter (`dec_lo`) is pinned bit-for-bit against
PyWavelets 1.8.0; the other three orthogonal filters (`dec_hi`/`rec_lo`/`rec_hi`) are derived by the
standard QMF relations and verified against pywt to 1e-14. The periodization phase alignment was
derived empirically against `pywt.dwt(..., mode='periodization')` / `pywt.idwt(...)` and verified
bit-for-bit across multiple signal lengths and every filter. `haar`/`db1` keep their dedicated
WASM-accelerated fast path (verified to reproduce the general filter bank's result exactly, so no
behavior change for existing callers); the other 7 families run the new pure-TypeScript path.
`wavedec`/`waverec` pass the wavelet name through unchanged and now support all 9 families with
perfect reconstruction. `cwt` (ricker/morlet) is unchanged. Oracle-pinned in new
`functions/tests/gap-wavelet-families-oracle.test.ts` (55 tests): all 4 filters for all 9 families vs
pywt (1e-9), single-level `dwt` vs pywt periodization for db2/db3/db4/sym2/sym3/sym4/coif1/coif2
(1e-8), perfect reconstruction `waverec(wavedec(x, w, L), w) ≈ x` for every family at levels 1 and 2
(1e-10), vanishing-moment annihilation of sampled polynomials (dbN/symN kill degree < N, coifN kills
degree < 2N) away from the periodization wrap boundary, and a Haar/db1 regression confirming the new
code reproduces the old hardcoded closed-form results. Documented in `docs/reference/functions.md`
(curated `dwt`/`idwt`/`wavedec`/`waverec` rows + prose).

### Added — `funm` supports defective / repeated-eigenvalue matrices

`functions/src/numeric/matrix-functions.ts`'s `funm(A, f)` previously threw on defective /
non-diagonalizable matrices (repeated or numerically clustered eigenvalues that are not diagonal),
because a matrix function of such a matrix depends on `f` AND its derivatives at each repeated
eigenvalue (for a Jordan block `J = λI + N`, `f(J) = Σ_k f^(k)(λ)/k! · N^k`). It now evaluates these
via **confluent Hermite interpolation** — Newton divided differences over the confluent node list
(each distinct eigenvalue repeated to its multiplicity), where a run of equal nodes contributes the
Taylor coefficient `f^(L)(z)/L!`. This subsumes the existing distinct-spectrum Lagrange-Sylvester
path (kept bit-for-bit as a fast branch, so distinct-eigenvalue results are unchanged). Derivatives
of `f` come from a new optional third argument `fDerivs` (`fDerivs[k] = f^(k+1)`, machine precision —
additive/non-breaking) or, when omitted, from finite-difference stencils (~1e-6). `cosm`/`sinm` now
pass exact analytic derivatives (`cos^(m)(z) = cos(z + mπ/2)`, likewise `sin`), so they are
machine-precise (~1e-16) on defective matrices instead of throwing. `funm` still throws — with a
clear message — only when `f` or a derivative is genuinely singular at a repeated eigenvalue (e.g.
`sqrt`/`log` at 0) or when a needed numerical derivative order exceeds the built-in stencils
(multiplicity > 5, no analytic derivatives). Oracle-pinned in new
`functions/tests/gap-funm-defective-oracle.test.ts` vs the Jordan-block closed forms and
scipy `expm`/`sqrtm`: `funm([[2,1],[0,2]], exp) = e²·[[1,1],[0,1]]`, `…, sqrt) = √2·[[1,0.25],[0,1]]`,
the 3×3 Jordan `exp`, `cosm`/`sinm` on a defective block, and `funm(A, exp) ≈ expm(A)` for a mixed
defective matrix (analytic path 1e-10, numerical path measured ~3–5e-11 but asserted at the honest
1e-6 bound). Note: scipy's own `funm` is wrong on exact Jordan blocks and was NOT used as an oracle.
Documented in `docs/reference/functions.md` (curated `funm` row) and the module docstring.

### Added — `quantileSeq` interpolation modes (lower/higher/nearest/midpoint)

`functions/src/statistics/quantileSeq.ts` gains an optional trailing `mode` string that selects how
the quantile interpolates between adjacent order statistics, matching numpy's `method=`: `'linear'`
(the default — unchanged), `'lower'`, `'higher'`, `'nearest'` (ties round-half-to-even, matching
numpy), and `'midpoint'`. The mode threads through the scalar-probability, probability-array, and
evenly-spaced-`N` paths and works with the existing `sorted` flag. New typed signatures
(`…, string` / `…, boolean, string`) are strictly additive; every existing call behaves identically.
Oracle-pinned vs numpy on `[1..10]` at `q ∈ {0.25, 0.5, 0.75}` in new
`functions/tests/gap-quantile-modes-oracle.test.ts` (`lower→[3,5,7]`, `higher→[4,6,8]`,
`nearest→[3,5,8]`, `midpoint→[3.5,5.5,7.5]`, `linear→[3.25,5.5,7.75]`), including unsorted input, a
`q`-array with a mode, and the round-half-to-even tie behavior. An unknown mode throws. Documented in
`docs/reference/functions.md` (curated `quantileSeq` row).

### Fixed — `besselK` uniform machine precision (continued fraction)

`functions/src/typed/special.ts`'s `besselKScalar` previously split K0/K1 into an ascending series
(`x ≤ 8`) and an asymptotic expansion (`x > 8`). Both cancel/diverge near the crossover, flooring the
relative error at ~1.3e-10 in the band `x ∈ [8, 11]` (measured at `K0(8)`). K0/K1 now use the
uniformly-accurate Numerical Recipes `bessik` method specialized to integer order (fractional part
`mu = 0`): Temme's power series for `x < 2` and Steed's continued fraction CF2 for `x ≥ 2`, with K1
from the same recurrence. Relative error is now `< 8e-16` across the whole range `x ∈ [0.1, 50]` vs
mpmath (dps=30) — band worst-case `5.3e-16` (down from ~1.3e-10). The `K_{n+1} = (2n/x)K_n + K_{n-1}`
upward order recurrence for `n ≥ 2` is unchanged. New oracle test
`functions/tests/gap-besselk-precision-oracle.test.ts` pins K0/K1 to mpmath at 15 points (tight in
the `[8,11]` band) plus K2/K3 via recurrence. The retired `besselKAsym`/`besselK0Series`/
`besselK1Series` helpers are removed.

### Added — `eig` exposes complex eigenvectors via `vectorsIm`

`matrix/src/operations/eig.ts`'s JAMA-derived `orthes`/`hqr2` solver already computes complex
eigenvectors internally (EISPACK convention: real/imaginary parts share two adjacent columns of the
real transform `V`), but the assembly loop dropped them, emitting an all-zero column for every
complex-conjugate eigenvalue pair. `EigResult` gained a new additive field `vectorsIm: number[][]`
(imaginary parts, same shape as `vectors`); for a complex-conjugate pair at indices `j`/`j+1`,
`vectors[j]` holds the real part and `vectorsIm[j]`/`vectorsIm[j+1]` the `+`/`-` imaginary parts,
unit-normalized by the complex 2-norm. `vectors[j]` (real eigenvalues unaffected) now carries the
real part instead of an all-zero column for complex eigenvalues — strictly additive/more-informative,
not a behavior change for any existing real-spectrum consumer. New
`matrix/tests/eig-complex-eigenvectors-oracle.test.ts` pins the implementation-independent complex
residual `‖A v − λ v‖ ≈ 0` (not component values, since eigenvectors are only defined up to a complex
scalar) for `{i,−i}` and `{i,−i,3+i,3−i}` spectra, plus unit-norm/non-triviality and symmetric
back-compat checks. Full `matrix`/`tensor`/`autograd`/`functions` suites re-verified green (no
downstream consumer needed changes — `sqrtm`/`logm`/`matrixPower`/`jordanForm` all throw on complex
eigenvalues before touching `.vectors`). Unblocks a clean `funm`/`care` off the eigenvector basis
(not wired up in this change).

### Changed — unified duplicate `multipleComparison`/`multipleTest` implementation

`multipleComparison` (`functions/src/typed/hypothesis.ts`) and `multipleTest`
(`functions/src/stats/inference-extra.ts`) were two independent implementations of the identical
Bonferroni/Holm/Benjamini-Hochberg p-value correction. Verified no import cycle (`inference-extra.ts`'s
transitive closure — `distribution-functions.ts` → `typed/dist-objects.ts` — never reaches
`typed/hypothesis.ts`), so `multipleComparison` now delegates to `multipleTest`; both public names
and signatures are unchanged, and both always return identical results (locked by
`functions/tests/gap-multiple-testing-consolidation.test.ts`, including a pinned BH result on
`[0.01, 0.02, 0.03, 0.04, 0.05]` — all ties at 0.05). Added cross-reference docs (both directions)
noting the alias pair, and clarified `chiSquareTest`'s 2D form vs `chi2Contingency` are
complementary (goodness-of-fit + plain independence test vs the `scipy`-parity contingency test with
Yates correction/expected counts/Cramér's V), not redundant. `docs/reference/functions.md` gained a
`multipleComparison` row (previously undocumented in the curated table) and both descriptions were
updated; `npm run docs:functions` regenerated `functions.html` accordingly.

### Added — implementation-independent invariants for `csd`/`coherence`

`csd`/`coherence` (`functions/src/signal/spectral-peaks.ts`) had no hard-pinned tests. New
`functions/tests/gap-csd-coherence-oracle.test.ts` pins mathematical invariants instead of exact
numbers (a seeded numpy RNG won't reproduce JS's PRNG stream): coherence values lie in `[0, 1]`;
coherence of a noiseless scaled copy (`y = 3x`) is ~1 at the signal's frequency bins; `csd(x,x)`
matches the package's independent `welchPSD` estimator up to the well-known one-sided PSD doubling
convention (interior bins ×2, DC/Nyquist bins ×1); and `csd(x,y)`/`csd(y,x)` have equal magnitude
with `|Re(Pxy)| <= |Pxy|` verified via the polarization identity
`Re(Pxy) = (P(x+y,x+y) - Pxx - Pyy) / 2` across four independently-computed `csd` calls. All four
invariants passed on the first run — no bug found; this closes the "not hard-pinned" follow-up.

### Added — scipy-pinned oracle for `linprog`'s free-variable (lower=null) bounds path

`linprog`'s options form (`functions/src/typed/numeric.ts`) splits a variable whose bounds lower is
`null` (unbounded below) into `x = x⁺ - x⁻` in `linprogTwoPhase` — this free-variable path had no
direct test. New `functions/tests/gap-linprog-freevar-oracle.test.ts` pins it against scipy 1.17.1:
minimizing `c=[1,0]` subject to `A_ub=[[0,1]] <= [3]`, `A_eq=[[1,1]] = [1]` with `x0` free reaches
`fun=-2, x=[-2,3]` (x0 negative at the optimum — only reachable via the split path), while the same
constraints under the default `x>=0` bounds give `fun=0`. Both matched scipy on the first run — the
free-variable path was already correct; this closes the untested-gap follow-up as a regression guard.

### Removed — dead WASM `statsVariance`/`statsStd` type declarations

The `AsModule` interfaces in `functions/src/wasm/WasmLoader.ts` and `matrix/src/backends/WasmLoader.ts`
still declared `statsVariance`/`statsStd` kernel signatures whose JS call paths were retired 2026-07-15
(the corrected two-pass `variance`/`std` in core beat the WASM kernels on accuracy and were not slower,
being memory-bound). No live caller referenced them — only retirement comments in
`functions/src/statistics/{variance,std}.ts`. Removed the four dead type declarations. TS-only change:
the `.wasm` binary and its SHA-384 manifest are unaffected (the AS source never exported these names;
the general-library `array_variance`/`array_stddev` kernels are retained). Broader dead-`stats*`-decl
audit against actual binary exports remains a separate follow-up.

### Added — real univariate symbolic rational cancellation for `cancel`

`cancel(expr)` (`functions/src/typed/algebra.ts`) previously only handled numeric integer fractions
(`a/b`, compound `(a/b)/(c/d)`) plus an identical-string short-circuit, returning symbolic input
unchanged. It now performs real univariate integer-coefficient rational cancellation via polynomial
GCD, matching `sympy.cancel`: `cancel('(x^2-1)/(x-1)')` → `1*x + 1` (numerator/denominator divided by
`polynomialGCD(N, D)`); `cancel('(2*x^2-2)/(2*x-2)')` also cancels the shared numeric content down to
`1*x + 1`; `cancel('(x^3-1)/(x^2-1)')` → `(1*x^2 + 1*x + 1)/(1*x + 1)` (degree reduces but a
nontrivial denominator remains, so the result stays a fraction). Falls back unchanged to the
pre-existing numeric-only paths for multivariate expressions, non-integer coefficients, and inputs
whose numerator/denominator share no non-trivial polynomial factor — the existing numeric fraction
and identical-string tests are unaffected. New test:
`functions/tests/gap-cancel-symbolic-oracle.test.ts` (implementation-independent value-preservation
oracle, sampled away from poles, plus the numeric regression cases).

### Fixed — real `expand`/`factor`/`together`/`apart` for univariate polynomials/rationals (Phase 8 Task 6, final task)

`expand`/`factor`/`apart`/`together` (`functions/src/typed/algebra.ts`) were documented no-ops
(Phase 0's `docs/reference/functions.md` ⚠️ pass-through annotations + the
`cas-passthrough-documented.test.ts` characterization test) for the exact inputs these tests
exercise. All four now perform real transforms for the **univariate** case, verified against
sympy 1.14.0: `expand('(x+1)^3')` → `1*x^3 + 3*x^2 + 3*x + 1` (sympy: `x**3 + 3*x**2 + 3*x + 1`);
`factor('x^2-1')` → `(x - 1)*(x + 1)` (sympy: `(x-1)*(x+1)`); `together('1/x+1/(x+1)')` →
`(1 + 2*x)/((x)*((x+1)))` (sympy: `(2*x+1)/(x*(x+1))`); `apart('1/(x^2-1)')` →
`1/(2*(x - 1)) - 1/(2*(x + 1))` (sympy: `-1/(2*(x+1)) + 1/(2*(x-1))`) — same value, term order
differs. `expand`/`factor` route through the existing exact-polynomial parser
(`polyFromExpression`/`polyToString` in `functions/src/typed/polynomial-ideal.ts`); `factor` adds a
rational-root-theorem search (candidates ±divisors(constant)/divisors(leading), each confirmed root
divided out exactly via `polynomialQuotient`/`polynomialRemainder`); `together` combines a sum of
rational terms over the product of their denominators; `apart` decomposes a proper rational function
whose denominator factors into **distinct** rational linear factors via the cover-up/residue method
(`Aᵢ = N(rᵢ)/D'(rᵢ)`, computed in exact rational arithmetic). Inputs outside this scope (multiple
variables, non-integer coefficients, function calls, a denominator with a repeated or irreducible
higher-degree factor) fall back unchanged to each function's original implementation (`factor`'s
integer-GCD extraction, `together`/`apart`'s numeric-only fraction arithmetic), so none of the
pre-existing multivariate/numeric pinned tests changed. Flipped the Phase-0 pass-through
characterization test (`functions/tests/cas-passthrough-documented.test.ts`) to assert the new
numeric behavior for these four (implementation-independent — evaluated at sample points, not pinned
to a specific string form) and removed their stale ⚠️ doc annotations; `casExpand`/`casFactor`
(the separate worker-batchable kernels in `functions/src/typed/cas.ts`) are unchanged and remain
documented pass-throughs (out of this task's scope). New test: `functions/tests/cas-engine.test.ts`.
Multivariate symbolic expansion/factorization and symbolic integration remain future work. This
closes out Phase 8.

### Added — Interval arithmetic (Phase 8 Task 5)

Added `functions/src/numeric/interval.ts`, exported from `@danielsimonjr/mathts-functions`:
`interval(lo, hi)` / the `Interval` class — rigorous interval arithmetic with outward-rounded
`add`/`sub`/`mul`/`div`/`neg`, `width`/`mid`/`contains`, and monotonic-aware `sqrt`/`exp`/`log`/`pow`.
Since JavaScript has no directed-rounding-mode control, every result's `lo` is nudged down and `hi`
nudged up by a relative epsilon (`Number.EPSILON`) plus one ULP (`Number.MIN_VALUE`) so the true
real-valued result is always contained — the first verified-bounds numeric type in the library (the
`mpmath.iv` / INTLAB analogue). Pinned: `interval(1,2).add(interval(3,4))` = `[4,6]`,
`interval(-1,2).mul(interval(2,3))` = `[-3,6]`, `interval(1,4).sqrt()` = `[1,2]`; `div` throws when
the divisor interval contains zero.

### Added — N-D regular-grid interpolation `interpn` (Phase 8 Task 4)

Added `functions/src/numeric/interpn.ts`, exported from `@danielsimonjr/mathts-functions`:
`interpn(grids, values, query)` — regular-grid multilinear interpolation matching
`scipy.interpolate.interpn` (default `method='linear'`, `bounds_error=True`). Generalizes past the
1-D/2-D spec to arbitrary dimension `n`: locates the bracketing cell per axis via binary search and
takes the weighted average of the `2^n` corner values. Exact on any function affine in each
coordinate; throws on a non-increasing grid axis, a `values` shape mismatch, or an out-of-bounds
query (no extrapolation). Pinned against `scipy.interpolate.interpn` for 1-D/2-D/3-D cases and
out-of-bounds behavior (exact match).

### Fixed — `solveBVP` generalized beyond the hardcoded 2-state case (Phase 8 Task 4)

`solveBVP(f, bc, mesh)` (`functions/src/typed/numeric.ts`) hardcoded its shooting-method unknowns to
a 2-element state vector (`const n = 2`), so it could only solve BVPs cast as the 2-state
`[y, y']` system (the common single-2nd-order-ODE shape) — a coupled 3+-state first-order system
threw or silently produced garbage. Added an optional 4th parameter, `y0Guess: number[] = [0, 0]`,
whose length now sets the state dimension `n`; the core shooting/Newton loop was already
dimension-agnostic, so this is a pure additive fix with no behavior change for existing 3-argument
call sites (identical default `[0, 0]`). Verified with a new pinned 3-state decoupled-system test
(`y_i' = -i·y_i`, exact solution `y_i(t) = exp(-i·t)`) alongside the required `y'' = -y` (→ `sin`)
regression test; all pre-existing `solveBVP` tests remain green unchanged.

### Added — Geometry & sets: quaternion slerp/inverse/Euler, boundingBox, procrustes, kdTree kNN/radius, multiset ops (Phase 8 Task 3)

Added `functions/src/geometry/geometry-extra.ts`, exported from `@danielsimonjr/mathts-functions`:
quaternion `slerp`/inverse/Euler conversion, an axis-aligned `boundingBox`, orthogonal `procrustes`
alignment (via `@danielsimonjr/mathts-matrix`'s `svd`), brute-force kd-tree `kNN`/radius queries, and
multiset `setIsSuperset`/`setEqual`/`setDisjoint` (complementing the existing `setIsSubset`).

- `quaternionInverse(q)` — multiplicative inverse `conj(q) / |q|²` (order `[w,x,y,z]`, matching the
  repo-wide convention in the existing `geometry-extra.ts`).
- `quaternionSlerp(q1, q2, t)` — spherical linear interpolation between unit quaternions; takes the
  shortest arc (negates `q2` when the dot product is negative) and falls back to normalized lerp
  when the inputs are nearly parallel.
- `quaternionToEuler(q)` — ZYX intrinsic Euler angles `[roll, pitch, yaw]`; pinned against
  `scipy.spatial.transform.Rotation.as_euler('xyz')` across 5 random rotations (exact match to
  1e-8).
- `boundingBox(points)` — per-dimension axis-aligned `{ min, max }`.
- `procrustes(A, B)` — orthogonal Procrustes alignment mapping `B` onto `A`: center + unit-normalize
  both, `M = A0ᵀB0 = UΣVᵀ`, `R = VUᵀ`, `scale = ΣΣᵢ`, `disparity = ‖A0 − scale·B0·R‖²`. Pinned
  against `scipy.spatial.procrustes` disparity (exact-rotation and unrelated-point-set cases both
  match to float precision).
- `kdTreeKNN(points, query, k)` / `kdTreeRadius(points, query, r)` — brute-force Euclidean k-nearest
  and radius queries (the existing `kdTree`/`kdTreeNearest` in `typed/geometry.ts` has no radius
  method).
- `setIsSuperset(a, b)` / `setEqual(a, b)` / `setDisjoint(a, b)` — multiset comparisons built on the
  existing `setIsSubset`/`setMultiplicity`.

### Added — Graph optimization: maxFlow/minCut, astar, hungarian (Phase 8 Task 2)

Added `functions/src/graph/optimization.ts`, exported from `@danielsimonjr/mathts-functions`:
`maxFlow`/`minCut` (Edmonds-Karp), `astar` (heuristic pathfinding), and `hungarian` (Kuhn-Munkres
optimal assignment) — combinatorial-optimization algorithms complementing the existing graph
traversal/shortest-path/centrality functions.

- `maxFlow(capacity, source, sink)` — Edmonds-Karp max-flow (Ford-Fulkerson with BFS
  shortest-augmenting-path selection on the residual graph); returns `{ maxFlow, flow }`. Pinned
  against `networkx.maximum_flow_value` — the initially-drafted oracle value of 4 for the sample
  4-node network was wrong; the verified value is 5.
- `minCut(capacity, source, sink)` — the induced minimum s-t cut via the max-flow-min-cut theorem:
  reuses `maxFlow`'s residual graph, BFS from `source` gives the `S`/`T` partition, and `value`
  equals the max-flow value.
- `astar(adj, start, goal, heuristic)` — heuristic-guided shortest path on a weighted adjacency
  matrix; reduces to Dijkstra with `heuristic = () => 0`. Returns `{ path: [], cost: Infinity }`
  when unreachable.
- `hungarian(cost)` — Kuhn-Munkres optimal assignment minimizing total cost on a square cost
  matrix via the classical O(n³) potential/shortest-augmenting-path formulation; returns
  `{ assignment, cost }`. Pinned against `scipy.optimize.linear_sum_assignment` (3x3 and 4x4).

### Added — Graph traversal, all-pairs shortest paths, and distance centrality (Phase 8 Task 1)

Added `functions/src/graph/traversal-centrality.ts`, exported from `@danielsimonjr/mathts-functions`:
`bfs`/`dfs` (visitation-order traversal), all-pairs `floydWarshall`, single-source `bellmanFord`
(negative-weight/cycle-aware), and `closenessCentrality`/`harmonicCentrality` — complementing the
existing Dijkstra `shortestPath`/`graphDistance` in `typed/graph.ts`.

- `bfs(adj, start)` / `dfs(adj, start)` — visitation order over a directed adjacency-matrix reading
  (any finite, nonzero off-diagonal `adj[i][j]` is an edge i → j; neighbors visited in ascending
  index order; the matrix is never symmetrized).
- `floydWarshall(adj)` — all-pairs shortest-path distances via the standard O(V³) triple loop;
  tolerates negative edge weights (both `Infinity` and `0` off-diagonal mean "no edge").
- `bellmanFord(adj, source)` — single-source shortest paths, negative-weight-aware: relaxes all
  edges `|V|-1` times then one more pass to detect a negative-weight cycle reachable from the
  source, returning `{ dist, hasNegativeCycle }`.
- `closenessCentrality(adj)` / `harmonicCentrality(adj)` — distance-based centrality built on
  `floydWarshall`, pinned against `networkx.closeness_centrality`/`harmonic_centrality`. Matches
  networkx's directed-graph default of summing *incoming* distances to a node; `closenessCentrality`
  applies the Wasserman–Faust disconnected-graph scaling `(r-1)/(n-1) · (r-1)/Σd`.

### Added — Control-theory matrix equations: dlyap/care/dare (Phase 7 Task 5)

Added `functions/src/numeric/control-equations.ts`, exported from `@danielsimonjr/mathts-functions`:
`dlyap` (discrete Lyapunov), `care`/`dare` (continuous/discrete algebraic Riccati) — the matrix
equations underlying LQR (linear-quadratic regulator) and Kalman-filter design, complementing the
existing continuous `sylvester`/`lyap`.

- `dlyap(A, Q)` — solves `A X Aᵀ − X + Q = 0` by building the Kronecker-product linear system
  `(I − A⊗A) vec(X) = vec(Q)` explicitly (practical for the `n ≲ 20` this targets) and solving it
  with the existing `linsolve`.
- `care(A, B, Q, R)` — solves the continuous Riccati equation `AᵀX + XA − X B R⁻¹ Bᵀ X + Q = 0` via
  Newton iteration for the matrix sign function of the Hamiltonian `H = [[A, −BR⁻¹Bᵀ], [−Q, −Aᵀ]]`,
  then extracts `X = U₂U₁⁻¹` from the stable-eigenspace projector `½(I − sign(H))`. Chosen over a
  Kleinman/Newton iteration (which needs a stabilizing initial gain — `X₀ = 0` isn't stabilizing
  for e.g. the classic double-integrator `A = [[0,1],[0,0]]`) and over a Hamiltonian-eigenvector
  construction (this codebase's `eig` only returns real eigenvector columns for complex
  eigenvalues, per `matrix-functions.ts`).
- `dare(A, B, Q, R)` — solves the discrete Riccati equation
  `AᵀXA − X − AᵀXB(R + BᵀXB)⁻¹BᵀXA + Q = 0` via the structure-preserving doubling algorithm (SDA),
  the discrete-time analogue of `care`'s sign-function method — likewise needs no stabilizing
  initial gain.

Pinned vs scipy: `care([[0,1],[0,0]], [[0],[1]], [[1,0],[0,1]], [[1]])` → `[[√3, 1], [1, √3]]`
(matches `scipy.linalg.solve_continuous_are`); `dare([[1,1],[0,1]], [[0],[1]], [[1,0],[0,1]], [[1]])`
→ `[[2.94712297, 2.36920541], [2.36920541, 4.61313426]]` (matches `scipy.linalg.solve_discrete_are`,
independently residual-checked in-test to <1e-6); `dlyap([[0.5,0],[0,0.5]], [[1,0],[0,1]])` →
`(4/3)·I`.

Documented in `docs/reference/functions.md` under Linear Algebra (main table + new "Control-Theory
Matrix Equations" section). `npm run docs:functions` / `npm run docs:deps` regenerated;
docs-completeness gate green. `functions/tests/control-equations.test.ts` (3 tests). Full
`functions` regression: 3694 passed, 94 skipped, 0 failed. `tsc --noEmit` and targeted `eslint`
both 0 problems.

### Added — Complex matrix functions: funm/cosm/sinm (Phase 7 Task 4)

Added `functions/src/numeric/matrix-functions.ts`, exported from `@danielsimonjr/mathts-functions`:
`funm(A, f)` — a general matrix function returning a complex-valued matrix `{ re, im }` — plus
`cosm`/`sinm` built on it, so indefinite and complex-spectrum inputs work where the existing
`sqrtm`/`matrixLogm` only handle real positive spectra.

- `funm(A, f)` — diagonal matrices are handled exactly (elementwise, any multiplicity);
  otherwise the eigenvalues are computed via `@danielsimonjr/mathts-matrix`'s `eig` and, when
  pairwise distinct, the Lagrange–Sylvester interpolation formula for a diagonalizable matrix
  with simple spectrum is applied in complex arithmetic:
  `f(A) = Σ_i f(λ_i) · Π_{j≠i} (A − λ_j I) / (λ_i − λ_j)` — needing only eigenvalues, not
  eigenvectors. Throws for non-diagonal matrices with repeated/numerically-indistinguishable
  eigenvalues (defective/non-diagonalizable case) — a documented limitation; a full
  Schur–Parlett block recurrence would lift it but isn't required by current call sites.
- `cosm(A)` / `sinm(A)` — `funm(A, complexCos)` / `funm(A, complexSin)`, with
  `cos(z) = cos(re)cosh(im) − i·sin(re)sinh(im)` and `sin(z) = sin(re)cosh(im) + i·cos(re)sinh(im)`.

Pinned vs scipy: `cosm([[0,1],[-1,0]])` = `diag(cosh 1)` = `diag(1.5430806348)` (eigenvalues
±i); `funm(diag(-4,-9), sqrt)` = `diag(2i, 3i)`.

Documented in `docs/reference/functions.md` under Linear Algebra → "Decompositions & matrix
functions". `npm run docs:functions` / `npm run docs:deps` regenerated; docs-completeness gate
green. `functions/tests/matrix-functions.test.ts` (4 tests: rotation-matrix cosm vs `cosh(1)`,
`funm` sqrt of a negative diagonal, diagonal cosm, zero-matrix sinm). Full `functions`
regression: 3691 passed, 94 skipped, 0 failed. `tsc --noEmit` and targeted `eslint` both 0
problems.

### Added — Structured & indefinite solvers: thomasSolve/solveBanded/toeplitzSolve/ldl (Phase 7 Task 3)

Added `functions/src/numeric/structured-solvers.ts`, exported from `@danielsimonjr/mathts-functions`:
four direct solvers that exploit matrix structure to beat a general dense factorization
(`lusolve`), or — for `ldl` — to factor matrices `cholesky` can't (symmetric but not
positive-definite, e.g. KKT / saddle-point systems).

- `thomasSolve(sub, diag, sup, d)` — the Thomas algorithm, O(n) tridiagonal solve.
- `solveBanded(l, u, A, b)` — banded-aware Gaussian elimination touching only the O(n(l+u))
  entries inside the band (`A` passed as a full dense matrix with `l` lower / `u` upper nonzero
  diagonals). Like `thomasSolve`, no pivoting is performed.
- `toeplitzSolve(c, r, b)` — O(n²) solve of a Toeplitz system via Levinson–Durbin, given only
  the first column `c` and first row `r` (`c[0] === r[0]`). Order-recursively tracks the
  solution together with two mutually-coupled predictor vectors (one for `T`, one for `Tᵀ`,
  related via the persymmetry `J T J = Tᵀ` every Toeplitz matrix has) — the trick that makes a
  general (non-symmetric) Toeplitz system solvable in O(n²) rather than O(n³).
- `ldl(A)` — Bunch–Kaufman-pivoted `LDLᵀ` factorization of a symmetric (possibly indefinite)
  matrix, with 1x1/2x2 diagonal blocks. Returns `{ L, D, perm }`; reconstruction identity
  `L·D·Lᵀ = P·A·Pᵀ` where `(P·A·Pᵀ)[i][j] = A[perm[i]][perm[j]]`.

Pinned vs scipy: `thomasSolve([-1,-1],[2,2,2],[-1,-1],[1,0,1])` → `[1,1,1]`;
`toeplitzSolve([2,1],[2,1],[1,2])` → `[0,1]` (matches `scipy.linalg.solve_toeplitz`);
`ldl([[1,2,3],[2,1,4],[3,4,1]])` reconstructs `A` per the identity above (matches
`scipy.linalg.ldl`, including its exact pivot sequence for this matrix — verified by symbolic
derivation and numeric cross-check against scipy/numpy).

Documented in `docs/reference/functions.md` under Linear Algebra, new "Structured & Indefinite
Solvers" subsection. `npm run docs:functions` / `npm run docs:deps` regenerated; docs-completeness
gate green. `functions/tests/structured-solvers.test.ts` (4 tests: thomasSolve tridiagonal,
toeplitzSolve vs scipy, solveBanded vs dense solve, ldl reconstruction identity). Full `functions`
regression: 3687 passed, 94 skipped, 0 failed. `tsc --noEmit` and `eslint .` both 0 problems.

### Added — Iterative symmetric eigensolver: eigsh (Phase 7 Task 2)

Added `functions/src/numeric/eigsh.ts`, exported from `@danielsimonjr/mathts-functions`:
`eigsh(A, k = 1, opts?)` — a Lanczos iteration returning the `k` largest (`which: 'LM'`, default)
or smallest (`which: 'SM'`) eigenpairs of a **symmetric** matrix, for large problems the dense
`eigs` (full eigendecomposition) can't handle. Accepts `A` as a dense matrix or a matvec callback
(`(x: number[]) => number[]`, matching `krylov.ts`'s LinearOperator convention; `opts.n` is
required for the matvec form). Builds the orthonormal Krylov basis with full reorthogonalization
against every prior Lanczos vector (numerical stability at small/medium sizes), forms the small
tridiagonal projection `T`, solves `T`'s eigenproblem via cyclic Jacobi rotations, and lifts the
result back through the basis (Rayleigh-Ritz). Eigenvectors are returned as columns of an
`n x k` matrix. Pinned: for tridiag `[[2,1,0],[1,2,1],[0,1,2]]`, largest = `2 + √2 ≈ 3.41421356`,
smallest = `2 − √2 ≈ 0.58578644`.

Documented in `docs/reference/functions.md` under Linear Algebra, new "Iterative Eigensolver"
subsection. `npm run docs:functions` / `npm run docs:deps` regenerated; docs-completeness gate
green. `functions/tests/eigsh.test.ts` (5 tests: pinned largest/smallest eigenvalues, k=2 largest,
`Av = λv` residual check, matvec-operator input with explicit `n`). Full `functions` regression:
3682 passed, 94 skipped, 0 failed.

### Added — Iterative Krylov solvers: cg/gmres/bicgstab/minres (Phase 7 Task 1)

Added `functions/src/numeric/krylov.ts`, exported from `@danielsimonjr/mathts-functions`:
iterative Krylov solvers `cg` (SPD), `minres` (symmetric indefinite), `gmres` (restarted),
`bicgstab` (nonsymmetric) — each accepting a dense matrix OR a matvec callback
(`(x: number[]) => number[]`, LinearOperator style) plus an optional Jacobi preconditioner
(`M⁻¹ = diag(1/A_ii)`, dense-matrix only, or a custom `(r) => M⁻¹r` function), for the large
sparse systems dense factorization (`lusolve`/`qr`/…) can't handle. Convergence is measured on
the relative residual `‖b − A x‖₂ / ‖b‖₂ < tol` (default `tol=1e-10`,
`maxIter=min(10n, 1000)`). Pinned: `cg([[4,1],[1,3]],[1,2])` = `[1/11, 7/11]`.

Documented in `docs/reference/functions.md` under Linear Algebra, new "Iterative Solvers"
subsection. `npm run docs:functions` / `npm run docs:deps` regenerated; docs-completeness gate
green. `functions/tests/krylov.test.ts` (10 tests: the pinned SPD oracle, larger SPD/nonsymmetric/
indefinite systems verified by direct residual, matvec-operator input, Jacobi + custom
preconditioners, and the matvec-only-Jacobi error path). Full `functions` regression: 3678
passed, 94 skipped, 0 failed.

### Added — Spectral estimation + peak analysis: csd/coherence/findPeaks/peakWidths/stft/istft/decimate (Phase 6 Task 5)

Added `functions/src/signal/spectral-peaks.ts`, exported from `@danielsimonjr/mathts-functions`
(the fifth and final Phase 6 signal-processing task):

- `findPeaks(x[, opts])` — strict local-maxima peak indices (`x[i-1] < x[i] > x[i+1]`), optionally
  filtered by `opts.height` (min value), `opts.distance` (min index separation, greedily keeping
  the taller of any too-close pair — `scipy`'s tallest-first sweep), and/or `opts.prominence`
  (min topographic prominence, walking outward from each peak to the nearest taller sample or
  boundary in each direction). Pinned to `scipy.signal.find_peaks([0,2,0,3,0,1,0])` = `[1,3,5]`.
- `peakWidths(x, peaks[, relHeight=0.5])` — width (in samples) of each peak at `relHeight` down
  from the peak toward its topographic base, with linearly-interpolated crossing points. Pinned
  bit-for-bit against `scipy.signal.peak_widths` (`peakWidths([0,1,3,1,0], [2])` = `[1.5]`).
- `csd(x, y[, opts])` / `coherence(x, y[, opts])` — cross-spectral density / magnitude-squared
  coherence via Welch's overlapped-segment-averaging method (segment, window, FFT, average
  `X·conj(Y)`), reusing the package's own object-array `fft` (`signal/fft.ts`, the same internal
  FFT `signal/conv.ts` already builds on) and `windowFunction`. `opts = { nperseg, noverlap,
  window, fs }`.
- `stft(x[, opts])` / `istft(S[, opts])` — short-time Fourier transform (windowed overlapping
  frames, each independently FFT'd) and its inverse via overlap-add, normalized by the running sum
  of squared window values (constant-overlap-add). This normalization makes reconstruction exact
  in the interior for *any* window (not just COLA-satisfying ones) wherever the overlap-sum is
  nonzero — verified via `istft(stft(x))` on a 64-sample signal (Hann window, 16/8 frame/overlap),
  matching to 3 decimal places over the fully-overlapped interior region.
- `decimate(x, q)` — anti-aliased downsampling by integer factor `q`: a Butterworth lowpass
  (order 4, cutoff `min(0.8/q, 0.99)` of Nyquist) applied zero-phase via the existing
  `butter`/`filtfilt`, then every `q`-th sample kept.

Documented in `docs/reference/functions.md` under Signal Processing (new "Peak detection"
subsection + additions to "Spectral estimation" and the main table). `npm run docs:functions` /
`npm run docs:deps` regenerated; docs-completeness gate green. This completes the Phase 6
signal-processing breadth plan (`docs/superpowers/plans/2026-07-16-phase6-signal-breadth.md`).

### Added — Wavelet transforms: idwt/wavedec/waverec + cwt (Phase 6 Task 4)

Added `functions/src/signal/wavelets.ts`, exported from `@danielsimonjr/mathts-functions`. The
existing `dwt` (`typed/signal.ts`) was forward, single-level only — this closes the loop with an
inverse, multilevel decomposition/reconstruction, and a continuous transform:

- `idwt(approx, detail[, wavelet])` — inverse single-level DWT. Matches `dwt`'s Haar convention
  exactly (`s = 1/sqrt(2)`, `approx[i] = s*(x[2i]+x[2i+1])`, `detail[i] = s*(x[2i]-x[2i+1])`);
  Haar's synthesis filters are the time-reverse of its analysis filters, a no-op for a symmetric
  2-tap filter, giving the closed-form inverse `x[2i] = s*(approx[i]+detail[i])`,
  `x[2i+1] = s*(approx[i]-detail[i])`. Pinned by `idwt(dwt(x).approx, dwt(x).detail) === x`.
- `wavedec(x[, wavelet, level])` — multilevel decomposition: repeatedly `dwt`s the approximation
  coefficients, returning `[cA_level, cD_level, cD_{level-1}, …, cD_1]` (pywt order).
- `waverec(coeffs[, wavelet])` — inverse of `wavedec`: repeatedly `idwt`s from the coarsest level
  up. Pinned by `waverec(wavedec(x, w, L), w) === x` (perfect reconstruction).
- `cwt(x, scales[, wavelet])` — continuous wavelet transform: convolves `x` (via `convDirect`'s
  `'same'` mode) with a discretized, normalized Ricker (Mexican-hat, `(1-t²)e^(-t²/2)`, default) or
  Morlet (`cos(5t)e^(-t²/2)`) wavelet at each scale → `scales.length x x.length` matrix.

Only `'haar'`/`'db1'` are supported (matching `dwt`, which throws for any other wavelet name).

Documented in `docs/reference/functions.md` under Signal Processing. `npm run docs:functions` /
`npm run docs:deps` regenerated; docs-completeness gate green.

### Added — FIR bandpass + LS/equiripple design + smoothing/deconvolution (Phase 6 Task 3)

Added `functions/src/signal/fir-smoothing.ts`, exported from `@danielsimonjr/mathts-functions`:

- `firwinBandpass(numtaps, [f1, f2])` — FIR bandpass tap design by the windowed-sinc method
  (Hamming window): `h[n] = (f2·sinc(f2·(n−M/2)) − f1·sinc(f1·(n−M/2)))·hamming[n]`. This is the
  array-cutoff case the scalar-only `firwin` (`signal-filter-extra.ts`) didn't support — resolves
  the Phase-0 note. `sinc` is now exported from `signal-filter-extra.ts` for reuse.
- `firls(numtaps, bands, desired)` — least-squares linear-phase FIR design: a genuine
  (non-approximate) LS fit via dense trapezoid-quadrature sampling of the specified bands plus a
  cosine-basis normal-equations solve (Type I/II symmetric filter representation).
- `remez(numtaps, bands, desired)` — Parks-McClellan-style equiripple FIR design. **Documented as
  approximate**: implements Lawson's algorithm (iteratively reweighted least squares over the
  `firls` normal equations), not the exact Remez-exchange algorithm — converges toward but does not
  guarantee a true minimax/equiripple solution.
- `savgol(x, windowLength, polyorder)` — Savitzky-Golay smoothing: per-window degree-`polyorder`
  polynomial fit via the normal equations over a Vandermonde of window offsets; edges reuse the
  nearest boundary window's fit evaluated at the edge point's offset (scipy's `mode='interp'`).
  Exact on polynomials of degree <= `polyorder`; pinned bit-for-bit against
  `scipy.signal.savgol_filter` (interior and both boundary regions, multiple window/order pairs).
- `wiener(x[, mysize])` — Wiener adaptive filter: local mean/variance over a sliding window
  (`convDirect`'s zero-padded `'same'` convention), output
  `m + max(0, v−noise)/max(v, noise)·(x−m)`.
- `deconvolve(signal, divisor)` — FIR/polynomial deconvolution via synthetic long division
  (`signal = conv(divisor, quotient) + remainder`); pinned bit-for-bit against
  `scipy.signal.deconvolve`, including the non-exact-division remainder case.

Documented in `docs/reference/functions.md` under Signal Processing → "Digital filter design &
application". `npm run docs:functions` / `npm run docs:deps` regenerated; docs-completeness gate
green.

### Added — Chebyshev/elliptic IIR design (Phase 6 Task 2)

Added `functions/src/signal/iir-design.ts`, exported from `@danielsimonjr/mathts-functions`:

- `cheby1(N, rp, Wn, btype?)` / `cheby2(N, rs, Wn, btype?)` — Chebyshev Type I (equiripple
  passband) / Type II (equiripple stopband, monotone passband) IIR design, built on the
  existing `butter` analog-prototype → frequency-transform → bilinear pipeline (now shared via
  `signal-filter-extra.ts`'s `analogToDigital`).
- `ellip(N, rp, rs, Wn, btype?)` — elliptic (Cauer) IIR design: a full port of scipy's
  closed-form nome-based algorithm (Orfanidis, "Lecture Notes on Elliptic Filter Design") —
  the degree equation and the elliptic root-finding are both solved analytically (theta-function
  series / descending Landen transformation), no numerical optimizer — reusing the repo's
  existing AGM-based `ellipticKScalar` and `jacobiSN`/`jacobiCN`/`jacobiDN` (Phase 5). This is
  the exact algorithm, not an approximation.
- `bilinear(b, a, fs)` — analog → digital bilinear (Tustin) transform of a transfer function.
- `buttord(wp, ws, gpass, gstop)` — minimum Butterworth order + natural frequency (scalar
  lowpass/highpass case) → `{ N, Wn }`.
- `zpk2sos(z, p, k)` / `sosfilt(sos, x)` — group zeros/poles/gain into cascaded second-order
  sections and apply them (direct-form-II transposed per biquad).

### Changed — `butter` now honors `btype`

`butter(N, Wn, btype?)` now accepts `'low' | 'high' | 'bandpass' | 'bandstop'` (`Wn` becomes
`[low, high]` for the last two); the original 2-arg lowpass call is unchanged (`btype` defaults
to `'low'`). Resolves the Phase-0 note that `butter` was lowpass-only. The zpk-domain
lp2lp/lp2hp/lp2bp/lp2bs + bilinear + zpk2tf pipeline is now shared (`analogToDigital` in
`signal-filter-extra.ts`) across `butter`/`cheby1`/`cheby2`/`ellip`.

Every coefficient set (cheby1, cheby2, butter high/bandpass/bandstop, ellip, bilinear, buttord)
verified against `scipy.signal` 1.17.1. Documented in `docs/reference/functions.md` under
Signal Processing → "Digital filter design & application".

### Added — FFT helpers (Phase 6 Task 1)

Added `functions/src/signal/fft-helpers.ts`, exported from `@danielsimonjr/mathts-functions`:

- `rfft(x)` / `irfft(spec, n)` — real FFT built on the package's own exported `fft`/`ifft`:
  `rfft` keeps the non-redundant first `floor(n/2)+1` bins of the full transform; `irfft`
  rebuilds the conjugate-symmetric length-`n` spectrum and inverse-FFTs it.
- `fftshift(x)` / `ifftshift(x)` — roll the zero-frequency component to center / undo it.
- `fftfreq(n[, d])` / `rfftfreq(n[, d])` — DFT sample frequencies for `fft`/`rfft` output.
- `fftn(x)` — 2-D FFT (FFT each row, then each column), delegating to the existing
  N-dimensional `fft`.

Pinned vs numpy (`numpy.fft.rfft([1,2,3,4])` → `re=[10,-2,-2]`, `im=[0,2,0]`;
`numpy.fft.fftfreq(4)` = `[0,0.25,-0.5,-0.25]`; `numpy.fft.rfftfreq(4)` = `[0,0.25,0.5]`;
`numpy.fft.fftshift([0,1,2,3])` = `[2,3,0,1]`). Documented in `docs/reference/functions.md`
under Signal Processing.

### Added — number-theory fills (Phase 5 Task 4)

Added `functions/src/numbertheory/extra.ts`, exported from `@danielsimonjr/mathts-functions`:

- `continuedFraction(x, maxTerms?)` — simple continued fraction expansion `[a0, a1, ...]`.
- `eulerNumbers(n)` — Euler numbers `E_0..E_n` via the standard secant-number recurrence.
- `stirlingS1(n, k)` — signed Stirling number of the first kind (DP recurrence), complementing
  the existing unsigned `stirlingS2`.
- `discreteLog(g, h, p)` — discrete logarithm via baby-step giant-step (`BigInt` modular
  exponentiation/inversion to avoid overflow).
- `primitiveRoot(p)` — smallest primitive root modulo a prime, via prime-factorization of `p-1`.
- `multiplicativeOrder(a, n)` — multiplicative order of `a` mod `n` (`-1` if `gcd(a,n) !== 1`).
- `kroneckerSymbol(a, n)` — Kronecker symbol, generalizing the existing `jacobiSymbol` to all
  integer `n` (even, negative, zero).
- `permutationsGen(arr, k?)` / `combinationsGen(arr, k)` — lexicographic tuple *enumerators*
  complementing the existing `permutations`/`combinations`, which only return counts.

Pinned vs sympy (`stirling(5,2,kind=1,signed=True)=-50`; `euler(6)=-61`;
`discrete_log(5,3,2)=3` i.e. `2^3≡3 mod 5`; `primitive_root(7)=3`; `n_order(2,7)=3`;
`jacobi_symbol(2,3)=-1`). Documented in `docs/reference/functions.md` under
Combinatorics & Number Theory.

### Added — Jacobi elliptic sn/cn/dn + Gauss–Legendre nodes/weights (Phase 5 Task 3)

Added `functions/src/special/jacobi-elliptic.ts` and `functions/src/numeric/gauss-nodes.ts`,
exported from `@danielsimonjr/mathts-functions`:

- `jacobiSN(u, m)` / `jacobiCN(u, m)` / `jacobiDN(u, m)` — the Jacobi elliptic functions
  (parameter convention `m = k²`, matching scipy/mpmath), the elliptic *functions* complementing
  the existing elliptic *integrals* (`ellipticK`/`ellipticF`/etc.). Computed via the descending
  Landen transformation / arithmetic-geometric mean (AGM) method (Abramowitz & Stegun 16.4), with
  closed-form fast paths at `m = 0` (circular functions) and `m = 1` (hyperbolic functions).
- `rootsLegendre(n)` — `n`-point Gauss–Legendre quadrature nodes and weights on `[-1, 1]`, found
  by Newton's method on the Legendre three-term recurrence from the standard asymptotic initial
  guess, for custom quadrature (complements the existing fixed-order `gaussQuad`).

Pinned vs mpmath/scipy (`jacobiSN/CN/DN(0.5, 0.3) = 0.4742156227 / 0.8804087364 / 0.9656789647`;
`rootsLegendre(3)` nodes `[-0.7745966692, 0, 0.7745966692]`, weights `[0.5555555556, 0.8888888889,
0.5555555556]`). Documented in `docs/reference/functions.md` under Special Functions
(`jacobiSN`/`CN`/`DN`) and Numerical Integration (`rootsLegendre`).

### Added — polygamma/trigamma + Jacobi/Gegenbauer orthogonal polynomials (Phase 5 Task 2)

Added `functions/src/special/polygamma-orthopoly.ts`, exported from `@danielsimonjr/mathts-functions`:

- `polygamma(n, x)` — the polygamma function `ψ^(n)(x)` (n-th derivative of digamma). `n === 0`
  delegates to the existing `digamma`; `n >= 1` shifts `x` upward via the standard digamma
  recurrence until it is large enough for the Bernoulli asymptotic expansion (DLMF 5.15.8, four
  terms) to converge to machine precision.
- `trigamma(x)` — the trigamma function `ψ'(x)`, equivalent to `polygamma(1, x)`.
- `jacobiP(n, alpha, beta, x)` — the Jacobi polynomial `P_n^(alpha,beta)(x)` via the standard
  stable three-term recurrence (DLMF 18.9.2).
- `gegenbauerC(n, alpha, x)` — the Gegenbauer (ultraspherical) polynomial `C_n^(alpha)(x)` via the
  standard stable three-term recurrence (DLMF 18.9.1), generalizing the existing
  `chebyshevT`/`hermiteH`/`laguerreL`/`legendreP` family.

Pinned vs mpmath/scipy (`polygamma(1,2) = trigamma(2) = 0.6449340668`, `polygamma(2,1) =
-2.4041138063`, `jacobiP(2,1,1,0.5) = 0.1875`, `gegenbauerC(2,1,1) = 3`); agrees with mpmath to
12+ significant digits and scipy's `eval_jacobi`/`eval_gegenbauer` exactly. Documented in
`docs/reference/functions.md` under Special Functions.

### Added — hypergeometric functions: `hyp0f1`/`hyp1f1`/`hyp2f1` + generic `pFq` (Phase 5 Task 1)

Added `functions/src/special/hypergeometric.ts`, exported from `@danielsimonjr/mathts-functions`:

- `hyp0f1(b, z)` — confluent hypergeometric limit function `0F1(; b; z)`, entire in `z`.
- `hyp1f1(a, b, z)` — Kummer's confluent hypergeometric function `1F1(a; b; z)` (Kummer's M),
  entire in `z` (ascending series targets moderate `|z|`; large `|z|` is not yet optimized).
- `hyp2f1(a, b, c, z)` — Gauss's hypergeometric function `2F1(a, b; c; z)`; the ascending series
  converges only for `|z| < 1` and throws otherwise (analytic continuation not yet implemented).
- `pFq(a[], b[], z)` — the generic generalized hypergeometric series engine (ascending
  Pochhammer-ratio method) that the three above delegate to.

These are the hypergeometric **master functions** from which Bessel, Legendre, the error
function, and the incomplete gamma/beta functions all derive as special cases. Pinned vs mpmath
(`hyp2f1(1,2,3,0.5) = 1.5451774445`, `hyp1f1(1,2,0.5) = 1.2974425414`, `hyp0f1(2,0.5) =
1.2717234563`). Documented in `docs/reference/functions.md` under Special Functions.

### Added — noncentral CDFs, circular statistics, McNemar/Cochran-Q (Phase 4 Task 4)

Added `functions/src/stats/inference-extra2.ts`, exported from `@danielsimonjr/mathts-functions`:

- `noncentralChi2CDF(x, df, nc)` / `noncentralFCDF(x, dfn, dfd, nc)` — Poisson-mixture series
  over the existing `chiSquaredCDF`/`fCDF`, truncated once the cumulative Poisson mass covers
  `1 − 1e-12`; matches `scipy.stats.ncx2.cdf`/`ncf.cdf` (pinned: `noncentralChi2CDF(10,3,2) =
  0.8985649635`, `noncentralFCDF(2,3,10,4) = 0.4663642160`).
- `noncentralTCDF(t, df, nc)` — Simpson-quadrature evaluation of the mixture representation
  `F(t) = E_V[Φ(t·sqrt(V/ν) − δ)]`, `V ~ χ²_ν`; matches `scipy.stats.nct.cdf` to ~3 digits
  (pinned: `noncentralTCDF(1.5,10,2) = 0.3047854474`).
- `circmean`/`circstd`/`circvar` — circular mean/std/variance via `atan2(Σsinθ, Σcosθ)` and the
  mean resultant length `R`; matches `scipy.stats.circmean`/`circstd`/`circvar` (pinned:
  `circmean([0.1,0.2,6.2]) = 0.0723638036`).
- `vonMisesPDF(theta, mu, kappa)` — von Mises (circular normal) PDF using the shared
  `besselIScalar` special-function primitive; matches `scipy.stats.vonmises.pdf` (pinned:
  `vonMisesPDF(0,0,2) = 0.5158854120`).
- `mcnemar(table[, opts])` — McNemar's test on a 2×2 paired table (continuity correction default
  on); matches `statsmodels` `mcnemar`.
- `cochranQ(data)` — Cochran's Q test (McNemar generalized to `k > 2` matched binary
  treatments); matches `statsmodels` `cochrans_q`.

Documented in `docs/reference/functions.md`: noncentral CDFs under Probability Distributions →
Standalone CDF/PDF/quantile surface, a new "Circular Statistics" subsection, and `mcnemar`/
`cochranQ` under Hypothesis Tests.

### Added — time-series inference: `pacf`, `ljungBox`, `durbinWatson`, `adfuller` (Phase 4 Task 3)

Added `functions/src/stats/timeseries.ts`, exported from `@danielsimonjr/mathts-functions`:

- `pacf(x, nlags)` — partial autocorrelation via the Levinson-Durbin recursion on the existing
  biased `acf`; matches `statsmodels.tsa.stattools.pacf(..., method='ldb')` (pinned:
  `[1,2,3,2,1,2,3,2,1,2,3,2]`, nlags=3 → `[1, 0, -0.8333..., 0]`).
- `ljungBox(x, lags)` — portmanteau test for residual autocorrelation, `Q =
  n(n+2)Σρ_k²/(n−k)`, `pValue = 1 − chiSquaredCDF(Q, lags)`; matches
  `statsmodels.stats.diagnostic.acorr_ljungbox` (pinned: `[1,2,1,2,...]` (n=10), lags=3 →
  `Q=28.8`).
- `durbinWatson(residuals)` — `Σ(eₜ−eₜ₋₁)²/Σeₜ²`; matches
  `statsmodels.stats.stattools.durbin_watson` exactly (verified: alternating `[1,-1,...]`,
  n=6 → `10/3`, **not** the textbook asymptotic "~4" bound, which only holds as n→∞).
- `adfuller(x[, maxlag])` — Augmented Dickey-Fuller unit-root test (constant-only model) via
  OLS of `Δxₜ` on `[1, xₜ₋₁, Δxₜ₋₁, …]` (reusing `ols`); default `maxlag =
  floor(12(n/100)^0.25)`, auto-clamped downward when the design is ill-posed (insufficient
  observations or a near-singular/NaN-producing fit). `pValue` uses a small built-in
  MacKinnon (1994)-style critical-value table with linear interpolation — an **approximate**
  p-value, documented as such (not the exact MacKinnon response-surface method).

Documented in `docs/reference/functions.md` under Statistics → new "Time-series inference"
subsection.

### Added — `kendallTauTest` (Phase 4 Task 2)

Added `kendallTauTest(x, y)` — Kendall's τ_b rank-correlation test returning `{ tau, pValue }`
(the p-value via the normal approximation `z = τ/√(2(2n+5)/(9n(n−1)))`). It delegates to the
pre-existing `kendalltau` (already implementing this exact formula, algebraically identical to
`z = 3τ√(n(n−1))/√(2(2n+5))`) and only renames `coefficient` → `tau` to match the `*Test`
result-object naming convention used by `mannWhitneyTest`/`kolmogorovSmirnovTest`/etc.

### Fixed — exact small-n Mann-Whitney p-value, now the default (Phase 4 Task 2b)

`mannWhitneyTest` now returns the **exact** small-sample Mann-Whitney U-distribution
two-sided p-value (the standard rank-sum null-distribution recurrence) whenever
`n1·n2 ≤ 400` and no ties are present — matching `scipy.stats.mannwhitneyu(...,
method='exact')` (pinned: `[1,2,3,4]` vs `[5,6,7,8]` → `p=0.02857142857142857`;
`[1,2,3]` vs `[4,5,6]` → `p=0.1`). This was materially wrong before: the prior default
(the normal approximation) put the second case's p in `(0.04, 0.055)`, ~2× off from the
true exact value. Falls back to the normal approximation for `n1·n2 > 400` or when ties
are present (matching scipy's own fallback). The one pinned oracle assertion this
supersedes (`functions/tests/gap-hypothesis-oracle.test.ts`) is updated to the exact value.

### Added — `kolmogorovSmirnov2Test` opt-in exact p-value (Phase 4 Task 2b)

`kolmogorovSmirnov2Test` gains an optional third argument `{ method?: 'auto' | 'exact' |
'asymp' }`. The default (`opts` omitted, or `'asymp'`) is byte-for-byte the prior
asymptotic `kstwobign` behavior — the pre-existing, deliberately-pinned oracle test
(`functions/tests/gap-stats-completeness.test.ts`) is untouched and stays green.
`'exact'` computes the exact lattice-path p-value (Kim & Jennrich 1970), matching
`scipy.stats.ks_2samp(..., method='exact')` (verified: n=5,5 → `p=0.873015873015873`;
n=8,8 → `p=0.6601398601398599`). `'auto'` picks exact for `n1·n2 ≤ 10000`.

### Added — `fitDistribution` MLE parameter fitting (Phase 4 Task 1)

Added `fitDistribution(name, data)` — maximum-likelihood parameter fitting for `'normal'` |
`'exponential'` | `'lognormal'` | `'poisson'` | `'gamma'`, returning `{ params, logLikelihood }`.
Normal/exponential/poisson use closed-form MLEs (population std, `1/mean`, `mean`); lognormal fits a
normal to `ln(data)` (throws if any value ≤ 0); gamma has no closed form for the shape parameter, so
it solves the 1-D shape equation `ln(k) − ψ(k) = ln(x̄) − mean(ln x)` (ψ = `digamma`) via the secant
method, starting from the Choi & Wette (1969) initial guess, then recovers `scale = x̄/k`. Verified
vs `scipy.stats.gamma.fit(d, floc=0)` on a 10-point sample: shape/scale matched to ~1e-13
(`6.42273918932...`, `0.29582393804...`).

### Added — `chi2Contingency` + `multipleTest` (Phase 3 Task 6)

Added `chi2Contingency(table, opts?)` — chi-square test of independence on a contingency table:
expected counts `E_ij = rowSum_i · colSum_j / total`, the Yates continuity correction
`(|O_ij − E_ij| − 0.5)²/E_ij` applied on 2×2 tables by default (`opts.correction !== false`,
matching scipy's default), `dof = (rows−1)(cols−1)`, `pValue = 1 − chiSquaredCDF(chi2, dof)`, and
Cramér's V `sqrt(chi2 / (total · min(rows−1, cols−1)))` as an effect-size companion. Pinned vs
`scipy.stats.chi2_contingency([[10,20],[30,40]], correction=False)`: chi2 = 0.7937, p = 0.373,
expected[0][0] = 12. Added `multipleTest(pValues, method)` — multiple-testing p-value adjustment
(`'bonferroni'` / `'holm'` step-down / `'bh'` Benjamini–Hochberg step-up FDR), returned in the
original input order; matches `statsmodels.stats.multitest.multipletests`.

### Added — `gaussianKDE` kernel density estimation (Phase 3 Task 5)

Added `gaussianKDE(samples, { bandwidth? })` — 1-D Gaussian kernel density estimation with
Silverman's rule-of-thumb default bandwidth (`h = 0.9 · min(σ, IQR/1.34) · n^(−1/5)`, falling back
to `0.9·σ·n^(−1/5)` when the IQR is 0, and throwing when σ is also 0); the first nonparametric
density estimator in the library. Returns `{ evaluate, bandwidth }`, where `evaluate(xs)` sums a
standard-normal bump per sample, scaled by the bandwidth. Pinned: a symmetric sample's estimated
density integrates to ~1 over a wide grid and peaks near the sample center, well above the tail.

### Added — `dbscan` clustering + `knnClassify`/`knnRegress` (Phase 3 Task 4)

Added `dbscan(points, eps, minPts)` — density-based clustering (DBSCAN): a point is a core point
if its ε-neighborhood (including itself) has at least `minPts` members; clusters grow by expanding
outward from core points, and points never reached are labeled noise (`-1`). ε-neighborhoods are
computed by brute-force Euclidean distance (O(n²) but correct) since the exported `kdTree` has no
radius-query method — a kd-tree range-search speedup is future work. Added `knnClassify(train,
labels, query, k)` — k-nearest-neighbour classifier by majority vote among the `k` closest training
points (Euclidean), ties broken by the single nearest point's label. Added `knnRegress(train,
targets, query, k)` — k-nearest-neighbour regressor (mean of the `k` closest training targets).
Pinned: two well-separated blobs plus a far outlier resolve to 2 clusters and the outlier labeled
noise; kNN assigns queries to the geometrically correct cluster.

### Added — `logisticRegression(X, y)` binary classifier via IRLS (Phase 3 Task 3)

Added `logisticRegression(X, y, opts?)` — binary logistic regression (`y ∈ {0,1}`) fit by
iteratively reweighted least squares (Newton-Raphson on the Bernoulli log-likelihood): each step
solves `(XᵀWX) Δ = Xᵀ(y - p)` for the Newton update, `W = diag(p(1-p))` (floored at `1e-9`), via
`linsolve`. Returns `{ coefficients, intercept, predict, predictProba }` — the first
classifier/GLM in the library. A small ridge term (`1e-8`) on `XᵀWX`'s diagonal keeps the solve
stable when predictors are exactly or near-collinear (a rank-deficient design would otherwise abort
IRLS on its first step), and the Newton step is capped at a max-norm of 25 to keep perfectly
separable data (where the unconstrained MLE diverges) from overshooting into NaN. Pinned: separable
1-D data gives a positive slope and `predictProba([[0]]) ≈ 0.5` at the symmetric boundary; a 2-D
collinear-but-separable case still classifies both sides correctly.

### Added — `ridge`/`lasso`/`elasticNet` regularized regression (Phase 3 Task 2)

Added `ridge(X, y, alpha, opts?)` — closed-form L2-penalized regression (`β = (XᵀX + αI)⁻¹Xᵀy` on
centered data). Added `lasso(X, y, alpha, opts?)` — L1-penalized regression via cyclic coordinate
descent with soft-thresholding on standardized columns, giving exact sparsity for large `alpha`.
Added `elasticNet(X, y, alpha, l1Ratio, opts?)` — combined L1/L2 via the same coordinate descent
(`l1Ratio` mixes lasso and ridge penalties). All three center X/y so the intercept is never
penalized, and recover `intercept = ȳ − x̄·β` on the original scale. Verified directionally vs
scikit-learn 1.8.0 (`Ridge`/`Lasso`): `alpha=0` recovers the OLS slope (`y=2x` -> `2.0`); large
`alpha` shrinks ridge toward 0 and drives lasso exactly to 0.

### Added — `ols(X, y)` multiple regression with inference (Phase 3 Task 1)

Added `ols(X, y, opts?)` — multiple/multivariate linear regression over a general design matrix
(rows = observations, cols = predictors), the general case `linearRegression` (single predictor)
didn't cover. Solves the normal equations `β = (XᵀX)⁻¹Xᵀy` (`opts.intercept` default `true` prepends
a column of ones) and returns full inference: `coefficients`, `stderr`, `tValues`/`pValues` (via
`studentTCDF`), `r2`/`adjR2`, the overall model `fStat`, and `residuals`. Pinned: exact fit
`y = 1 + 2·x1 + 3·x2` -> coefficients `[1, 2, 3]`, `r2 = 1`.

### Added — `linprog` two-phase simplex: equality constraints, bounds, status (Phase 2 Task 3)

`linprog` now accepts an options overload `linprog(c, { A_ub, b_ub, A_eq, b_eq, bounds })` returning
`{ x, fun, success, status }` — a two-phase simplex (Phase 1 artificial variables find a basic
feasible solution, handling equality constraints and negative-RHS rows; Phase 2 optimizes the real
objective) supporting equality constraints, per-variable `bounds` (default `[0, null]`), and
infeasible/unbounded detection (`status: 'optimal' | 'infeasible' | 'unbounded'`). The legacy
positional signature `linprog(c, A_ub, b_ub)` is unchanged. Pinned vs `scipy.optimize.linprog`:
`linprog([-1,-1], A_ub=[[1,1]], b_ub=[4], A_eq=[[1,-1]], b_eq=[1]) -> x=[2.5,1.5], fun=-4`; an
infeasible case (`x<=1` and `x>=3`); and a bounds-only case (`x∈[0,5]`, minimize `-x` -> `x=5`).

### Added — `nnls` + `lsqBounded` constrained least squares (Phase 2 Task 2)

Added `nnls(A, b, { tol?, maxIter? })` — Lawson–Hanson active-set non-negative least squares
(`min ||Ax - b||_2 s.t. x >= 0`), solving each restricted passive-set subproblem via the existing
`leastSquares`. Added `lsqBounded(A, b, lower, upper, { tol?, maxIter? })` — box-constrained least
squares via projected-gradient descent with backtracking. Both return `{ x, residual }`
(`residual = ||Ax - b||_2`). Pinned: `nnls(I, [3,-2]) -> [3,0]`, `nnls(I, [3,5]) -> [3,5]` (both
exact-recoverable cases), a 3x2 case checked against `scipy.optimize.nnls` (`[0.5, 0]`, matched
exactly), and `lsqBounded(I, [5,-3], [0,0], [2,2]) -> [2,0]`.

### Added — BFGS quasi-Newton minimizer (Phase 2 Task 1)

Added `bfgs(f, x0, { grad?, bounds? })` — BFGS quasi-Newton minimization with the classic
inverse-Hessian update (`H ← (I − ρ s yᵀ) H (I − ρ y sᵀ) + ρ s sᵀ`, skipped when `yᵀs ≤ 1e-12`) and
Armijo backtracking line search (`c1 = 1e-4`, starting step `α = 1`). Uses `opts.grad` if supplied,
else a local central-difference gradient; `opts.bounds` clips each accepted step into `[lo, hi]` per
coordinate (a lightweight projected BFGS, not the full active-set L-BFGS-B). The smooth-optimization
workhorse complementing derivative-free Nelder–Mead (`minimize`/`nelderMead`). Pinned: Rosenbrock
`[-1.2,1] -> [1,1]` (f~0), quadratics to exact minima, and a bounded case clipping to the box edge.

### Added — full `svd` + `orth` on the functions surface (Phase 1 Task 6)

The `matrix` package's full `svd(A) -> { U, S, V, rank }` was only reachable from `functions` through
its `singularValues`/`pinv` wrappers; re-exported it directly (`@danielsimonjr/mathts-matrix`'s `svd`
is synchronous, not async — verified against source before writing tests). Added `orth(A[, opts])` —
an orthonormal basis for the column space: computes `svd(A)`, takes the numerical rank `r` as the
count of singular values above `tol` (default `max(m, n) · S[0] · 2.22e-16`), and returns the leading
`r` columns of `U`. Handles the all-zero matrix (`r = 0` → an `m × 0` basis). Pinned:
`svd(diag(1,2,3)).S = [3,2,1]`; `orth` of a rank-2 3×3 matrix returns an orthonormal 3×2 `U` block.

### Added — adaptive Gauss-Kronrod quadrature: `quad` (Phase 1 Task 5)

Added `quad(f, a, b[, opts])` — QUADPACK-style adaptive Gauss-Kronrod (G7-K15) quadrature. On each
subinterval, a 15-point Kronrod estimate is compared against its embedded 7-point Gauss estimate
(both reuse the same 15 evaluation points); `|K − G|` is the panel's error estimate, and a panel
exceeding `tol · |K|` (default `tol = 1e-10`) is bisected and refined recursively (default
`maxDepth = 50`). Returns `{ value, error }`. G7-K15 node/weight constants sourced from QUADPACK's
`dqk15.f` (Piessens et al. 1983). Pinned against closed forms: `∫₀¹ 4/(1+x²) = π`,
`∫₀^π sin = 2`, `∫₋₁¹ 1/(1+25x²) = 0.4·atan(5)`.

### Fixed — `nintegrate` endpoint-singular accuracy

`nintegrate` now routes through the new adaptive `quad` (G7-K15) instead of its former fixed
5-point Gauss-Legendre panel with Richardson-extrapolation adaptivity. That scheme converged
slowly on endpoint singularities — `∫₀¹ x^-1/2 dx = 2` was off by ~1.7e-6 — because the error
estimate (Richardson difference between whole- and half-panel Gauss-Legendre) underestimated the
true error near a singular endpoint. G7-K15's embedded Kronrod/Gauss comparison resolves it
directly, to ~1e-10. `nintegrate`'s public signature and return type are unchanged.

### Added — scalar minimizer: `minimizeScalar` (Phase 1 Task 4)

No 1-D minimizer existed (only the vector Nelder–Mead `minimize` and root-finders). Added
`minimizeScalar(f, { bracket, tol, maxIter })` — Brent's method (golden-section search combined
with parabolic interpolation), returning `{ x, fval }`. Distinct from root-finding: minimizes
`f(x)` rather than solving `f(x) = 0`. If `bracket` is omitted, defaults to `[-10, 10]`. Defaults
`tol = 1e-8`, `maxIter = 100`. Pinned against closed-form minima: `(x-2)^2` → `x=2, f=0`;
`x^4 - 3x^3 + 2` on `[0,3]` → `x=2.25`; `sin(x)` on `[0,2pi]` → `x=3pi/2, f=-1`.

### Added — nonlinear system solver: `fsolve` / `root` (Phase 1 Task 3)

No solver existed for `F(x) = 0` where `F: ℝⁿ → ℝⁿ` (only scalar root-finders). Added
`fsolve(F, x0[, opts])` — damped Newton with a backtracking line search, reusing
`numericJacobian` (Task 1) for `J = numericJacobian(F, x)` and `linsolve` (`typed/numeric.ts`) to
solve the Newton step `J·Δ = −F(x)`. At each iterate, tries `λ ∈ {1, 1/2, 1/4, …}` (up to ~20
halvings) for the largest `λ` improving `‖F(x + λΔ)‖₂`, falling back to a full Newton step
(`λ = 1`) if none improves. Converges when `max_i |F_i(x)| < tol` (default `tol = 1e-10`,
`maxIter = 100`); throws a clear `Error` on a singular Jacobian or non-convergence. `root` is an
alias. Pinned against scipy.optimize.fsolve (`[x²−y, x+y−2]` from `[0.5,0.5]` → `[1,1]`;
`[x²+y²−25, x−y−1]` from `[5,1]` → `[4,3]`).

### Added — open scalar root-finders: `newton`, `secant`, `halley` (Phase 1 Task 2)

Only bracketing root-finding (`findRoot`, bisection/Brent) existed; added three classic open
(non-bracketing) scalar root-finders that iterate from a starting point instead of requiring a
sign-changing bracket: `newton(f, x0[, opts])` (Newton–Raphson, `x_{k+1} = x_k − f(x_k)/f'(x_k)`,
with an optional analytic `fprime` else a central-difference estimate), `secant(f, x0, x1[, opts])`
(no derivative required), and `halley(f, x0[, opts])` (`x_{k+1} = x_k − 2 f f' / (2 f'^2 − f f'')`,
cubic convergence, optional analytic `fprime`/`fprime2` else central differences). All default to
`tol = 1e-12`, `maxIter = 100`, and throw a clear `Error` on non-convergence or a (near-)zero
denominator/derivative. Pinned against √2, cbrt(2), and the cos(x)=x fixed point.

### Added — numeric Jacobian: `numericJacobian(f, x0)` + polymorphic `jacobian` (Phase 1 Task 1)

`jacobian` was symbolic-only (`jacobian(exprs, vars, scope)`) and threw `exprs.map is not a
function` when passed a numeric function. Added `numericJacobian(f, x0[, opts])` —
central-difference Jacobian of `f: ℝⁿ → ℝᵐ` (non-square OK; per-coordinate relative step
`h = max(1, |x0[j]|) * cbrt(2.22e-16)`) — and made `jacobian` polymorphic: when the first
argument is a function it dispatches to `numericJacobian`, leaving the symbolic
`jacobian(exprs, vars, scope)` path unchanged. Pinned against analytic Jacobians (square and
non-square). Foundation for numeric root-finding (`fsolve`, Phase 1 Task 3).

### Changed — corrected `betainc` documented argument order; annotated pass-through CAS/algebra transforms (docs honesty)

`betainc`'s implementation was always correct (`betainc(a, b, x)` = regularized incomplete beta
`I_x(a,b)`, scipy order; verified vs mpmath: `betainc(2,3,0.5)=0.6875`, `betainc(2,3,0.7)=0.9163`,
`betainc(1,1,0.3)=0.3`) but `docs/reference/functions.md` documented the signature as
`betainc(x, a, b)` — the wrong order. Corrected the doc and pinned the real order with a regression
test (`functions/tests/betainc-order.test.ts`).

Separately, probing the CAS/algebra transform functions on the built `dist/` found that
`factor`/`expand`/`apart`/`together` (and their CAS-layer counterparts `casFactor`/`casExpand`) are
currently **pass-through** — they return their input expression unchanged — despite being
documented with false worked examples (e.g. `factor('x^2 - 1') // '(x - 1)(x + 1)'`, which does not
happen). Annotated all six as `⚠️ pass-through (not yet implemented; planned)` in the Algebra/CAS
tables, replaced the false worked examples with their actual output, and softened overclaiming prose
(`factor` "works over the rationals", `apart`/`together` "are inverses"). Added a characterization
test (`functions/tests/cas-passthrough-documented.test.ts`) pinning current pass-through behavior so
a future Phase 8 implementation trips these tests and the docs get updated alongside the fix. No
implementation code changed — `betainc` needed no fix, and the transform functions are intentionally
out of scope here (full symbolic transforms are planned for Phase 8).

### Fixed — `linprog` could return an INFEASIBLE optimum on degenerate cases

The simplex iteration solved correctly, but the solution-extraction loop marked a structural
column "basic" whenever its tableau column had unit-vector shape, without enforcing a one-to-one
mapping between constraint rows and basic variables. On a degenerate optimum
(`linprog([-1,-1], [[1,1]], [1])` — minimize `-x-y` s.t. `x+y<=1`) both `x1`'s and `x2`'s columns
reduced to the unit vector on row 0, so both were marked basic and both read row 0's RHS (`1`),
returning `[1,1]` — which violates `x+y<=1` (scipy returns `[1,0]`, objective `-1`). Extraction now
tracks claimed constraint rows (excluding the objective row) and assigns each row to exactly one
basic variable, so the returned optimum is feasible; pinned vs scipy on the degenerate case above
plus a non-degenerate case (unchanged) and a second degenerate/redundant-constraint case. Equality
constraints, bounds, and status flags remain out of scope — planned for a later two-phase-simplex
rewrite.

### Fixed — `taylor`/`series`/`seriesCoefficient` produced garbage coefficients past ~order 3

All three computed the k-th derivative via a recursive finite-difference `numericalDerivative`,
whose error explodes with order — `taylor('sin(x)','x',0,7)`'s `x^7` coefficient came out as
`17209` instead of `-1/5040` (off by ~10⁷×), corrupting every term past cubic. Replaced with exact
Cauchy-integral coefficient extraction on a complex contour (`taylorCoefficients`, new private
helper in `functions/src/typed/cas.ts`), reusing the expression evaluator's existing complex
support (sin/cos/exp/log/sqrt/pow already have complex overloads) — machine-precise vs known
Maclaurin series (sin/cos/exp verified to 1e-9 at multiple points). `casDerivative` (the in-package
symbolic differentiator) was ruled out as the fix vehicle — it breaks on iteration past order 2 —
and no dependency on `@danielsimonjr/mathts-autograd` was added. `series` is unaffected code-wise
(it already delegated to `taylor`) and inherits the fix; `multivariateTaylor` is out of scope and
unchanged.

### Fixed — `summation`/`symbolicProduct` silently returned `0`/`1` on symbolic bounds

Both are finite counting loops (`for (let k=a; k<=b; k++)`); a non-numeric bound (e.g. `'n'`)
makes the loop condition (`k <= 'n'`) false immediately, so they silently returned the initial
accumulator — `summation('k', 'k', 1, 'n')` returned `0`, and the analogous call to
`symbolicProduct` returned `1` — instead of a wrong-answer error. Both now throw a clear error
when either bound is not a finite number. The `summation` doc comment no longer claims a
symbolic/closed-form (Faulhaber) fallback that never existed; closed-form summation is planned
for a later phase.

### Fixed — `stiffODESolver` diverged on stiff systems (fixed-point implicit Euler)

`stiffODESolver` was fixed-step implicit Euler solved by fixed-point iteration, which cannot
converge when `h·|∂f/∂y|` is large — exactly the stiff regime it targets: 71% error on
`y'=-15y` (`5.23e-7` vs the exact `e⁻¹⁵=3.06e-7`), and `null` on the stiff (`-1000`) mode of
`diag(-1,-1000)`. It now delegates to the proven L-stable Rosenbrock (ode23s) engine, which was
extracted from `createSolveODE`'s factory closure to a shared module-level `rosenbrockSolve`
(`functions/src/numeric/solveODE.ts`) so both `solveODE(..., {method:'Rosenbrock'})` and
`stiffODESolver` run the same one engine. Pinned: `y'=-15y → e⁻¹⁵`; `diag(-1,-1000)` fast mode
decays to `e⁻¹` with the stiff mode finite and ≈0.

### Fixed — `windowFunction` silently returned a rectangular window for unknown types

`windowFunction(n, type)`'s `switch` `default` case was shared with `'rectangular'`/`'rect'` and
filled the window with ones, so every unimplemented window type (`kaiser`/`tukey`/`gaussian`/
`blackmanharris`/…) silently returned a rectangular window instead of an error. `rectangular`/
`rect` now have their own explicit case; `default` throws `windowFunction: unknown window type
'<type>'`. Implementing the missing window types is a later phase.

### Fixed — `lambertW`'s documented `branch` argument was unimplemented

The docs promised `lambertW(x[, branch])` (`branch = 0` for the principal branch, `branch = -1`
for the lower real branch), but the implementation only accepted a single `number` — calling
`lambertW(-0.3, -1)` threw `Too many arguments in function lambertW (expected: 1, actual: 2)`.
Added `lambertWm1Scalar`, the lower branch W₋₁ (Halley's iteration seeded from the asymptotic
`ln(-x) - ln(-ln(-x))`, `x ∈ [-1/e, 0)`, `NaN` outside), and a `(number, number)` dispatch
signature. Principal branch unchanged. Pinned to mpmath: `W₋₁(-0.3) = -1.781337023421628`.

### Fixed — `invmod` threw on every call (`_BigNumber` invoked without `new`)

`invmod` threw `_BigNumber cannot be invoked without 'new'` on every call (class constructor
invoked without `new`); now uses numeric literals, restoring modular inverse for number and
BigNumber inputs (pinned by `invmod(3,11)=4`, `invmod(15151,15122)=10429`).

### Added — stiff ODE solver `solveODE(..., { method: 'Rosenbrock' })` (functionality)

`solveODE` had only explicit methods (RK23/RK45), which stall or blow up on stiff systems (chemical
kinetics, circuits, control — core engineering modeling). Added the linearly-implicit **ode23s**
Rosenbrock method (Shampine & Reichelt): 2nd-order, L-stable, adaptive (FD Jacobian + one LU solve of
`I−h·γ·J` per step). Verified vs a linear stiff system's exact solution and vs `scipy` BDF on stiff
Van der Pol (μ=1000). Plain-number state; RK45 stays the default for non-stiff problems.

### Fixed — `solveODE` was fully broken on its JS path; add initial-step selection (functionality)

`solveODE`'s JavaScript reference path threw `multiply(Array, Array) requires two 2-D matrices` on
every call — the RK stage combination used mathjs `multiply(h, a[i], k)` (vector·matrix semantics
MathTS's typed `multiply` rejects). It only stayed green because CI loads a WASM kernel; scalar ODEs
and WASM-less consumers always hit the broken path. Stages are now combined term-by-term via
scalar-broadcasting `multiply`/`add` (`stageCombo`), so scalar and vector systems both work (verified
vs closed forms: `y'=-y→e⁻¹`, logistic, harmonic oscillator, backward integration; RK23 + RK45). Also
added a Hairer initial-step heuristic (`h₀≈0.01·‖y0‖/‖f‖`) replacing the whole-interval first step,
which had let RK23 silently accept `1/3` instead of `e⁻¹` on `y'=-y`.

### Fixed — `zeta` negative arguments (~1.5e-7 → 1.9e-14) and `besselK` transition band

A fresh mpmath/SciPy sweep of the whole special-function + distribution surface found it
overwhelmingly machine-precision already (gamma/erf/digamma/elliptic/besselJ·I and every distribution
CDF/quantile, even deep in the tails — `normalCDF(-10)=7.6e-24` correct to 14 digits). Two fixes:
`zeta` at negative real `s` now reflects via the functional equation (the direct Borwein series
cancels for `Re(s)<0`), fixing `zeta(-3)` from 1.5e-7 off to ~1.9e-14; and `besselK`'s series→asymptotic
crossover moved to x=8, capping the transition-band peak from ~5.3e-9 to ~1.6e-9.

### Fixed — `variance` / `std` were ~10⁶× less accurate than NumPy on large-mean data

Continuing the audit: `variance`/`std` lost ~7 digits when the mean is large. Variance of
1e9-pedestal samples came out **relErr ~1e-7** where `np.var` is ~1e-13 and the exact value is
representable — the small deviations sit on a huge pedestal, so mean error rides into every squared
term. The public typed path used **Welford** (`m2OfArray`), the parallel path a **naive mean +
uncorrected two-pass**, and the factory/`std` paths naive **WASM** kernels.

New `sumSquaredDeviations` core primitive — the **corrected two-pass** `Σd² − (Σd)²/n` (pairwise
mean; the correction cancels the residual mean-bias exactly) — now backs every path (typed,
`ComputePool.variance`, factory, `std = √variance`); the naive WASM `statsVariance`/`statsStd` fast
paths are retired (also not faster — memory-bound). Now **machine-precision (relErr ~0), beating
NumPy**; verified against exact rationals and live NumPy. `std`/`zscore`/`corr` and every
variance-derived statistic inherit the fix.

### Fixed — `corr` returned |correlation| > 1, and a class of BigNumber correctness bugs

Continuing the NumPy/SciPy accuracy audit, `corr` was found returning **52** (mathematically
impossible) for a true correlation of **−1** on large-mean data. It used the one-pass computational
formula `n·ΣXY − ΣX·ΣY`, which catastrophically cancels — two ~1e28 quantities subtracted. Rewritten
to the stable **two-pass** form; now matches `np.corrcoef`. Pinned by the implementation-independent
invariant `|corr| ≤ 1`.

Chasing a reported `cumsum(BigNumber[])` crash uncovered a systematic incompatibility: the
mathjs-lineage factory layer assumed a **decimal.js BigNumber API** (`plus`/`minus`/`lte`/`gte`/
`eq`/`cmp`) that MathTS core's BigNumber does not implement (it uses `add`/`sub`/`lessThanOrEqual`/
`equals`/`compareTo`). Two root causes fixed:

- **Core** — BigNumber comparison methods (`equals`/`lessThan`/`lessThanOrEqual`/`greaterThan`/
  `greaterThanOrEqual`/`compareTo`) now **coerce a number/string argument** like `add`/`gt` do.
  Before, `bignumber(8).lessThanOrEqual(3)` returned `true`.
- **functions** — method-name fixes across `addScalar`, `subtractScalar`, `nearlyEqual`, `compare`,
  `smaller`/`smallerEq`/`largerEq`/`equalScalar`, `cumsum`, `quantileSeq`, `factorial`, `gamma`, and
  `isPrime` (whose Miller-Rabin path, and `gamma`'s factorial, also dropped an unnecessary decimal.js
  precision-clone — core is bigint-backed and exact). Plus a non-idempotent `bignumber()` conversion:
  `bignumber(aBigNumber)` returned `Infinity`. This restores `sort`/`median`/`min`/`max`/`cumsum`/
  `corr`/`quantileSeq`/`factorial`/`gamma`/`isPrime` on BigNumber inputs — all previously crashed or
  silently mis-ordered.

These BigNumber paths were previously **untested**, which is why they stayed broken under a green
suite; regression coverage added (`core/tests/bignumber-comparison-coercion.test.ts`,
`functions/tests/bignumber-operations.test.ts`). Verified against live NumPy 2.3.4; full functions
suite and core suite green.

### Added / Fixed — stable `dot`, `distance`, `cumsum` (NumPy/SciPy audit follow-up)

Continuation of the reduction-accuracy work below. Three new stable primitives in
`@danielsimonjr/mathts-core` (`core/src/numeric/stable.ts`), wired into every public path:

- **`dot`** summed naively (`s += aᵢ·bᵢ`) — measured ~18× worse than `np.dot` on an
  ill-conditioned dot (n = 10⁶, relErr 6.6e-15 vs 3.7e-16). New `pairwiseDot` closes it to NumPy
  parity for the same flop count; fixed on both the `number[]` and `Float64Array` paths.
- **`distance`** was `sqrt(Σ(aᵢ−bᵢ)²)` — the same square-before-sum bug as `norm`: `Infinity` for
  large inputs and a **silent `0`** for tiny ones. New `scaledDistance` (BLAS `dnrm2` over the
  difference) gives `2e200` / `2e-200` exactly where naive squaring — and NumPy's `linalg.norm` —
  give `inf` / `0`.
- **`cumsum`** accumulated naively like `np.cumsum` (relErr ~1.3e-11 over 10⁶ terms). A prefix scan
  is sequential so pairwise doesn't apply; new `neumaierCumsum` carries a running compensation for
  exact prefixes — a strict improvement over NumPy for a few extra flops per element.

Fixed on **every reachable layer**, not just the typed one. The public `distance`/`cumsum` a caller
imports resolve to the mathjs *factory* implementations (`geometry/distance.ts`,
`statistics/cumsum.ts`) — separate naive paths from the typed `parallelStat*` ones (the same
"wrong-layer" trap that first bit `sum`). A behavior probe against the built package confirmed the
gap (`distance([1e200]×4) → Infinity`, `cumsum` relErr `1.3e-11`) and the fix
(`2e200`, relErr `0`); both factory paths now route flat plain-number inputs through the stable
primitives, retiring two naive WASM scans that shared the overflow bug. `BigNumber`/`Complex`/
multi-dim paths are unchanged.

All three verified against live NumPy 2.3.4 / SciPy 1.17.1; pinned in `core/tests/stable.test.ts`
and `functions/tests/numeric-accuracy.test.ts` (typed and public-factory paths).

### Fixed — `sum` / `mean` were ~46,000× less accurate than NumPy

`sum` accumulated naively (`s += x`), so the running total grew large while the addends stayed
small and each addition rounded off a little more of it: error grows as **O(n)·ε**. NumPy uses
pairwise summation — error **O(log n)·ε**. Measured on 1e6 copies of `0.1` (exact answer 100000):

| accumulation | relative error |
| ------------ | -------------- |
| naive (what shipped) | **1.3e-11** |
| **pairwise (now)** | **2.9e-16** — identical to `np.sum` |
| `fsum` (new) | **0** — exact |

`mean`, `std` and `variance` all inherit `sum`'s error, so this was the largest accuracy defect in
the library. **Pairwise costs the same number of additions** — measured **1.03× faster** than the
naive loop (eight independent accumulators break the serial dependency chain). There was no
speed/accuracy trade to make; the naive version was simply worse.

Fixed on every path a caller can reach: `sum`/`mean` (`Array` and `Float64Array`),
`ComputePool.sum`, and the factory `sum`.

### Fixed — `norm(x, 2)` overflowed and underflowed (NumPy still does)

`sqrt(Σxᵢ²)` squares before it adds, so it dies well inside the representable range. Now uses
LAPACK's `dnrm2` scaling:

```ts
norm([1e200, 1e200, 1e200, 1e200], 2);     // 2e200    (np.linalg.norm: inf + overflow warning)
norm([1e-200, 1e-200, 1e-200, 1e-200], 2); // 2e-200   (naive squaring: 0)
```

The **underflow** case was the dangerous one: it returned a plausible `0` rather than an obvious
`inf`.

### Added — `fsum(x)`, exactly-rounded summation (`math.fsum` equivalent)

Pairwise summation is accurate to ~machine epsilon and free, but it cannot recover a value that
catastrophic cancellation has already destroyed:

```ts
sum([1e16, 1, -1e16]);  // 0   (np.sum gives 0.0 too)
fsum([1e16, 1, -1e16]); // 1   (exact; math.fsum gives 1.0)
```

Neumaier compensation, ~2–4× slower, so opt-in. For conservation checks, residuals, and
long-running accumulators.

### Added — stable numeric primitives in `@danielsimonjr/mathts-core`

`pairwiseSum`, `neumaierSum`, `norm2` are exported directly. `@danielsimonjr/mathts-parallel` now
depends on `core` for them (0 new cycles) and uses them in `ComputePool`'s sequential reductions.

### Added — GPU FFT (Stockham autosort, f32); `parallelFFT` routes to it

Radix-2 **Stockham autosort**: *self-sorting*, so each pass scatters into a second buffer and the
output arrives in natural order with **no bit-reversal pass** (a pure memory shuffle is the one
thing a GPU is worst at). All log₂(n) passes ride in one encoder and one submit.

Measured against `fftCoreFloat64` — the flat f64 core `parallelFFT` runs on this thread — warm JIT,
Chrome / NVIDIA Pascal. Regenerate with `functions/tests/gpu-fft-bench.browser.test.ts`:

| n         | CPU f64  | GPU f32  | speedup   |
| --------- | -------- | -------- | --------- |
| 65,536    | 16.8 ms  | 14.4 ms  | 1.17×     |
| 262,144   | 53.4 ms  | 24.0 ms  | **2.23×** |
| 524,288   | 87.8 ms  | 30.5 ms  | **2.88×** |
| 1,048,576 | 253.1 ms | 79.7 ms  | **3.18×** |
| 2,097,152 | 399.9 ms | 116.3 ms | **3.44×** |

**~2.2–3.4× above the threshold.** The ratio is genuinely noisy run to run, so there is no single
hero number to quote. f32 error is ~4e-7 peak-relative even across 20 stages — error growth per
stage was the risk that could have killed this kernel, and Stockham turned out to be well-behaved.

**The FFT's threshold is 262,144, deliberately higher than `GPU_MIN_ELEMENTS` (65,536).** At 65,536
the GPU wins by only 1.17×: inside the noise, and nowhere near enough to trade f64 for f32. An FFT
makes log₂(n) passes over the data, so it amortises the upload more slowly than the memory-bound
element-wise chain does. Sharing one threshold would have been convenient and wrong.

`parallelFFT` / `parallelIFFT` use it when `enableGpu()` is on; with the flag off (the default) they
are bit-identical f64 — pinned by a test asserting the GPU-on result is f32-accurate **but not
f64-exact** (which is what proves the tier actually ran) while the GPU-off result is exact.

### Fixed — `parallelFFT` ignored its own benchmark-tuned threshold

`computePool.shouldParallelize(paddedLength)` was called **without the op name**, so
`DEFAULT_THRESHOLD_BY_OP`'s tuned `parallelFFT: 'never'` was never consulted and the global 50,000
threshold applied instead. Every transform above 50k silently took the four-step worker path — which
does not pay: **n=2¹⁸, 156 ms via workers vs 77 ms on this thread** (2× slower) in Chrome, and a wash
in Node. The tuned decision was right and simply never read.

This also means the first version of the GPU table in this entry was measured against a CPU path
`parallelFFT` never takes. Both are fixed.

### Changed — `serializeGpu` moved into `@danielsimonjr/mathts-gpu` (one shared queue)

The WebGPU error scope is a **per-device LIFO stack**: two dispatches in flight pop each other's
scope, and a real validation error then goes unobserved — returning a zero-filled buffer as a
plausible result (for an FFT, a silently empty spectrum). The queue belongs in the shared foundation,
not in one domain module: a per-module queue would not stop an element-wise dispatch racing an FFT
dispatch, and `Promise.all([fuseUnaryChainAsync(a), parallelFFT(b)])` is ordinary code. The cheap
gates run *outside* the queue, so a CPU-only `parallelFFT` never waits behind GPU work.

## [autograd 0.1.0] - 2026-05-15

> First release of the `@danielsimonjr/mathts-autograd` package — forward
> and reverse-mode automatic differentiation on rank-N Tensors. Built as
> the AD adapter for the UPT v0.4.0 connection-layer + AD backend. Repo
> tag: `mathts-autograd-v0.1.0`. Not yet published to npm (publish
> requires 2FA — deferred to a manual `npm publish`).

### Added

- `@danielsimonjr/mathts-autograd` package scaffold: forward + reverse-mode AD (Tasks 6/7 populate the implementation).
- `forwardGrad` + `DualTensor` in `@danielsimonjr/mathts-autograd`: dual-number forward-mode AD on rank-N Tensors, full Jacobian assembly (shape `[...y.shape, ...x.shape]`, row-major).
- `reverseGrad` + `Tape` + `TapedTensor` in `@danielsimonjr/mathts-autograd`: tape-based reverse-mode AD; `reverseGrad(fn, x, cotangent?)` returns `{ value, gradient }` with `gradient.shape = x.shape`.

## [tensor 0.1.0] - 2026-05-14

> First release of the `@danielsimonjr/mathts-tensor` package — a rank-N,
> `Float64Array`-backed dense tensor type with einsum/contraction. Built as
> the second `TensorEngine` implementation for the UPT v0.3.5
> numerical-contraction backend. Repo tag: `mathts-tensor-v0.1.0`.
> Not yet published to npm (publish requires 2FA — deferred to a manual
> `npm publish` / `changeset publish`).

### Added

- `@danielsimonjr/mathts-tensor` package: rank-N `Tensor` (storage, construction, elementwise, identity, normInf).
- `Tensor` einsum / matMul / transpose / reshape.

## [Security Release 2026-05-01] — expression@0.2.0, parallel@0.1.3, functions@0.1.3, wasm@0.1.3

> Repo-level tag: `security-2026-05-01` (HEAD `3ef899c`).
> Per-package tags follow the existing `@danielsimonjr/mathts-<pkg>@<version>` convention.
> Driving commits: `6e76d62` (expression sandbox — BREAKING),
> `862ae30` (parallel timeout — additive), `3ef899c` (WASM SHA-384 — additive).

### Security

- **functions, assembly**: WASM modules now verify a SHA-384 manifest
  before instantiation. The build step writes `wasm-manifest.json`
  beside the `.wasm` artefact (see `tools/generate-wasm-manifest.mjs`),
  and at load time the runtime hashes the freshly read buffer
  (`crypto.createHash('sha384')` in Node, `crypto.subtle.digest` in
  browsers) and compares against the manifest. A mismatch throws
  before any module is compiled or instantiated, blocking silent
  code-injection via tampered .wasm payloads. Affected files:
  - `functions/src/wasm/integrity.ts` (new helper module)
  - `functions/src/wasm/WasmLoader.ts:744,748,773,795,799` — both Node
    and browser load paths now verify; streaming compilation is bypassed
    when a manifest is present
  - `assembly/src/bindings/wasm-loader.ts:75,87,89` — `loadWasm()`
    verifies before compile in both fetch and `fs.readFileSync` paths
  - `tools/generate-wasm-manifest.mjs` (new build-time hashing script)
  - `functions/tests/security/wasm-integrity.test.ts` (5 tests)
    covering manifest load, untampered accept, tampered reject,
    soft-warn on missing manifest, and `{required: true}` fail-closed
- **parallel**: `WorkerPool.execute()` now accepts an optional
  `timeoutMs` argument (`parallel/src/WorkerPool.ts`). When the worker
  does not reply within `timeoutMs` the pool calls `worker.terminate()`,
  evicts the dead worker from its rosters, spawns a replacement so the
  pool's capacity is preserved, and rejects the returned promise with a
  `"Worker task timed out after Nms"` error. Pass `0` or omit the
  argument to keep the legacy untimed behaviour. Closes a DoS vector
  where a hung worker (e.g. infinite loop in user-supplied math code)
  would block the queue indefinitely. Adds
  `parallel/tests/WorkerPool.timeout.test.ts` (2 tests) covering
  timeout rejection and pool replacement.
- **expression**: Restored sandbox in the tree-walking compiler
  (`expression/src/compiler/compile.ts`). All five bypass sites now route
  through the existing `getSafeProperty` / `setSafeProperty` /
  `getSafeMethod` helpers in `expression/src/utils/customs.ts`:
  - `compileAccessorNode` — both property-name and computed-index forms
  - `compileAssignmentNode` — `obj.prop = …` lvalue writes
  - `compileObjectNode` — object-literal key assignment
  - `compileSymbolNode` / `compileFunctionNode` — math-namespace lookups
    use `Object.prototype.hasOwnProperty.call(math, name)` to skip
    prototype-chain names; method calls of shape `obj.method(…)` route
    through `getSafeMethod`.
- **expression**: Added pre-compile AST validator in
  `expression/src/evaluator/evaluate.ts`. By default `evaluate()` and
  `compileExpression()` reject `AssignmentNode`, `FunctionAssignmentNode`,
  and `FunctionNode` calls to forbidden builtins (`import`, `createUnit`,
  `evaluate`, `parse`, `compile`, `simplify`, `derivative`, `help`,
  `chain`). Hosts that need the legacy permissive behaviour can opt out
  with `{ unsafe: true }`. Blocklist mirrors `math-mcp/src/validation.ts`.
- **expression**: Added regression suite at
  `expression/tests/security/sandbox.test.ts` (13 tests) covering
  RCE chains (`arr.constructor.constructor("…")()`), prototype pollution
  (`__proto__` writes via assignment and ObjectNode literal), forbidden
  function calls, FunctionAssignmentNode rejection, and confirms safe
  paths still work (`2 + 3`, `arr.length`, etc.).

## [0.1.2] - 2026-04-05

First public release of all 10 @danielsimonjr/mathts-* packages to npm.

### Added

#### Matrix Operations (9 — completing all deferred matrix ops)
- characteristicPolynomial (Faddeev-LeVerrier), rowReduce (Gauss-Jordan RREF), matrixRank (via RREF)
- cholesky (L*L^T decomposition), hessenbergForm (Householder reduction)
- matrixPower (binary exponentiation + eigendecomposition for fractional)
- matrixLog (inverse scaling-and-squaring + Taylor series)
- polarDecomposition (via SVD: A = U*P), jordanForm (eigenvalue clustering + null space analysis)

#### Rust WASM Optimization — 72 high+medium-value functions accelerated
- Special functions (10 Rust): besselI/J/K/Y general order, betainc, ellipticE/K, lambertW, fresnelC/S + TS WASM dispatch
- Signal processing (9 Rust): dct/idct, dst/idst, dwt (Haar), hilbertTransform, spectrogram (STFT), periodogram (Welch), FIR filter + TS dispatch
- Numerical methods (12 Rust): minimize_quadratic, least_squares, levenberg_marquardt, condition_number, matrix_rank, bezier/bspline/loess/griddata/rbf interpolation, implicit_euler/rk4 ODE steps + TS dispatch
- Geometry (4 Rust): delaunayTriangulation (Bowyer-Watson), voronoiDiagram, kdTree build+nearest + TS dispatch with threshold=32
- SIMD array arithmetic (29 Rust): simd_add/sub/mul/div/abs/sqrt/exp/log/sin/cos arrays, sum/mean/min/max/variance/std/dot/norm/distance stats, polygon_area/manhattan/chebyshev/minkowski distances, trig arrays
- Interpolation + distributions (11 Rust): linear/cubic_spline/pchip/lagrange/poly_fit interpolation, normal_pdf/cdf, binomial/poisson/gamma PMFs

#### 190 New Functions — mathjs v15.4–15.6 Parity (Item 1 complete)
- Algebra (36): polyval, polyadd, polymul, polyder, polynomialGCD/LCM/Quotient/Remainder, degree, discriminant, differences, expand, factor, collect, substitute, variables, cancel, together, apart, trigExpand/Reduce, trigToExp, expToTrig, tangentLine, resultant, + 12 more
- Symbolic CAS (28): integrate, limit, taylor, solve, laplace/inverseLaplace, fourierSeries, zTransform, gradientSymbolic, jacobian, laplacian, divergence, curl, groebnerBasis, piecewise, odeGeneral, + 13 more
- Graph Theory (8): adjacencyMatrix, shortestPath, minimumSpanningTree, connectedComponents, stronglyConnectedComponents, topologicalSort, isConnected, graphDistance
- Number Theory (15): prime, nextPrime, primePi, primeFactors, divisors, eulerPhi, divisorSigma, carmichaelLambda, moebiusMu, jacobiSymbol, chineseRemainder, lucasL, partitions, harmonicNumber, integerDigits
- Distribution Objects (12): normalDist, betaDist, binomialDist, chiSquaredDist, exponentialDist, fDist, gammaDist, logNormalDist, poissonDist, tDist, uniformDist, weibullDist — each with .pdf/.cdf/.quantile/.mean/.variance/.sample
- Statistical Tests (7): studentTTest, chiSquareTest, anova, kolmogorovSmirnovTest, mannWhitneyTest, shapiroWilkTest, principalComponentAnalysis
- Numerical Methods (34): findRoot, minimize/maximize, linsolve, leastSquares, nintegrate, curvefit, expfit/logfit/powerfit, bezierCurve, bspline, loess, solveODESystem, stiffODESolver, solveBVP, cond, rank, + 18 more
- Signal Processing (19): dct/idct, dst/idst, dwt, fft2d, fourier/invFourier, hilbertTransform, spectrogram, periodogram, lowpass/highpass/bandpassFilter, resample, medfilt, windowFunction, convolve, correlate
- Extended Geometry (11): area, centroid, coordinateTransform, polygonPerimeter, manhattanDistance, chebyshevDistance, minkowskiDistance, delaunayTriangulation, voronoiDiagram, kdTree, nearestNeighbor
- Extended Special (20): besselI/J/K/Y (general order), betainc, gammaincp, ellipticE/K, chebyshevT, hermiteH, laguerreL, legendreP, lambertW, erfi, cosIntegral, sinIntegral, logIntegral, expIntegralEi, fresnelC/S
- 557 new tests, 36+ embedded doc files

#### Rust WASM Migration
- 192 AS-compatible wrapper functions added to Rust WASM crate (`wasm-rust/crates/mathts-wasm/src/compat/`):
  - `scalar.rs`: 42 scalar ops (add_f64, sin_f64, sqrt_f64, etc.)
  - `array.rs`: 36 array ops (array_add, array_dot, array_norm, etc.)
  - `complex.rs`: 75 complex ops (complex_add, complex_sin, complex_array_fft, etc.)
  - `matrix.rs`: 39 matrix ops (matrix_multiply, matrix_transpose, matrix_trace, etc.)
- Rust WASM binary now exports 1,017 functions (was 741) — full AS parity
- BackendManager already prefers Rust WASM for heavy ops (FFT, eig, SVD)
- Build script: `wasm-rust/scripts/build-for-mathts.sh`
- WASM backend comparison benchmark (`tests/benchmark/wasm-comparison.test.ts`)

#### New Math Functions (60 — beyond mathjs)
- Special functions (8): erfc, beta, gammainc (incomplete gamma), digamma, besselJ0, besselJ1, besselY0, besselY1
- Probability distributions (10): normalPDF, normalCDF, exponentialPDF, exponentialCDF, poissonPMF, binomialPMF, geometricPMF, bernoulliPMF, entropy, jsDivergence
- Numerical integration (4): trapz, simpson, gaussQuad (Gauss-Legendre), romberg (adaptive)
- Interpolation (6): linearInterp, lagrangeInterp, cubicSpline, hermiteInterp, pchipInterp, polyFit
- Extended combinatorics (6): fibonacci (fast doubling), lucas, doubleFactorial, risingFactorial, fallingFactorial, subfactorial
- Geometry (18): angle2D/3D, cross3D, dot3D, triangleArea, polygonArea, convexHull (Andrew's monotone chain), pointInPolygon (ray casting), rotateVector2D/3D (Rodrigues), reflectVector, projectVector, distance2D/3D/ND, distancePointToLine2D, intersectLines2D, intersectSegments2D
- Signal processing (4): crossCorrelation, autoCorrelation, groupDelay, unwrapPhase
- Statistics selection (4): quickSelect (Hoare's O(n)), medianSelect, minSelect, maxSelect
- 56 embedded doc files for all new functions
- 260 new tests covering all functions against known reference values

#### Core Types & Type System
- 22 math methods on BigNumber: trig (sin, cos, tan, asin, acos, atan), hyperbolic (sinh, cosh, tanh, asinh, acosh, atanh), transcendental (exp, ln, log10, log2, cbrt, expm1), other (mod, log1p, atan2, hypot) — all pure BigNumber arithmetic with Taylor series
- Instance `compare()` method on BigNumber and Fraction (delegates to `compareTo()`)
- Type compatibility bridge (`registerNativeTypes()`) — adds `isComplex`, `isFraction`, `isBigNumber` duck-typing markers to native type prototypes
- Typed-function bridge (`initTypeBridge()`) enabling synced mathjs factories to recognize native MathTS types
- 6 inverse trig methods on AssemblyScript Complex class (asin, acos, atan, asinh, acosh, atanh)

#### Factory Activation System
- Factory activation infrastructure: shared scope (`functions/src/factories/scope.ts`), barrel export (`functions/src/factories/index.ts`)
- 242/273 mathjs factories activated across 18 tiers (89%):
  - Tier 1 (69): leaf factories — abs, sin, cos, sqrt, erf, combinations, etc.
  - Tier 2 (13): inter-factory deps — divideScalar, dot, mode, isZero, bin/hex/oct, etc.
  - Tier 3 (14): matrix factories — transpose, identity, zeros, ones, diag, det, trace, kron, etc.
  - Tiers 4-9 (73): equal, compare, larger, smaller, gcd, lcm, mod, pow, ceil, floor, inv, pinv, qr, concat, subset, range, sort, factorial, gamma, permutations, bellNumbers, stirlingS2
  - Tiers 10-18 (67): subtract, divide, simplify, derivative, rationalize, eigs, fft/ifft, mean/median/variance/std, all set operations, solveODE, Chain/Unit, sqrtm, norm, cross, diff
- Remaining 31 factories are infrastructure types already provided by @danielsimonjr/mathts-core
- Expression node constructors (all 16 types) injected into factory scope for full AST support
- Index and Range stub types registered in typed-function for subset/range factory activation

#### Matrix & WASM
- Matrix compatibility bridge (`MathJSDenseMatrix`) — adapts native DenseMatrix to mathjs `._data`/`._size`/`.storage()` interface
- Real SparseMatrix bridge with CSC (Compressed Sparse Column) storage — `_values`, `_index`, `_ptr` with get/set, map, forEach, resize, diagonal, row swap
- WASM-accelerated FFT (`matrix/src/backends/wasm/fft-wasm.ts`) — Cooley-Tukey radix-2 with Rust WASM acceleration path, JS fallback, spectral analysis utilities
- WASM-accelerated eigendecomposition (`matrix/src/operations/eig-wasm.ts`) — Rust WASM Jacobi for symmetric matrices, JS QR fallback
- WASM-accelerated SVD (`matrix/src/operations/svd-wasm.ts`) — derives from eigendecomposition for symmetric matrices, Golub-Reinsch JS fallback
- Rust WASM backend integration: `RustWasmLoader` singleton with bump allocator, `RustWASMBackend` implementing MatrixBackend, BackendManager routing heavy ops (FFT, eig, SVD) to Rust WASM
- Parallel FFT (`parallel/src/operations/fft.ts`) — threshold-based parallel dispatch, auto-padding, parallel convolution
- Parallel eigendecomposition (`parallel/src/operations/eig.ts`) — inlined QR algorithm (avoids circular deps), ParallelResult wrapper

#### Expression & Evaluation
- Expression compiler (`expression/src/compiler/compile.ts`) — tree-walking AST interpreter handling all 16 node types
- Expression evaluator (`expression/src/evaluator/evaluate.ts`) — `createEvaluate()` factory for `evaluate(expr, scope)` API
- `evaluate()` function wired to activated factory scope — `evaluate('sin(pi/2)')` works end-to-end
- `parse()` bootstrapped from expression node factories through dependency-ordered scope injection
- `compileExpr()` for reusable compiled expressions
- Workbook `executeCode()` implementation using Function constructor with scope injection

#### typed-function & workerpool Improvements
- typed-function: Symbol-based type identification (`TYPED_FUNCTION_TYPE`) — survives esbuild/minification
- typed-function: Safe conversions (`createSafeConversion`) — prevents "cannot invoke without new" errors
- typed-function: Robust multi-strategy type tests (`createRobustTypeTest`) — symbol → property → prototype fallback
- workerpool: SharedArrayBuffer helpers and Transferable support for zero-copy transfer
- workerpool: Eager worker initialization (`warmup()`) with `pool.ready` promise
- workerpool: Enhanced metrics (`enhancedStats()` with p95, throughput, workerUtilization)

#### Build & Publishing
- npm publishing setup — all 10 packages have `publishConfig`, `files`, `repository`
- Production build optimization (`build:prod`) — minified + tree-shaken bundles, 57% size reduction (1524 KB → 662 KB)
- Package scope rename: `@mathts/*` → `@danielsimonjr/mathts-*` for npm publishing under personal scope
- Root `release` script via changesets

#### Testing & Documentation
- Performance regression test suite (`tests/benchmark/performance.test.ts`) — 23 benchmarks covering Complex, BigNumber, Fraction, DenseMatrix, typed dispatch, factory functions
- Parallel operation benchmarks (`parallel/tests/benchmark.test.ts`) — 18 tests covering elementwise, reduce, matmul
- `vitest.config.ts` added for functions, parallel, workbook, packages/typed-function, packages/workerpool
- `@types/node` added to all 7 workspace package devDependencies
- 5 synced mathjs files: constants.ts, factoriesAny.ts, factoriesNumber.ts, defaultInstance.ts, shared/types.ts
- Codebase inventory tooling (tools/codebase-inventory.json, tools/build-mathts-inventory.py, tools/scan_missing.py, tools/inventory.py)
- Full codebase inventory reports (docs/inventory/00-05)
- Integration plan and priority status tracker
- Architecture docs updated (ARCHITECTURE.md, API.md, DATAFLOW.md, OVERVIEW.md)
- Per-package dependency graphs regenerated for all 9 packages (+ new: expression, assembly)
- User-facing documentation modeled after mathjs:
  - `docs/datatypes/` (7 files): numbers, complex, fractions, bignumbers, matrices, bigints
  - `docs/expressions/` (6 files): syntax, parsing, algebra, security, expression trees
  - `docs/core/` (4 files): configuration, extension, serialization
  - `docs/reference/` (4 files): classes, constants, functions
- README.md updated with v0.1.2 capabilities: evaluate(), 242 factories, dual WASM, bundle sizes

### Changed
- Synced mathjs factory code uses correct import paths (./function/ prefix stripped, depth-agnostic ../ reduction)
- functions/src/typed: renamed .neg() → .negate(), .reciprocal() → .inverse(), .div() → .divide() to match core type APIs
- factoriesAny.ts/factoriesNumber.ts: stripped 287 broken ./function/ import prefixes
- expression/ package: build enabled (was echo-skip), tsconfig added, shared utils copied, 60+ import paths fixed
- assembly/ WASM: prefixed 114 bare math calls with Math., fixed abort path, fixed complex_pow(→powReal)
- matrix/WASMBackend: fixed SIMD method names (addSIMD→simdAddF64, etc.)
- parallel/tsconfig: workerpool type stub replaces raw .ts source resolution
- matrix/tsconfig, compat/tsconfig: added workerpool path override

### Fixed
- besselI_wasm: sign correction `(-1)^n` for negative x with odd order n
- erfc Rust WASM: replaced `1-erf(x)` with direct Abramowitz & Stegun computation (catastrophic cancellation for large x)
- standardNormalCDF: divide x by √2 before erf (was computing Φ(x√2) instead of Φ(x))
- Delaunay in_circumcircle: orientation-independent determinant test (was assuming CCW winding, Edge::new destroys winding order)
- special.ts WASM dispatch: disabled getRustWasm() — was using `.exports` (doesn't exist on RustWasmLoader) and `require()` in ESM package
- next_power_of_2(0): guard against usize underflow in signal processing WASM
- exponential() Rust WASM: guard against lambda≤0 division by zero
- partialDerivative export collision: renamed algebra.ts version to symbolicPartialDerivative
- curvefit LM convergence: compute cost change before updating prevCost
- PCA explained variance: uses trace(cov) instead of sum of extracted eigenvalues when k < p
- factor/collect: normalize subtraction before splitting on +
- binomialDist PDF: handle degenerate p=0 and p=1 (was NaN from 0*log(0))
- adjacencyMatrix docstring: fixed example matrix
- BigNumber.exp() overflow: `2**k` → `BigNumber.fromNumber(2).pow(k)` for large inputs
- WASMBackend SIMD argument order: swapped resultPtr/length in 7 operations (add, subtract, mul, scale, abs, negate)
- WASMBackend divideElementwise: was calling multiply — now delegates to JS backend
- WASMBackend QR decomposition: was reading R from unwritten buffer — now reads from in-place aAlloc
- eig-wasm memory leak: added try/finally to free WASM allocations in eigWasm and spectralRadiusWasm
- parallelIFFT: removed wasteful forward FFT call, reports honest metadata
- SparseMatrix _swapRows: splice-insert at sorted position instead of overwriting index (maintains CSC invariant)
- factoryScope.add/multiply: upgraded from scalar stubs to full typed implementations after tier 12
- workerpool canUseSharedMemory(): added crossOriginIsolated check for browser environments
- workerpool _recordExecution(): single performance.now() snapshot prevents timestamp inconsistency
- typed-function dep in functions/package.json: npm registry → github fork
- turbo.json test tasks: `"dependsOn": ["build"]` → `["^build"]` for correct upstream ordering
- Package.json consistency: workbook directory path, assembly author/URL, compat author/URL/dev deps
- Tests using BigNumber private constructor → public fromNumber/parse
- Removed duplicate factoryScope injections (map, conj)
- All 10 packages now build (was 9/10 — assembly WASM was broken)
- All 14 typecheck tasks now pass (was 9/14 — parallel, matrix, compat, expression, functions failed)
- assembly/ WASM build: 64 errors → 0 (Math. prefix, abort path, missing Complex methods)
- parallel/ typecheck: workerpool raw .ts source resolution → type stub
- expression/ typecheck: removed unnecessary embeddedDocs exclusion
- functions/ typecheck: re-enabled (was echo-skip), fixed 35 type errors
- workbook executor: executeCode() implemented (was throwing "not yet implemented")
- ParallelMatrix test: added missing beforeAll/afterAll vitest imports

## [0.1.0] - 2026-02-06

### Added
- Initial project structure with monorepo setup (npm workspaces + Turborepo)
- @danielsimonjr/mathts-core: Complex, Fraction, BigNumber types, TypeRegistry, factory system
- @danielsimonjr/mathts-matrix: DenseMatrix, SparseMatrix, JS/WASM/GPU backends, BackendManager
- @danielsimonjr/mathts-functions: typed arithmetic, trigonometry, statistics, signal processing
- @danielsimonjr/mathts-parallel: ComputePool, WebWorker parallelization, threshold strategies
- @danielsimonjr/mathts-compat: mathjs-compatible `create(all)` API with 54 shim functions
- @danielsimonjr/mathts-workbook: .mtsw notebook runtime with dependency graph and reactive execution
- @danielsimonjr/mathts-wasm: AssemblyScript WASM operations (scalar, array, complex, matrix)
- @danielsimonjr/mathts-typed-function: forked type dispatch system
- @danielsimonjr/mathts-workerpool: forked worker pool management
- TypeScript configuration with project references and strict mode
- GitHub Actions CI/CD workflows
- Comprehensive test suite with 1,342 passing tests across 51 files
- Integration tests for cross-package operations
- API documentation for all packages (docs/api/)
- Migration guide from mathjs (docs/migration/)
- Example projects (examples/)
- Getting Started and Advanced Usage guides

[0.1.2]: https://github.com/danielsimonjr/mathts/compare/v0.1.0...v0.1.2
[0.1.0]: https://github.com/danielsimonjr/mathts/releases/tag/v0.1.0
