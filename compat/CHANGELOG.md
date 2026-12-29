# @danielsimonjr/mathts-compat

## 0.8.7

### Patch Changes

- 212add0: Pass the compatibility instance's typed dispatcher and loader directly to `importFactory`. TypeScript now checks both arguments without the previous `as never` casts (#3171).
- Updated dependencies [382ed92]
  - @danielsimonjr/mathts-core@0.33.3
  - @danielsimonjr/mathts-functions@0.94.2

## 0.8.6

### Patch Changes

- Updated dependencies [cf88ea3]
  - @danielsimonjr/mathts-parallel@0.15.0
  - @danielsimonjr/mathts-functions@0.94.1
  - @danielsimonjr/mathts-geometry@0.3.1
  - @danielsimonjr/mathts-matrix@0.16.3
  - @danielsimonjr/mathts-statistics@0.9.1

## 0.8.5

### Patch Changes

- Updated dependencies [f1895d0]
  - @danielsimonjr/mathts-functions@0.94.0

## 0.8.4

### Patch Changes

- Updated dependencies [0e243a8]
- Updated dependencies [0513456]
- Updated dependencies [ee84e28]
- Updated dependencies [cf03d7a]
- Updated dependencies [ee84e28]
- Updated dependencies [cf03d7a]
- Updated dependencies [ee84e28]
- Updated dependencies [245220b]
- Updated dependencies [cb88b95]
- Updated dependencies [83cd12b]
- Updated dependencies [bce1602]
- Updated dependencies [ee84e28]
- Updated dependencies [ee84e28]
- Updated dependencies [0513456]
- Updated dependencies [dff26e9]
- Updated dependencies [c76e912]
  - @danielsimonjr/mathts-functions@0.93.0
  - @danielsimonjr/mathts-core@0.33.2
  - @danielsimonjr/mathts-matrix@0.16.2
  - @danielsimonjr/mathts-parallel@0.14.2
  - @danielsimonjr/mathts-statistics@0.9.0

## 0.8.3

### Patch Changes

- 2a004fc: Bound concat, kron, and dense tensor constructors by the existing allocation cap.
- e568224: Read long digit strings in the compatibility Complex constructor in linear time.
- a962527: Keep the named compatibility evaluate, compile, and parser config read-only, matching MathJS.
- 6b248ff: When an expression reads a promise from the scope, or calls a function that returns one, the evaluator observes a rejection. A caller that ignores the result no longer ends the process. A caller that awaits the same promise still receives the rejection or the fulfilled value.
- d4b43d5: Compute large binomial coefficients with a split product, and run the compatibility decimal loop on native decimals so combinations and multinomial stay practical at the existing loop cap.
- Updated dependencies [dc30724]
- Updated dependencies [0f4f8ba]
- Updated dependencies [ddceace]
- Updated dependencies [412a217]
- Updated dependencies [6818948]
- Updated dependencies [ebbc3bb]
- Updated dependencies [67906e4]
- Updated dependencies [4eb63b5]
- Updated dependencies [f9c36c7]
- Updated dependencies [2a004fc]
- Updated dependencies [fa9883a]
- Updated dependencies [6b248ff]
- Updated dependencies [0e77453]
- Updated dependencies [127063e]
- Updated dependencies [dc30724]
- Updated dependencies [d4b43d5]
  - @danielsimonjr/mathts-functions@0.92.2
  - @danielsimonjr/mathts-matrix@0.16.1
  - @danielsimonjr/mathts-numbers@0.4.1
  - @danielsimonjr/mathts-statistics@0.8.1
  - @danielsimonjr/mathts-parallel@0.14.1
  - @danielsimonjr/mathts-core@0.33.1
  - @danielsimonjr/mathts-expression@0.16.1

## 0.8.2

### Patch Changes

- 7e29a12: Extend special functions to complex and extended domains (Faddeeva `wofz`, complex `erf`/`erfc`/`erfi`/`erfcx`/`dawson`, complex/scaled Bessel and Airy families, negative-`m` and complex elliptic integrals, complete `ellipticPi`, complex Lambert W and Fresnel, analytic continuation for `hyp0f1`/`hyp1f1`/`hyp2f1`/`pFq`/`polylog`/`lerchPhi`, arbitrary-order Kelvin/Mathieu/parabolic-cylinder/spheroidal/Legendre families, SciPy aliases, ND weighted `logsumexp`, `bernoulliNumbers`, `combinations` options, and CAS special-function rules) (#1627).
- 7e29a12: Expand unit systems, unit registry breadth, CODATA 2022 `physical_constants`, Wolfram quantity/uncertainty APIs, currency/inflation helpers, unitary matrix operations, unit-aware plot axes, symbolic `rewrite`, and Pythagorean trig simplification (#1709).
- 7b7ae0e: Remove the `fraction.js` runtime dependency from `@danielsimonjr/mathts-functions` by using an internal self-contained fraction parser (`parseFractionInput`), and move `fraction.js` to `@danielsimonjr/mathts-compat` `devDependencies` where `tsdown` bundles it for mathjs 15.3.0 parity (DR-4, Refs #1804).
- 3daae79: Vendor `@danielsimonjr/typed-function@5.0.0-alpha.4` (MIT) into `@danielsimonjr/mathts-typed-function` and remove the external `typed-function` npm alias from all workspace manifests (DR-9).
- 9956377: NumPy reductions along axes (#1609). `sum`, `prod`, `mean`, `median`, `max`, `min`, `std`, `variance`, `ptp` and the `nan*` reductions accept `axis`, `keepdims`, `where`, `initial`, `dtype` and `out` where NumPy does; `sum` also accepts the MATLAB flags `'omitnan'`, `'all'`, `'native'` and `'double'`. `cumsum` and `cumprod` accept `axis`, `dtype` and `includeInitial`, and `weightedMean` accepts `axis`, `keepdims` and `returned`. New functions: `argmax`, `argmin`, `nanargmax`, `nanargmin`, `countNonzero`, `nanmax`, `nanmin`, `nansum`, `nanprod`, `nancumsum`, `nancumprod`, `cumulativeSum`, `cumulativeProd`, `percentile`, `nanpercentile`, `nanquantile`, `amax` and `amin`.
- 9956377: Mathcad worksheets: `parse(text, { worksheet: true })`, `createWorksheet` and `worksheet()`, numeric and symbolic operators, feet-inch, DMS and clock formats, CSV/PRN text and tables with units. A unit name now wins over the scipy constant of the same name in `evaluate`, `5 min` and `1 degree` are units although functions have these names, `2 dBm` is a level of 2 dBm, and compat reads these names as mathjs does (#1711).
- Updated dependencies [903097d]
- Updated dependencies [f037dfb]
- Updated dependencies [b6c1673]
- Updated dependencies [134ff20]
- Updated dependencies [903097d]
- Updated dependencies [134ff20]
- Updated dependencies [3ba73ff]
- Updated dependencies [9956377]
- Updated dependencies [7e29a12]
- Updated dependencies [f1eaf4b]
- Updated dependencies [7e29a12]
- Updated dependencies [7655496]
- Updated dependencies [99382a8]
- Updated dependencies [903097d]
- Updated dependencies [829878a]
- Updated dependencies [b6c1673]
- Updated dependencies [829878a]
- Updated dependencies [7655496]
- Updated dependencies [7e29a12]
- Updated dependencies [7e29a12]
- Updated dependencies [9956377]
- Updated dependencies [7655496]
- Updated dependencies [2c578bc]
- Updated dependencies [9956377]
- Updated dependencies [8086028]
- Updated dependencies [a18eac6]
- Updated dependencies [1bf890c]
- Updated dependencies [7655496]
- Updated dependencies [8086028]
- Updated dependencies [7d585e7]
- Updated dependencies [b6c1673]
- Updated dependencies [829878a]
- Updated dependencies [903097d]
- Updated dependencies [8086028]
- Updated dependencies [b6c1673]
- Updated dependencies [903097d]
- Updated dependencies [7e29a12]
- Updated dependencies [8cfdc7a]
- Updated dependencies [e4f4f4e]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [b6c1673]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [8086028]
- Updated dependencies [903097d]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [903097d]
- Updated dependencies [3daae79]
- Updated dependencies [134ff20]
- Updated dependencies [903097d]
- Updated dependencies [1ad14ff]
- Updated dependencies [903097d]
- Updated dependencies [0e06193]
- Updated dependencies [134ff20]
- Updated dependencies [9956377]
- Updated dependencies [8cfdc7a]
- Updated dependencies [0280667]
- Updated dependencies [a18eac6]
- Updated dependencies [9956377]
- Updated dependencies [903097d]
- Updated dependencies [8cfdc7a]
- Updated dependencies [134ff20]
- Updated dependencies [829878a]
- Updated dependencies [9956377]
- Updated dependencies [b8a116c]
- Updated dependencies [134ff20]
- Updated dependencies [7b7ae0e]
- Updated dependencies [7e29a12]
- Updated dependencies [7655496]
- Updated dependencies [134ff20]
- Updated dependencies [829878a]
- Updated dependencies [9956377]
- Updated dependencies [23e73b6]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [8086028]
- Updated dependencies [a7b03ba]
- Updated dependencies [9956377]
- Updated dependencies [7e29a12]
- Updated dependencies [8cfdc7a]
- Updated dependencies [829878a]
- Updated dependencies [b6c1673]
- Updated dependencies [134ff20]
- Updated dependencies [a18eac6]
- Updated dependencies [7e29a12]
- Updated dependencies [3daae79]
- Updated dependencies [8334a0a]
- Updated dependencies [5dd9362]
- Updated dependencies [134ff20]
- Updated dependencies [a18eac6]
- Updated dependencies [829878a]
- Updated dependencies [7655496]
- Updated dependencies [8086028]
- Updated dependencies [7d585e7]
- Updated dependencies [cd764a6]
- Updated dependencies [7655496]
- Updated dependencies [829878a]
- Updated dependencies [134ff20]
- Updated dependencies [134ff20]
- Updated dependencies [a18eac6]
- Updated dependencies [829878a]
- Updated dependencies [134ff20]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [9956377]
- Updated dependencies [b6c1673]
- Updated dependencies [134ff20]
- Updated dependencies [be5af3d]
- Updated dependencies [134ff20]
- Updated dependencies [8086028]
- Updated dependencies [8086028]
- Updated dependencies [8086028]
- Updated dependencies [cf3396a]
- Updated dependencies [9956377]
- Updated dependencies [9956377]
- Updated dependencies [b6c1673]
- Updated dependencies [9956377]
- Updated dependencies [7d585e7]
- Updated dependencies [134ff20]
- Updated dependencies [7655496]
- Updated dependencies [9956377]
- Updated dependencies [903097d]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [8cfdc7a]
  - @danielsimonjr/mathts-functions@0.92.0
  - @danielsimonjr/mathts-statistics@0.8.0
  - @danielsimonjr/mathts-expression@0.16.0
  - @danielsimonjr/mathts-matrix@0.16.0
  - @danielsimonjr/mathts-core@0.33.0
  - @danielsimonjr/mathts-geometry@0.3.0
  - @danielsimonjr/mathts-parallel@0.14.0
  - @danielsimonjr/mathts-numbers@0.4.0

## 0.8.1

### Patch Changes

- Updated dependencies [d45bbbe]
- Updated dependencies [168eddb]
- Updated dependencies [9bada1e]
- Updated dependencies [c1d3ed6]
- Updated dependencies [8a94522]
- Updated dependencies [364c1c4]
- Updated dependencies [525734a]
- Updated dependencies [6eac9f6]
- Updated dependencies [be27f48]
- Updated dependencies [c67bc98]
- Updated dependencies [74fbe05]
- Updated dependencies [7097e36]
- Updated dependencies [c833fdf]
- Updated dependencies [ba6718d]
- Updated dependencies [50d2ca4]
  - @danielsimonjr/mathts-functions@0.91.0
  - @danielsimonjr/mathts-statistics@0.7.0
  - @danielsimonjr/mathts-matrix@0.15.0
  - @danielsimonjr/mathts-core@0.32.0
  - @danielsimonjr/mathts-geometry@0.2.1
  - @danielsimonjr/mathts-parallel@0.13.0
  - @danielsimonjr/mathts-expression@0.15.1
  - @danielsimonjr/mathts-numbers@0.3.1

## 0.8.0

### Minor Changes

- 79f310c: compat: the arithmetic and bitwise functions dispatch as in mathjs 15.3.0 (#1787), on a `create(all)` instance and as named exports. They are built from the mathjs factories with the classes of the instance and the signature tables of mathjs, so every operand combination returns the value and the type, or throws the error, that mathjs does; the named exports are the functions of the default instance, as in mathjs (`mod(8, fraction(3))` is a Fraction and `mod(true, bignumber(3))` a BigNumber, #1848). Dispatch errors of every compat function list the expected types in the mathjs order, name the `identifier` and `Chain` types and carry the typed-function `data`, at one boundary that `distance` and `intersect` now share. BigNumber results keep their last digits on an instance with a config, and the Complex class has the complex.js arithmetic.
  
  Breaking (#1853): `create` takes the inputs that mathjs 15.3.0 `create` takes. `create()` and an input without a factory (`{}`, `[]`, `null`) give the bare mathjs instance instead of the complete one, an input that holds anything but a factory (another instance, `{ ...all, foo: 1 }`, `{ precision: 20 }`) throws `TypeError: Factory, Object, or Array expected`, and `create` of an instance takes its first argument as the config and ignores a second one. A native `DenseMatrix` or `SparseMatrix` passed to the 45 functions becomes the compat matrix of the same data and takes the mathjs signature. The named `mad` and the arithmetic members of `shims` are the functions of the default instance; the `createCompatPow` export is removed. The functions package adds the `createFactoryInstance` member to its internal compat bridge.
- 6161427: Compat `version` reports the emulated mathjs version (#1581): `version` is `"15.3.0"` on the compat instance, the named export, and the expression scope, and a `compatVersion` named export carries the compat package version; `help('version')` and other doc examples evaluate through the instance evaluator.
  
  Native expression compile looks up scope with `has` then `get`, so an explicit `undefined` binding is not treated as a missing symbol (`evaluate('pi', { pi: undefined })` returns `undefined`). BREAKING: code reading the compat package version from `math.version` must read `compatVersion`.
- 2355d55: Compat `create(all)` binds the mathjs-shaped factories (#1550, #1583, #1587, #1588). Complex `variance`/`std` on the compat instance follow mathjs `diff * diff`; native `functions` statistics stay NumPy-correct. Fraction and Complex `ceil`/`floor` honor the digit-count argument.
- c6d0432: Match the mathjs 15.3.0 behavior changes and pin the compat parity oracle at mathjs 15.3.0.
  
  Updated `multinomial` (varargs, zeros, 2-D Dimension mismatch throw), `catalan(bigint)` (exact bigint), sparse element-wise ops (`dotPow`/`dotDivide`/`divide` evaluate implicit zeros), and `bigintToNumber` safe-integer range checks. BREAKING: out-of-range bigint-to-number conversions and 2-D `multinomial` inputs now throw; sparse `dotPow`/`dotDivide`/`divide` with non-zero image of 0 return `DenseMatrix`. The compat parity oracle is mathjs 15.3.0 (#1574): the pin, the regenerated parity names, the scheduled mathjs-oracle workflow, and the full-instance differential harness in `compat/tests/parity/`.
- ff586ee: Typed-package surface exports and decisions (#1567–#1571): `core` exports canonical error classes and lowercase constant aliases; `functions` exports matrix helpers, `ArgumentsError`, and 63 `create*` factory aliases; `expression` exports `docs`, `ResultSet`, Node classes, and `Parser`. Compat adapters restore mathjs 15.3.0 broadcast errors, block `evaluate` `ResultSet` shapes, shared `DimensionError`, and the embedded-docs map. Native typed arithmetic is unchanged (`RangeError` on mismatched vectors). Expression `ResultSet`/parse identity fixes are native **good idea** changes for `instanceof` parity.
- f151e6a: Compat `create(all)` matches mathjs **15.3.0** expression behavior by default (#1549, #1556, #1562, #1576, #1580): assignment, in-expression `help` / `config` / `parse` / `evaluate` / `compile` / `parser`, and `ResultSet` block results. Pass `{ safe: true }` on compat `evaluate` / `compile` / `parser` to opt back into the MathTS sandbox. Native `@danielsimonjr/mathts-expression` and `evaluate` from `@danielsimonjr/mathts-functions` stay safe by default (`{ unsafe: true }` opt-out); block statements keep native return semantics (ResultSet is enabled only when `compatBlockResultSet` is in the math scope). Expression assignment compilation fixes index/property scope-binding bugs (security). `createInstanceEvaluator` accepts optional compat-only unsafe-scope bindings without changing default native evaluate. Native bug (#1551): `isPositive` / `isNegative` / `fix` on Fraction now call `isPositive()` / `isNegative()` instead of reading undefined fraction.js `.s` / `.n` fields. Compat `isValuelessUnit('d')` uses an instance-local constructor (`wrapCompatUnitConstructor` in `compat/src/mathjs-unit.ts`) and does not patch the shared core `Unit` class (#1557). G14 PR #1730 owns `Unit.UNITS` / `wrapCompatUnitClass`; this PR owns the constructor wrapper until that lands.
- 59a9656: Expose the mathjs factories through compat's `all` bundle for custom instances.
  Export `num`, `den`, `compile`, and the mathjs type predicates from the functions package.
  Use mathjs scalar signatures for trigonometric, exponential, and counting functions across named imports and instance expressions. Parsed nodes use the instance’s expression bindings. Compat also matches mathjs Unicode tokenization and complex square roots on the real axis.
  Compatibility units now normalize and format readings using the mathjs order of floating-point operations. Native MathTS units retain exact conversion scales.
  Each full compatibility instance keeps its own custom unit definitions for conversion, expressions, and JSON restoration.
  Compatibility combinations follow mathjs floating-point rounding for safe integer inputs. Compatibility xgcd uses mathjs coefficient arithmetic and the configured matrix output.
  Decimal combinations round each multiplication and division at the configured precision. Combinations with replacement use the mathjs range products for number inputs.
  BigNumber exponential and precision formatting now round the significand before choosing notation and account for carries into the next exponent.

### Patch Changes

- 3dddd00: Match MathJS direct and selected LU and upper triangular solver behavior on singular systems.
- 60f2951: Match terminating BigNumber arithmetic with one deleted single-word coefficient.
- 5d364d8: Apply public FibonacciHeap and Spa compatibility descriptors to direct and selected factories.
- 2bcf965: Relational compares and statistics parity with mathjs 15.3.0, and live config tolerance (#1788, #1844).
  
  functions: `equal`, `unequal`, `larger`, `largerEq`, `smaller`, `smallerEq`, `compare`, `equalScalar` and `deepEqual` read `relTol` / `absTol` from the active config (`config()` and a `runWithConfig` overlay) on every call. Two numbers or two BigNumbers that are equal within the tolerance now compare as equal in all of them (`larger(1 + 1e-13, 1)` is `false`, `compare(1 + 1e-13, 1)` is `0`). The `compareNatural` factory orders bigints; `mapSlices` of a one-dimensional matrix returns a scalar callback result as it is.
  
  compat: the relational functions and `min`, `max`, `sum`, `prod`, `mean`, `median`, `mode`, `mad`, `variance`, `std`, `cumsum`, `quantileSeq`, `corr` of a `create(all)` instance give the results and the errors of mathjs 15.3.0.
  
  expression: `std(A, dim, normalization)` and `variance(A, dim, normalization)` read the dimension as one-based, like every other form (it was zero-based when a normalization followed).
- 636571e: Fraction `format`, `string`, `print`, and Fraction-config `parse().toString()` match mathjs 15.3.0 (#1579, #1586). BREAKING: `format(fraction(2))` is `"2/1"`, `string(fraction(1,3))` is `"0.(3)"`, and Fraction-config `parse('1/3 + 1/4').toString()` is `"1/1 / 3/1 + 1/1 / 4/1"` on the compat instance only; native MathTS packages are unchanged.
- 0705fb7: Preserve the result type of finite differences on number arrays and matrices.
- 5f032a4: Compat `pinv`, `bernoulli`, `unaryPlus`, and `compare` match mathjs 15.3.0 result types (#1554): `pinv` keeps BigNumber / Fraction / Complex scalars and follows the mathjs rank-factorization for numeric matrices (a singular 1×2 matrix throws `Cannot calculate inverse, determinant is zero`), `bernoulli` returns the exact Fraction for Fraction/bigint indexes and a BigNumber for BigNumber indexes through the full mathjs recurrence, `compare` rejects Complex ordering and mixed BigNumber / Fraction pairs with the mathjs errors, and `unaryPlus` rejects a non-numeric string like mathjs. Compat-only adapters; native `functions` / `matrix` packages are unchanged.
- 3774cae: compat: `gcd`, `lcm` and `invmod` dispatch as mathjs 15.3.0 does, on `create(all)` and as named exports. A bigint converts to a number first (`gcd(12n, 8n)` is `4`, not a Fraction or a bigint; a bigint outside the safe-integer range is a `TypeError`), Fraction does not mix with BigNumber (`TypeError`, also for `xgcd` and `invmod` with a Fraction), and the "Too few arguments" / "Unexpected type" messages list the types in the mathjs order. `DenseMatrix.map` / `forEach` no longer rewrite every callback error as `TypeError: Function map cannot apply callback arguments ...`: as in mathjs, only a typed-function callback is wrapped, and the error of a plain callback (and so of `gcd(matrix, 2.5)`, `bitAnd(matrix, 1.5)`, ...) passes unchanged. The mathjs v15.3.0 mocha oracle under `compat/scripts/` redirects every mathjs `src/` import of the pinned tests to the built compat and refuses any other one, so no mathjs module runs in place of compat.
  
  functions: the callback error of `map` / `filter` / `forEach` reads "Function map cannot apply callback arguments ..." (it read "AnyFunction map ..."). The native `gcd`, `lcm`, `xgcd` and `invmod` are unchanged; `factory_compatBridge` gains the mathjs-dispatch `gcd`, `lcm` and `invmod` that compat uses.
- 1620594: Share native statistics kernels and delegate MathJS ordered reductions and partition selection to the statistics package.
- 69921e3: Keep explicit infinity and NaN terms in native BigNumber sums under custom exponent bounds.
- a909517: Infer callback parameter types for map, filter, and forEach on numeric vectors.
- 9e487ad: Match BigNumber arithmetic when an intact finite receiver operates on a right BigNumber with one missing leading coefficient.
- 20ccbf2: `MathJSSparseMatrix` construction paths (#1582) use `isStructuralZero` so BigNumber, Fraction, Complex and Unit zeros are not stored like mathjs 15.3.0; number storage keeps exact `=== 0` (tiny values such as 1e-100 stay stored). CSC sparse add/subtract/multiply with Unit operands route through factory matAlgo paths. Compat wraps the fixed native sparse class and matches mathjs on the G17 adversarial surface.
- 4708a39: Use native MathTS for BigNumber atan2 at the last supported whole-pi digit while preserving the MathJS rounding boundary.
- 18dc341: Breaking (#1860): a matrix literal `[...]` in `evaluate`, `compileExpr`, `parse(...).evaluate`, `parser()` and everything built on them follows `config.matrix`: a dense matrix under the default `'Matrix'`, an Array under `'Array'` (process-wide config or a `runWithConfig` overlay), as in mathjs. Before, `evaluate('[1, 2]')` returned an Array. A function with no Matrix signature (`dct`, `distance2D`, `polyFit`, ...) receives the Array form of a matrix argument from an expression. Expression: a nested literal builds one matrix (its rows stay plain). Functions: `matrix(data, format, datatype)` and `matrix(format, datatype)` set the datatype (a matrix argument keeps its own; a sparse result converts its entries to the datatype, as mathjs does); dense and sparse matrices have `rowList()` and `columnList()` (`columns()` is an alias). Compat: an instance revives AST nodes, `Parser`, `Chain`, `Help` and `ResultSet` with its own classes before the native reviver.
- ce326b3: Match BigNumber division by finite operands when the dividend has one missing leading coefficient.
- 1bdbbed: Expose BigNumber precision as a writable data property while preserving configuration and clone behavior.
- 0c1576b: Preserve owning BigNumber and Fraction constructors on direct `bernoulli.signatures` calls across named, default, and configured compatibility instances.
- dcb0ffb: Use the native sparse permutation kernel in the compatibility LU solver.
- 15c7138: Fix meta-API parity with mathjs 15.3.0: Chain JSON/`fromJSON`, `format` default precision, instance `create(config)`, stricter `create` factory validation, lazy factory `import`, reviver errors on truncated tags, and Fraction bare `JSON.stringify` string `n`/`d` (#1575). Also align the too-few-arguments error index of `add`/`subtract`/`transpose`/`det` with mathjs, add the `solveODE` `function, Array, Matrix[, Object]` signatures, and make a `new`-less `Chain` call throw the mathjs `SyntaxError`.
- d42f47c: Use native BigNumber addition for NaN and infinity in compatibility Decimal sums while preserving finite input overflow behavior.
- 02b4afd: Give full and default compatibility instances their own ImmutableDenseMatrix prototype and preserve the receiving DenseMatrix owner for mutable results.
- ac1369e: Match missing-dependency diagnostics on direct factory calls, including partially supplied scopes and constant factories.
- 8b83d60: Keep internal compatibility helpers out of the default MathJS expression scope while preserving caller-provided bindings.
- 9b3ff8f: Require scalar chain receivers for cube roots, cubes and exponentials on known numeric collections.
- 024cb25: Apply the receiving BigNumber constructor's precision and rounding when returning finite `atan2` results from native MathTS.
- 5071780: Preserve the number result when adding numeric operands to a numeric chain.
- d78b5ab: Store repeated MathJS help categories once in the compatibility bundle while preserving catalog values, order, and alias identity.
- d069912: Reject a collection of decimal counts when rounding an array or matrix.
- cf19efe: Use native BigNumber summation for exact zero literals, including negative zero and radix inputs.
- 2a8fd20: Match mathjs 15.3.0 sandbox error messages for forbidden symbol and object-literal property access (#1777).
- 379c546: Infer result containers for matrix generators, row and column extraction, and row and column vector assembly.
- dcb0ffb: Keep exact zero terms in native BigNumber sums with custom exponent bounds.
- 586574e: Preserve negative zero in direct BigNumber trigonometric methods and their aliases.
- d7503ee: Match MathJS Spa constructor reflection and empty accumulator JSON while keeping native sparse accumulator and heap operations.
- 6040417: Infer a matrix result from a positive literal axis in `mean` while retaining the scalar-or-matrix result for runtime axes.
- a897377: Match MathJS partition mutations and comparator calls when selecting among equal values.
- 514f781: Use native nested-array traversal for dense scalar operations and match MathJS when a dense backing array contains a hole.
- f62d011: Preserve BigNumber operand constructor ownership and precision across named and configured compatibility instances.
- 290a140: Preserve BigNumber operand precision and constructor ownership for `log1p` across named and configured instances, with a safe `x.plus(1).ln()` fallback for decimal.js operands lacking `.log1p()`.
- b5c3a08: Match mathjs 15.3.0 on the trig surface (#1789). compat: BigNumber trig runs the mathjs decimal.js formulas at the precision of the operand's class, Complex trig runs the complex.js formulas (`acsc(0)` is `π/2 + ∞i`), `asin`/`acos` of a number outside `[-1, 1]` follow complex.js (`Complex(NaN, NaN)` at `±Infinity`), `atan2` with a SparseMatrix evaluates structural zeros, and BigNumber methods of a configured instance keep their guard digits. core: `Complex.atan` returns `±∞i` at the poles `±i` (was NaN), `+π/2` on the cut for a `+0` real part and for large arguments (was `−π/2`), and `π/2` at infinity (was NaN); `Complex.atanh(±1)` is `±∞` (was NaN). functions: `acoth(0)` with `predictable: true` is a NaN number instead of a Complex.
- 2f9fe04: Match BigNumber arithmetic for multiword leading coefficient holes with scalar, non-finite, and out-of-range cross-clone operands.
- b86c8ab: Compat matches mathjs 15.3.0 on `zeta`, `symbolicEqual`, and `range` (#1585) via adapters in `compat/src/mathjs-parity-1585.ts`; native `@danielsimonjr/mathts-functions` keeps the more accurate implementations. Native `zeta`/`gamma`/`lgamma`/`factorial` now have explicit `bigint` signatures so typed-function does not promote a safe integer to BigNumber. Documented under `Native MathTS differences` in `docs/api/compat.md`.
- db3355a: Align compat `Complex` `valueOf` and `format` with mathjs 15.3.0 (#1781).
- 9acdbcb: Allow assignment to the public signatures property on named and configured typed functions.
- 6c3e304: Use exact native BigNumber comparisons for qualifying inverse trigonometric and hyperbolic domain checks.
- c025623: Preserve scalar and axis-reduction result types for compatibility sum calls.
- 8a9c5c8: Expose `signatures` as a writable data property on the remaining 12 named typed exports (`arg`, `bin`, `compile`, `evaluate`, `freqz`, `help`, `hex`, `matrix`, `oct`, `parser`, `subset`, `zpk2tf`) so all 240 named typed exports match MathJS 15.3.0 descriptors.
- c74ec1d: Match the enumerable members of the MathJS Unit prototype.
- 6fdd929: Round qualifying tiny BigNumber inverse hyperbolic tangent inputs with native MathTS arithmetic.
- f8121e1: Match direct and selected linear-algebra factory errors while retaining the identity of exceptions from caller-supplied dependencies.
- 841a328: Infer the array returned by ResultSet.valueOf after a successful isResultSet check.
- 6e08636: Expose the SimplifyRule and MathNodeCommon types and declare the public simplify rule array.
- f9e1b6f: Type compatibility Complex values with writable real and imaginary parts.
- eea039d: Restore the configured imaginary constant on reconfiguration after direct assignment, while preserving imported overrides.
- 7a70fe3: Use native BigNumber arithmetic for tiny finite `tan` inputs in the proven interval across all rounding modes.
- 39bc445: Match the public MathJS Unit static property descriptors and order.
- f88d131: Use native BigNumber division for bounded inverse reciprocal trig inputs and preserve the receiving instance's exponent limits and rounding.
- 728dfc2: Expose public MathJS collection, expression, parser, and unit types backed by existing MathTS implementations.
- 2f8db2b: `rationalize` finishes the mathjs "really complex expression" case (#1794): `simplifyCore` visited the first operand of every sum and product twice, which cost 2^depth on a chain. The detailed form of `rationalize` now keeps the trailing zero coefficients of cancelled leading powers on the exact-reader path too (`[1, 3, 3, 0]` for `(x+1)^3 - x^3`), as the rule engine path and mathjs 15.3.0 do.
- 930c5a7: Infer result storage for vector and matrix multiplication by two-dimensional numeric arrays.
- 788d9e0: Match mathjs 15.3.0 by returning Complex coefficients from compat `zpk2tf` when its roots are BigNumbers; native MathTS `zpk2tf` keeps its exact BigNumber coefficient contract.
- dcb0ffb: Share the native Kronecker product kernel with the MathJS compatibility shim.
- fbbb75d: Declare scalar, multiple-quantile, and dynamic-probability result types for compatibility quantileSeq calls.
- 358381b: Match the typed signatures of the function returned by a direct `createCbrt` call.
- 17726f5: Match MathJS dimension errors on direct reshape signature calls and factory products.
- b50757e: Keep MathJS dispatcher arity in isolated registries created with typed.create().
- 6af716e: Fix JSON replacer/reviver round-trip for Parser, Chain, and Help (#1782).
- 6df1dc1: Expose MathJsFunctionName for typed factory dependencies and consumer-added MathJsInstance properties.
- c6a8d2b: Expose enumerable BigNumber static members in MathJS order.
- c5c16f9: Constructors match mathjs 15.3.0 when `new` is missing (#1774): `Complex(...)` and `BigNumber(...)` are callable without `new` with the complex.js constructor forms, the guard classes (`Parser`, `Index`, `Range`, `Spa`, `ArgumentsError`, `DimensionError`) throw the mathjs `SyntaxError` on a new-less call, `Complex.fromPolar` follows the mathjs argument rules, and BigNumber leaves in nested-array arithmetic and `pinv` keep the compat BigNumber type.
- b40a1e2: Compare native-backed BigNumber arguments directly when choosing the implementation for large hyperbolic inputs.
- 5b9bd94: Throw a duplicate-unit error when compatibility callers re-register a custom unit without an explicit override.
- e0312f2: Allow the immutable matrix factory to use the named DenseMatrix constructor with compatibility storage.
- 98ee4a0: **`eigs` mathjs 15.3.0 quirks in compat only (#1561).** The public `eigs` of `@danielsimonjr/mathts-functions` stays the native `correctEigs` orthes/hqr2 route. The mathjs 15.3.0 factory port (precision collapse, non-unit eigenvector scale, magnitude-ordered values) lives in `compat/src/mathjs-eigs/` and is bound on `create(all)` via `compat/src/eigs-mathjs.ts`. Native `eig` Rayleigh-refines a small eigenvalue beside a 1e15 diagonal (mpmath: exactly 5). BREAKING (compat): instance `eigs` matches mathjs 15.3.0 including loose `precision`; the native package export keeps unit-normalized vectors and ignores numeric-only precision.
- 58da436: `string()` with no arguments returns `''` and too many arguments throw the mathjs "Too many arguments in function string" TypeError, matching mathjs 15.3.0 (#1775).
- dcb0ffb: Reuse native line-plane intersection arithmetic in the MathJS shim.
- 9dbccfb: Preserve named AST constructor identity on constructed, parsed, cloned, and revived MathJS-compatible nodes.
- 0cb2b9c: Keep configured format factory replacements lazy and expose the latest replacement to compiled expressions.
- 4849863: Preserve compatibility matrix JSON tags and revive matrix and index payloads with the receiving API's classes.
- 59ad394: Infer a number matrix when adding or subtracting two number matrices.
- cf5140c: Divide natively after operand-owned BigNumber trig evaluation for bounded reciprocal trig and hyperbolic calls.
- 8142a54: Match MathJS sparse construction for inputs containing array-valued cells while preserving native two-dimensional validation.
- ef38ee1: Preserve Unit constructor identity on configured compatibility instances.
- efa9e47: Resolve tiny finite BigNumber hyperbolic cosines natively when the operand rounding mode yields exactly one.
- b43bf2a: Expose plain errors for native-backed convergence, singularity, and input-domain failures on compatibility instances.
- 0c31994: Match MathJS Unit own enumerable fields while retaining native conversion metadata.
- 567bb67: Use native decimal rounding when significant-digit rounding cuts the intact tail after a deleted leading word.
- 78851af: Reuse the native rank-factorization fallback for compatibility pseudoinverses while preserving MathJS factory dependencies and matrix results.
- b88debe: Preserve component units in products and quotients so formatting and JSON match MathJS after unit factors cancel.
- 918176a: Translate solver-owned errors from native solver extensions on compatibility instances while preserving exceptions thrown by user callbacks.
- 37dd8a8: G08 inverse hyperbolic (#1558–#1560): native C99 principal values for `Complex.asin`/`atanh` at infinity (so `acsc(0)`/`asec(0)`/`acoth(0)` are not NaN), `acsch(complex)` via `asinh(1/z)`, and compat `create(all)` complex.js 2.4.2 adapters for mathjs 15.3.0 quirks.
- 273f83b: Match MathJS ragged dense matrix errors on direct calls and individual typed signatures.
- c7dfca9: Infer the result of an expression node's clone method when using the public clone function.
- d5ed31d: Expose the named ImmutableDenseMatrix result prototype and preserve derived prototypes.
- 06c0267: Keep compatibility JSON replacer tags stable for nonfinite numbers and bigint values.
- 580ae63: Round inexact BigNumber powers with a terminating-decimal exponent (root degree up to 25) natively when the result provably equals Decimal's.
- 75df1a8: Unify compat BigNumber identity with mathjs 15.3.0 (#1780): every `bignumber()` / factory result uses `CompatBigNumber`, `valueOf()` returns the decimal string, and instance wrappers deep-map native `BigNumber` results in matrices and arrays.
- 6cb401c: Preserve the MathJS precision limit for finite BigNumber atan2 quadrants that require π.
- 225c1c7: Preserve normal subclass instance recognition on the compatibility Matrix interface.
- 044fd2e: Reuse the native integer root for exact one-word BigNumber fourth powers.
- 8e10287: Expose the writable coefficient fields of a fresh compatibility BigNumber in MathJS order and preserve JSON serialization for cloned constructors.
- aa6f326: Resolve BigNumber `atan2` signed zero and NaN through native values while preserving MathJS precision-limit errors.
- 3dddd00: Honor changes to the named SymbolNode undefined-symbol callback when evaluating compiled expressions.
- 206ed15: Expose ConstantNode and SymbolNode instance types and preserve their leaf types through construction and cloning.
- 29e1871: Preserve the shared MathJS Fraction constructor across configurations.
- 8d9b303: Use native kernels for BigNumber sin, cos, tan, asin, acosh and atanh at signed zero and infinity.
- c8f43da: Expose named forwarding functions' signature tables as writable data properties through reflection.
- 63b0cfa: Extend the help dictionary to pack more recurring words with short codes.
- 5435edc: Export MathJsInstance and ConfigOptions for MathJS TypeScript consumers. Module augmentation now types custom functions added to created and default instances.
- b7ab616: Expose MathJS-compatible signature metadata for the matching statistics functions.
- 41819c8: G07 (#1555): typed `nullish` keeps Fraction/Unit and is element-wise on collections; `not`/`and`/`or`/`xor` use numeric Unit/Fraction truthiness (not `!!object`). Compat `create(all)` binds mathjs factories (`nullish({}, 2)` TypeError). Native `nullish({}, 2)` still returns `{}`. Fraction `format` (`2/1`) remains G15 (#1721).
- d3068d4: Preserve MathJS arity diagnostics for Fraction atan2 calls and matrix calls to freqz and zpk2tf.
- 80b5234: Native packages adopt the error framework (#1799). Breaking for native callers that test the class or the `name` of an error: the expression parser throws `ParseError` (a `SyntaxError` with `offset`, `char`, `line`, `column`, `expression`; `name` is `'ParseError'`), singular-matrix and non-convergence failures throw `NumericError` (codes `SINGULAR_MATRIX`, `NO_CONVERGENCE`, `NUMERIC_OVERFLOW`) and domain failures such as `factorial(-1)` throw `DomainError` (code `DOMAIN_ERROR`), where they threw a plain `SyntaxError` or `Error`. The message text of every site is unchanged; catch by `isMathError(error)` and `error.code`. `core`: the structured form of `DomainError` and `NumericError` takes an optional `message`. `compat` is unchanged for its callers: the new module `error-mapping.ts` turns the native classes back into the plain `SyntaxError` / `Error` of mathjs 15.3.0 at the compat boundaries.
- 5e3dbc3: **compat linear algebra matches mathjs 15.3.0 (#1791, #1843).** The compat decompositions, solvers, `det`, `inv`, `pinv`, `eigs`, `schur`, `sqrtm`, `expm`, `lyap`, `sylvester`, the products, `divide`, `multiply` and `pow` are the mathjs 15.3.0 factories ported in compat, with the results and errors of mathjs. `functions` adds two internal fields to `factory_compatBridge` (`liveConfig`, `sparseFactories`) for the compat scope; its own results do not change.
- 9267687: Use native BigNumber kernels for zero and infinite arguments of sinh, cosh, tanh and asinh, and return unary trigonometric NaN results from the owning BigNumber constructor.
- 1aeefe7: Round qualifying tiny BigNumber hyperbolic sine inputs with native MathTS arithmetic.
- 42c5cc1: Match the static superclass and own descriptors of MathJS AST exports, including class reflection after preventing extensions.
- 117598f: `format()` and `print()` honour mathjs 15.3.0 precision and template rules: engineering notation and fixed complexes no longer pick up implicit config precision, BigNumber default formatting still uses instance precision, and `print` handles Matrix scopes and arity like mathjs (#1778).
- 3fb0296: Match MathJS display and JSON when the leading BigNumber coefficient word is deleted.
- 9f9fb17: Use more single-character codes for recurring words in the bundled help catalog.
- df5970b: Reuse the native Runge–Kutta coefficient tables in the MathJS shim while preserving each solver's coefficient precision and step control.
- 1f1173f: Reduce the bundled encoding size of the MathJS help catalog.
- b1bc332: Preserve lazy resolution for imported solver and signal factories in expression scopes.
- 3a5bfc1: Match MathJS constructor identity on the abstract Matrix interface.
- 49d3119: Match MathJS signatures on the directly constructed quantileSeq expression transform.
- fedf505: Match MathJS's signature order in the compatibility variants of the Stirling number and unit conversion factories.
- 6c0655c: Match MathJS property descriptors for configured random dispatch metadata.
- 290a85c: Use each operand's precision when taking a BigNumber logarithm with a BigNumber base.
- c4d21a3: Compat `create(all)` now populates `instance.expression.transform` with all 26 mathjs 15.3.0 transform functions (including `apply`) and mirrors `instance.expression.mathWithTransform` as the full instance function/constant surface with those 26 replaced by their transform versions (#1572). The `mathWithTransform` entries are live getters over the instance, so config-dependent constants (`pi`, the physical constants) stay live; the evaluator keeps its own scope so the built-in typed signatures the expression language relies on are unchanged. `@danielsimonjr/mathts-expression` adds the `createApplyTransform` factory (`expression/src/transform/apply.transform.ts`) — the one-based `apply` transform was never built, which is the root cause of the empty `transform` object — and compat instances expose the typed `expression` property.
- 1a03aba: Preserve a missing leading BigNumber word when significant-digit rounding retains the entire coefficient.
- 773246b: Use the public FunctionNode callback for undefined named functions and match MathJS callback metadata across compatibility constructors.
- fee64b5: Return numeric negative zero when the MathJS-compatible square root downgrades a negative BigNumber to negative zero.
- d183b7e: Keep MathJS JSON type tags on compatibility-owned expression nodes and decimals.
- a2ef4df: Preserve MathJS JSON tags on sparse matrices, immutable matrices, and indices constructed by selected compatibility factories.
- e27314a: Match MathJS constructor identity for matrices created, cloned, or combined across compatibility instances.
- 19c2c64: Match MathJS dimension and index errors in direct subset factories and typed signatures.
- c9b9d1a: Match the observable names of Fraction JSON methods to MathJS.
- 323b65f: Preserve the MathJS matrix tag on range results and dense matrices created through selected compatibility factories.
- eb96cd4: Declare bigint scalar and collection results for the numerator and denominator functions.
- 29ed54d: Use native integer roots for exact one-word BigNumber decimal fourth powers.
- 1dbf7a8: Indexed assignment that grows a matrix matches mathjs 15.3.0 (#1557): `e = []; e[1, 1:2] = [5, 6]; e[2, :] = [7, 8]` is `[[5, 6], [7, 8]]` and 1-D `a = []; a[3] = 4` is `[0, 0, 4]`. A differential parity suite pins the behavior against the mathjs oracle.
- 1cfd41b: Match mathjs 15.3.0 `distance` and `intersect` on the compat instance, in the expression parser and as named exports (#1792): the mathjs square-and-sum order for `distance`; row/column vectors, mixed Matrix/Array arguments, the parallel-plane result, the configured `relTol` / `absTol` and `bigint` / `Fraction` coordinates for `intersect`; and the mathjs `actual:` label in wrong-type errors. The native functions are unchanged.
- dd00e4d: Type compatibility standard deviation and variance results for homogeneous data and axis reductions.
- aa6f326: Use native-backed BigNumber power for signed zero, NaN, and infinity with MathJS result semantics.
- e4517c5: Match MathJS collection diagnostics for unary calls through the compatibility error boundary (#1850).
- 6be1e2b: Match MathJS parser factory conversion registration and error shapes from individual typed signatures.
- 6da4b8b: Use the compatibility signature table when reporting the missing second argument of a matrix call.
- 8d59fe9: Share dot product traversal across MathTS and the MathJS compatibility shim while preserving their accumulation and dispatch rules.
- 26a1d1d: Accumulate finite decimal string terms that cross the sum constructor's exponent bounds using native addition when their decimal words align exactly.
- 6693d5f: Match MathJS signatures, signature order, and function metadata on directly invoked scalar, bitwise, product, special-function, and size factories.
- 7af1b31: Sum finite BigNumber terms natively under custom exponent bounds, preserving final rounding and signed zero.
- cb43714: Use the current writable rules array when simplifying expressions.
- 330857d: Write the mathjs JSON tag from compatibility Complex values, including constructor constants, parsed values and revived objects.
- 544c2d1: Type the configured collection results of scalar-sized ones and zeros in chains and reject extra dimensions.
- eac4a23: Return compatibility-owned Complex values from named inverse trigonometric functions, gamma, and nthRoots.
- 6004e04: Evaluate finite BigNumber `atan`, `asin`, `acos` and `atanh` natively with the digits of mathjs 15.3.0, keeping decimal.js only near a rounding boundary, for custom exponent bounds and outside the benchmarked precision bands.
- 4520528: Use native BigNumber addition for directed rounding of tiny hyperbolic cosine inputs.
- 432a0b0: Match mathjs 15.3.0 `toTex` unit names and boolean-operator spacing on the compat instance (#1577, #1578).
  
  Compat wraps parse output with a thin `toTex` adapter: `Unit.UNITS` / `isValuelessUnit` follow the mathjs 15.3.0 oracle (not core's wider table), bare unit symbols honor the `math[name] === undefined` guard, and boolean operators join with no space (`true\wedgefalse`, `\negtrue`, `true\veebarfalse`). Native MathTS expression output is unchanged.
  
  **Native bug (good idea):** `VERSION` in `core` / `plot` / `workbook` is a tsdown `__PKG_VERSION__` define. Bun `docs:functions` can still evaluate `src/` (root tsconfig `paths`), where the identifier was undefined and the pre-commit hook aborted. Source execution now reads the same global the bun-test preload already sets, and `docs:functions` injects `--define`.
- d1d604c: Partition arrays and rank-one matrices in place when calling the MathJS compatibility selector.
- c8091ae: Use native BigNumber methods for inverse hyperbolic domain boundaries and endpoints.
- bbb4f53: Match MathJS sparse variadic map results by reusing the native callback arity and traversal implementation.
- 50486f5: Give each full compatibility instance its own Range and Index constructors and preserve ownership through cloning and JSON revival.
- 9070b47: Preserve named Unit constructor identity through arithmetic and JSON revival.
- 3752674: Expose the MathJS `matrixFromRows` and `matrixFromColumns` typed signatures through the native vector builders. Keep mixed vectors as arrays in selected factory bundles.
- 095fbf7: Expose compound expression node instance types and infer their children through constructors and type guards.
- f13e503: Type chain methods from the instance overloads: `MathJsChain<T>` and typed `chain()` results keep the result type of the first overload that accepts the held value and the call arguments.
- 1681260: `add` and `subtract` of a compat instance return the result of two numbers in their expression-scope wrapper instead of forwarding the call, so a tight loop of number adds runs at the speed of mathjs (Refs #2757).
- 47f20bc: Match MathJS sparse matrix datatype validation and preserve Fraction and Complex values through JSON revival.
- 2660425: Restore Float32Array and Float64Array support in the named and instance quantile functions.
- efeb410: Use native addition for the extra decimal word retained when summing terms with opposite signs.
- 544c2d1: Match MathJS rounding of very small, high-precision BigNumber angles near the positive x-axis.
- 7f9c0be: Match mathjs declarations for dynamic scope and parser lookups and for axis reductions with `std` and `variance`.
- 138a5a9: Expose LUDecomposition, QRDecomposition, and SchurDecomposition for named and configured matrix factorizations.
- 2f38128: Expose the Fraction instance type and preserve rational types in scalar conversions and matrices.
- 6a1dc08: Reduce the size of the embedded help catalog by storing each entry name once.
- 7edefd8: Keep BigNumber negative one distinct from a primitive reshape wildcard in selected and direct factories.
- 526dd01: Use the MathJS determinant factory in selected imports, including its overflow and empty matrix behavior.
- dcb0ffb: Use native BigNumber sum throughout the exact decimal word-alignment window.
- ef34075: Reduce the bundle size of the embedded MathJS help catalog.
- 206ed15: Expose OperatorNode types and preserve nested operand types through construction and cloning.
- b03622e: BREAKING: MathTS-owned names no longer carry the `mathjs` name, and the native JSON type key is `mathts` (#1800). No deprecated alias is kept.
  
  Renames: `factory_mathjsCompat` is `factory_compatBridge` (`functions`); the matrix classes `MathJSDenseMatrix` / `MathJSSparseMatrix` are `BridgeDenseMatrix` / `BridgeSparseMatrix`, so `constructor.name` changes; `MathJsInstance` is `MathTSInstance`; the alias `MathJsConfig` of `core/internal` is removed (use `ConfigOptions`) and `createMathjsUnitClass` is `createCompatUnitClass`; `EvaluatePolicy` is `'safe' | 'compat'` (was `'safe' | 'mathjs'`) on `expression`, `parser`, `ast` and `evaluator`; the `createParse` option `mathjsSyntax` is `compatSyntax`.
  
  JSON: `toJSON()` of every native type, and the `replacer` of `functions`, write `{ mathts: 'Complex', ... }` instead of `{ mathjs: 'Complex', ... }` (`numbers` and `units` re-export those types). Every native `reviver` / `fromJSON` reads both keys, so older JSON and JSON written by mathjs still revive. `compat` keeps writing the `mathjs` key and reads both; loading compat selects the `mathjs` key for the whole process, because it shares the native classes.
  
  `docs/migration-guide.md` has the full old-to-new table.
- cbcf590: Preserve the named BigNumber constructor on results returned by its lazy arithmetic runtime.
- a0db27f: Match mathjs 15.3.0 `Complex` non-finite arithmetic (complex.js 2.4.3) on the compat instance only: wrapped `add`/`subtract`/`multiply`/`divide`/`dotMultiply`, `freqz`/`zpk2tf` via compat complex.js signal factories, expression `evaluate` scope wiring for those shims, and doc-sweep config isolation (#1589). Native critical packages are unchanged.
- 055427e: Use the BigNumber operand's constructor precision and rounding for exp and sqrt.
- c77aae6: **Unit equality and ordering (#1552):** Typed `unitsEqual` / `unitCmp` / `Unit.equals` compare absolute SI (including degC/degF offset) with `coreEqual` / typed value compare, not `===` or a number cast. Compat still copies mathjs 15.3.0 (`0 degC == 32 degF` is false) via factory adapters (`unit-relational.ts`); `min`/`max`/`sign` of Units use the same factories.
- b9d8d1e: Use spare printable characters to pack more words in the bundled help catalog.
- 9fa452e: Match the BigNumber prototype's own constructor descriptor while preserving instance and clone ownership.
- b7de0d6: Parser, `evaluate`, `compile`, `parser()` and AST node parity with mathjs 15.3.0 (#1786, #1843 rows 1 and 6). compat builds its node classes under an opt-in mathjs policy of the expression package (`compatSyntax: true`: the mathjs member-access rules, tokenizer and LaTeX output); the default of the expression package is unchanged, except that both member-access rule sets refuse `Object.prototype` and `Array.prototype` as a receiver and the default `createParse` builds default-policy nodes even for a scope that carries mathjs-policy node classes. `OperatorNode` lists its own keys in the mathjs order, and `errorTransform` keeps an `IndexError` without an upper bound without one. The compat matrix bridge of functions reports a negative index with the axis length on reads and assignments.
- 416e2a6: Return exact BigNumber square roots and terminating reciprocal roots of single-word integer squares when the result fits the receiver precision through 64 digits.
- 6cbb8b8: Expose the actual DenseMatrix and SparseMatrix result prototypes on scoped and factory constructors.
- 0519290: Fix Chain proxy so inherited prototype properties remain visible (#1783), matching mathjs 15.3.0 `Chain.test.js`.
- e403b24: Match mathjs 15.3.0 by rejecting a BigNumber `freqz` point count in the compat expression boundary while retaining the native `freqz` implementation for valid calls (#1589).
- 99374c4: Require at least two operands for compatibility multiplication.
- c78e63d: Expose named SparseMatrix row swapping and column iteration with MathJS-compatible storage behavior.
- d892f79: Infer min and max results for scalar arguments, arrays, and array reductions along one dimension.
- 29a1f0e: Match MathJS 15.3.0 signatures and BigNumber diagnostics for directly constructed logical right shifts.
- 83c5c09: Preserve the named Chain constructor when the compat reviver restores a chain.
  Match mathjs argument signatures and Fraction conversion errors in createArg.
- b70338d: Preserve MathJS-compatible configured sort and compareNatural accessor descriptors through overrides.
- 253ce04: Restore the MathJS flatten factory's typed-only dependency list and sparse input error.
- 34e8fd4: Resolve extreme integer powers natively when their logarithmic magnitude is beyond the receiver exponent bounds.
- 4648551: Match MathJS typed signatures and diagnostics for directly constructed fraction, identity, ones, and zeros functions.
- 9d4557a: Align ImmutableDenseMatrix marker ownership with MathJS across compat construction surfaces.
- d9b3c20: Infer array and matrix result types for scalar ceil, fix, floor, and round calls with a collection of decimal counts.
- 237a77e: Match terminating MathJS arithmetic when each BigNumber operand has a deleted single coefficient word.
- 4657b41: Fix `help()` embedded documentation lookup, unsafe doc access, and running doc examples (`#1776`).
- 5e76726: Match MathJS prototype ownership for direct and selected ImmutableDenseMatrix factories and their mutable DenseMatrix results.
- 7b85b53: Infer a matrix result from a positive literal axis in `min` and `max` and add collection reduction overloads while retaining scalar/undefined possibilities for axis zero and runtime axes.
- bfa8c78: Prevent unbounded matrix exponential and zeta calculations. Match mathjs Fraction, inverse trig and matrix result behavior.
- 30b0561: Report MathJS-compatible missing-dependency errors when built-in factories are called directly.
- 3429b12: Infer the eigs result from its eigenvectors option on named and configured APIs.
- 88d8850: Keep the MathJS JSON tag on compatibility Unit objects while reusing native Unit serialization.
- 7f11480: `BigNumber.sum` (compat) reproduces decimal.js word truncation for wide alignments natively, reads decimal literals beyond custom exponent bounds natively, and sends sums with a nonzero radix literal to decimal.js, whose per-step rounding they trigger (#2416).
- 4b6f69d: Match MathJS clone rounding in BigNumber trig and non-integer power fallbacks.
- 7b548ae: Match MathJS bigint conversion order in dispatchers built from the named typed registry, including the direct unit factory.
- abd0688: Type array and matrix results of unit conversion, including implicit sparse zeros.
- e761612: Preserve scalar and list expression node types when parsing and resolving fluent chains.
- cf84088: Preserve MathJS signed-zero selection in named and selected median and quantile calls.
- e9cf7ae: Match MathJS Help and FibonacciHeap serialization and the one-number SparseMatrix constructor.
- 216a765: Use native exact accumulation for later finite JavaScript numbers outside a BigNumber sum constructor's exponent bounds when the terms fit the supported alignment.
- 96473f2: Preserve lazy factory resolution when preparing and evaluating expression scopes.
- 6716111: Resolve positive BigNumber fractional powers natively when the decimal order is far outside constructor bounds.
- 54ec580: Match direct MathJS signal factory dispatch and dependency injection.
- 12aa276: Share condensed pairwise distance traversal between native MathTS and the MathJS shim while preserving their existing distance and rounding rules.
- e9c73b2: Infer GCD results for BigNumber operands, multiple number matrices, and two-dimensional number arrays.
- dc1d9e4: Compat `create(all)` matches mathjs 15.3.0 error classes and message text for the #1773 parity scenarios (arity, typed-function wording, map hints, norm, random, numeric, boolean, bigint, bitwise).
- ce1a849: Match MathJS when a fractional BigNumber exponent overflows at the base constructor’s exponent bounds.
- 7a70fe3: Use native BigNumber arithmetic for tiny finite `cos` inputs in the proven interval across all rounding modes.
- 42e5178: Infer numeric vector elements and callback arguments when filtering a compatibility chain.
- 4a44ed8: Include the MathJS error data on named string calls with extra arguments.
- 5a907dc: Honor the base BigNumber constructor’s minimum exponent when a fractional power underflows to signed zero.
- 7e22e72: Expose the MathJS matrix constructor signatures with storage-preserving copies and instance-scoped sparse tolerances.
- 01eec33: Reduce the bundled help catalog size by sharing common words across its descriptions and examples.
- 3460a40: Preserve MathJS arithmetic for qualifying addition and subtraction after deleting a leading BigNumber coefficient word.
- b7b6c97: Allow expression fallback callbacks to return a replacement for an undefined symbol or function.
- 1e3e132: Match MathJS enumeration of BigNumber and Fraction prototype metadata and Complex static properties.
- e6f5401: Fix Fraction field reads (`isPositive`/`isNegative`/`isInteger`/`fix`, Unit BigNumber converter) to use `numerator`/`denominator`, and exact rational `pow` via `rationalPow` (#1551). Compat still prints whole fractions as `n/1`.
- 0e0f1d7: Compat matrix model parity with mathjs 15.3.0 (#1785): dense/immutable/sparse wrapper fixes and jagged-array arithmetic routing.
- 5aa0122: Type the real and complex roots returned by `polynomialRoot` on named exports and compatibility instances.
- 6f1e700: Infer numeric angles, BigNumber exponentials, and exact Bernoulli results for scalar inputs.
- 5efb8ff: Reduce the embedded help catalog size by referencing related help entries by index.
- 4a07ee4: Match MathJS public factory product descriptors and missing-dependency errors while preserving exceptions thrown by custom builders.
- a2d55ba: Apply scalar bigint conversion and bounds checks to unit values in arrays and matrices.
- f06ea61: Match mathjs 15.3.0 for natural sorting, diagonal matrices, subset assignment, unit division, matrix methods, node constructors, and matrix results from atan2.
- 7351a7c: Preserve scalar callback arity when compatibility functions such as gamma are passed to matrix map.
- 3ccd020: Keep the MathJS JSON tag on compatibility Range and Index objects created by their constructors, factories, and clone methods.
- 7cdf4e7: Reduce the bundle size of the pinned MathJS help catalog by sharing repeated text.
- 7fc2e7e: Expose the MathJS Index type for named and configured matrix subscripts.
- c7a8db6: Preserve the identity of functions returned by user factories in selected compatibility instances.
- 33ec83c: Use exact integer parity for BigNumber powers of 1 and -1, including exponents above JavaScript's safe integer range.
- f0867a5: Infer expression node results for derivatives and for resolving symbols in expressions and expression lists.
- 3f14de9: Preserve native Complex trigonometric limits, signed zeros and inverse-function precision while computing the mathjs formulas in the compatibility package.
- dcb0ffb: Share ordered sums of squared deviations through native MathTS.
- 6aaf0dc: Read compatibility BigNumber coefficient words directly when checking for edits, including when a caller has overridden the array's `every` method.
- 994d8db: Preserve ordered ArrayNode child types and narrow expressions with isNode, isArrayNode and isSymbolNode.
- 6b733c7: Use native BigNumbers for powers of ten raised to integer exponents beyond the safe integer range.
- 51510d9: Match BigNumber arithmetic with signed zero when the leading coefficient word is missing.
- af7c95a: Expose configured numeric constants as enumerable accessors that refresh with configuration and preserve imported overrides.
- 93e941d: Expose sparse LU decomposition result types on named and configured compatibility calls.
- 9fb456a: Reuse the functions factories for compat `lyap`, `pinv`, and `corr`. Preserve mathjs mixed-operand conversion and empty-row errors in compat `corr`.
- 436b18f: Preserve MathJS FibonacciHeap constructor and prototype reflection with native MathTS heap operations.
- c79c05b: Preserve the receiving compatibility instance's dense and sparse matrix constructors during static JSON revival.
- 6b3292b: Route named Unit constructors and unit factories through the default compatibility instance.
- bbfee68: **`schur` / `sylvester` / `lyap` / `solveODE` mathjs 15.3.0 parity in compat only (#1553, #1584).** `create(all)` now runs these four through `compat/src/mathjs-parity-g05.ts`: `schur` is the mathjs unshifted QR iteration (oracle diagonal order, subdiagonal residue kept, BigNumber matrices accepted; BigNumber stopping matches mathjs's decimal.js `norm`/`eigs` quirk), `sylvester`/`lyap` are the activated factories wired to that `schur`, native `DenseMatrix` `schur` uses the same mathjs iteration as arrays, and `solveODE` ports the mathjs adaptive Runge-Kutta factory (initial step `(tEnd - tStart) / 1`). The native Francis-QR `schur` of `@danielsimonjr/mathts-matrix` and the scipy-style `solveODE` of `@danielsimonjr/mathts-functions` are unchanged. BREAKING (compat): instance `schur` diagonal order and `solveODE` step grid now match mathjs 15.3.0.
- 4b70102: Match mathjs sparse storage, statistics, errors, ODE result types, signed unit products and zeta. Bound Bernoulli evaluation for large numeric indices.
- 2b22295: Visit every coordinate in native sparse matrix generation and expose the MathJS typed signatures for `matrixFromFunction` through the compatibility shim. Preserve MathJS sparse column order when inserting, updating, or deleting entries through the compatibility shim.
- 372ce26: Match MathJS solveODE signatures, dependency injection, and missing-dependency errors on direct factory calls.
- 884b66d: Reuse the native unscaled determinant and Bareiss elimination in the MathJS shim while preserving each package's numeric dispatch and factory callbacks.
- 76f7a5b: Use mathjs exponential notation for compatibility BigNumbers, including arithmetic results, expression conversions and JSON round trips.
- 30fedee: Keep the MathJS JSON tag and field order for compatibility Help values.
- 195bc6e: Preserve MathJS BigNumber dimension conversion and reuse for `ones` and `zeros` while sharing native validation and allocation.
- 08bc63a: Reduce the bundled MathJS help catalog with two-byte word tokens.
- 3382ae9: Declare decimal, unit, numeric, and axis-reduction result types for compatibility mean calls.
- fabeb63: Match the observable arity of MathJS typed dispatchers and directly constructed Parser classes.
- dede039: **Set functions match mathjs 15.3.0 for mixed scalars (#1793).** Every set operation that orders elements (`setCartesian`, `setDifference`, `setDistinct`, `setIntersect`, `setIsSubset`, `setMultiplicity`, `setPowerset`, `setSize`, `setSymDifference`, and `setUnion`) now uses the activated factory graph with `compareNatural` ordering on `create(all)`, named exports, `evaluate`, and DenseMatrix.
- f4985ef: Type rotation matrix angles, axes, storage formats and collection results.
- d02ce0e: Reuse the native integer root for exact BigNumber square roots of single-word decimal fractions.
- 376a32c: Share native point-to-line distance arithmetic with the MathJS shim for two- and three-dimensional lines.
- 4198287: Accept untagged Unit.fromJSON payloads and optional format flags in TypeScript.
- 3e7b2fa: Preserve signed BigNumber products for a missing leading coefficient followed by valid words.
- 7a59f06: Expose the MathJS DenseMatrix row-swap static on the named compatibility constructor.
- a131c4b: Fraction `toString`/`valueOf`/`toJSON` and `fraction()` now use the mathjs 15.3.0 fraction.js surface (#1779).
- f506cf6: Retain bigint scalar and collection types when unwrapping a chained num or den call.
- cdd3eaa: Extract native geometry into a standalone package. Keep the functions exports and mathjs geometry behavior.
- 38b8004: Use native BigNumber power and trigonometric kernels in the mathjs compatibility layer. Keep decimal.js as a test dependency only.
- dcb0ffb: Match the MathJS diagnostic for Fourier transforms with a zero-length dimension on Bun.
- 9146cac: Use the operand's precision for unary BigNumber logarithms across compatibility instances.
- dcb0ffb: Share the native 3D line intersection calculation with the MathJS shim.
- 79f310c: compat `simplify`, `simplifyConstant`, `simplifyCore`, `derivative`, `resolve`, `rationalize`, `symbolicEqual` and `leafCount` return the strings and throw the errors of mathjs 15.3.0, on the named exports and on `create(all)` instances (#1790, #1846). compat builds them per instance from the rule list and the rule engine of `functions` alone, so `rationalize('-(x+1)^2 + x^2')` throws `Invalid ^ placing` and decimal expansions keep the last digit of mathjs. In `functions`, `derivative('acoth(x)', 'x')` is now `1 / (1 - x ^ 2)` (the sign was wrong), `rationalize` reads the implicit form `(2x+1)^6` with the exact reader as fast as `(2*x+1)^6`, and `simplify` writes the text of a node once per rule match.
- e8ca6d4: Preserve the selected BigNumber constructor on its decimal values, conversion results, and arithmetic results.
- 1dd9f6d: Infer a matrix result from a positive literal axis in `sum`, `std`, and `variance` while retaining scalar/undefined possibilities for axis zero and runtime axes.
- dcb0ffb: Reuse the native ordered point-to-point distance calculation in the MathJS shim.
- dcb0ffb: Share ordered numeric reductions through native MathTS.
- 27d1c7b: Match the ordered public MathJS Complex prototype descriptors.
- 4fc040b: Infer array and matrix results for collection concatenation, with optional numeric and BigNumber dimensions.
- a187f89: Expose configured literal and version values through instance accessors.
- 44e0998: Match the MathJS constructor identity of named Help and Parser results, preserve Parser subclassing, and expose its static revival descriptor.
- d6333f9: Use native BigNumber power for fractional exponents of negative bases and positive one when MathJS selects real-valued dispatch, preserving the base constructor's exponent bounds.
- 6a5a640: Fix mathjs 15.3.0 unit parity in the compat layer (#1784): `to` with Array and Matrix, `toBest` offset, non-finite units, `Unit` without `new`, `Ah`, `Unit.parse` grammar, valueless multiply and divide, `createUnitSingle` aliases, `Unit.isValidAlpha` overrides, `VAR` scale, and complex unit magnitudes.
- 9180bcb: BigNumber powers with a non-integer exponent whose reduced denominator exceeds 25 (for example 0.37 or -13.123457) now evaluate natively as exp(y ln x) in BigInt fixed point instead of Decimal.js, with results identical to mathjs 15.3.0 (#2416).
- b2a07f0: Keep MathJS JSON tags on compatibility-owned values without changing the native JSON key when the shim loads.
- 206ed15: Expose RangeNode and ParenthesisNode instance types, infer their child nodes, and narrow unknown expressions with their type guards.
- eb32a5e: Correct instance type guards, factory dependency inference, and matrix and arithmetic declarations.
- b94ac02: Match MathJS solveODE signature metadata and mixed Array and Matrix dispatch.
- 4590a7b: Match the named MathJS Index constructor and enumerable prototype shape.
- 84a82cb: Share sparse elementwise traversal through native MathTS.
- b8be4ff: Round inexact BigNumber powers with exponent ±0.5 natively from the exact integer root when the result provably equals Decimal's.
- c18657d: Report the MathJS error for selected median absolute deviation on empty compatibility matrices.
- fc493dc: Retain Unit results for medians, accept mixed numeric medians, and infer array element types for modes.
- d9b3c20: Expose PolarCoordinates and accept polar coordinates in named and configured complex conversions.
- d9b3c20: Expose MathType as the union of MathScalarType and MathCollection for TypeScript consumers.
- ebd7288: Match public Range prototype properties and result ownership while retaining the native range cache.
- Updated dependencies [2bcf965]
- Updated dependencies [1db8f5a]
- Updated dependencies [86500a9]
- Updated dependencies [b75e51c]
- Updated dependencies [8c87b43]
- Updated dependencies [3774cae]
- Updated dependencies [1620594]
- Updated dependencies [022bfe4]
- Updated dependencies [69921e3]
- Updated dependencies [20ccbf2]
- Updated dependencies [8d39d1d]
- Updated dependencies [18dc341]
- Updated dependencies [dcb0ffb]
- Updated dependencies [d42f47c]
- Updated dependencies [cf19efe]
- Updated dependencies [e0dadb0]
- Updated dependencies [dcb0ffb]
- Updated dependencies [9ab885c]
- Updated dependencies [79f310c]
- Updated dependencies [290a140]
- Updated dependencies [b5c3a08]
- Updated dependencies [ec7fd7b]
- Updated dependencies [18dc341]
- Updated dependencies [b86c8ab]
- Updated dependencies [0c49a8a]
- Updated dependencies [6161427]
- Updated dependencies [f8121e1]
- Updated dependencies [5927253]
- Updated dependencies [f207f7e]
- Updated dependencies [c6a4fa3]
- Updated dependencies [2f8db2b]
- Updated dependencies [2d841de]
- Updated dependencies [dcb0ffb]
- Updated dependencies [0b9aac1]
- Updated dependencies [e8cb640]
- Updated dependencies [29e26c0]
- Updated dependencies [0b1a495]
- Updated dependencies [a00cd83]
- Updated dependencies [98ee4a0]
- Updated dependencies [dcb0ffb]
- Updated dependencies [81a0d18]
- Updated dependencies [4849863]
- Updated dependencies [97f8195]
- Updated dependencies [f712d08]
- Updated dependencies [0c31994]
- Updated dependencies [cbd5fc1]
- Updated dependencies [aaf063e]
- Updated dependencies [78851af]
- Updated dependencies [8bda2e3]
- Updated dependencies [b6ff213]
- Updated dependencies [08c99f6]
- Updated dependencies [37dd8a8]
- Updated dependencies [2355d55]
- Updated dependencies [94adbfe]
- Updated dependencies [8900e2a]
- Updated dependencies [06c0267]
- Updated dependencies [b5b703f]
- Updated dependencies [b42cafd]
- Updated dependencies [8e10287]
- Updated dependencies [b4ecc69]
- Updated dependencies [74b1ee6]
- Updated dependencies [7b5b899]
- Updated dependencies [552e3d5]
- Updated dependencies [41819c8]
- Updated dependencies [9701fdc]
- Updated dependencies [80b5234]
- Updated dependencies [5e3dbc3]
- Updated dependencies [e14eec8]
- Updated dependencies [3c9486e]
- Updated dependencies [bbb98f2]
- Updated dependencies [3fb1416]
- Updated dependencies [2d841de]
- Updated dependencies [714ec07]
- Updated dependencies [df5970b]
- Updated dependencies [ebc2851]
- Updated dependencies [c6d0432]
- Updated dependencies [fedf505]
- Updated dependencies [6424bc2]
- Updated dependencies [c4d21a3]
- Updated dependencies [e4692dd]
- Updated dependencies [9273d01]
- Updated dependencies [6a9b521]
- Updated dependencies [fee64b5]
- Updated dependencies [c8d9c9a]
- Updated dependencies [88ef130]
- Updated dependencies [60c5d29]
- Updated dependencies [977395b]
- Updated dependencies [8d59fe9]
- Updated dependencies [7f076f4]
- Updated dependencies [26a1d1d]
- Updated dependencies [7af1b31]
- Updated dependencies [06d6041]
- Updated dependencies [8720bd9]
- Updated dependencies [b7745a5]
- Updated dependencies [432a0b0]
- Updated dependencies [7e9dd64]
- Updated dependencies [d1d604c]
- Updated dependencies [0101773]
- Updated dependencies [bbb4f53]
- Updated dependencies [1a810ee]
- Updated dependencies [3752674]
- Updated dependencies [efeb410]
- Updated dependencies [6868b57]
- Updated dependencies [b778195]
- Updated dependencies [dcb0ffb]
- Updated dependencies [b03622e]
- Updated dependencies [1c7c327]
- Updated dependencies [c77aae6]
- Updated dependencies [579ffbb]
- Updated dependencies [a20fd3d]
- Updated dependencies [b7de0d6]
- Updated dependencies [38cfbce]
- Updated dependencies [1c7c327]
- Updated dependencies [d61f604]
- Updated dependencies [faf8abb]
- Updated dependencies [6809679]
- Updated dependencies [0e4815f]
- Updated dependencies [01620eb]
- Updated dependencies [c3ac7b9]
- Updated dependencies [7dd41b6]
- Updated dependencies [f336a14]
- Updated dependencies [0f77acd]
- Updated dependencies [70fab7b]
- Updated dependencies [9f52410]
- Updated dependencies [88f1d5d]
- Updated dependencies [2fd4fd1]
- Updated dependencies [bfa8c78]
- Updated dependencies [4a59148]
- Updated dependencies [ab0c97c]
- Updated dependencies [c102550]
- Updated dependencies [7f11480]
- Updated dependencies [216a765]
- Updated dependencies [72a9891]
- Updated dependencies [6b9bbba]
- Updated dependencies [4f3138b]
- Updated dependencies [7d8e919]
- Updated dependencies [12aa276]
- Updated dependencies [ed68463]
- Updated dependencies [be029e0]
- Updated dependencies [892fd69]
- Updated dependencies [2d841de]
- Updated dependencies [e6f5401]
- Updated dependencies [64c0cec]
- Updated dependencies [d3b4826]
- Updated dependencies [98094c3]
- Updated dependencies [c7a8db6]
- Updated dependencies [9701fdc]
- Updated dependencies [7e9dd64]
- Updated dependencies [c5c2b99]
- Updated dependencies [3f14de9]
- Updated dependencies [dcb0ffb]
- Updated dependencies [2c6a1d4]
- Updated dependencies [5c2fccb]
- Updated dependencies [6aaf0dc]
- Updated dependencies [ad7714c]
- Updated dependencies [5abe71e]
- Updated dependencies [f1fa5ef]
- Updated dependencies [b425364]
- Updated dependencies [de5aa01]
- Updated dependencies [8be374c]
- Updated dependencies [9fb456a]
- Updated dependencies [2bd5665]
- Updated dependencies [ff586ee]
- Updated dependencies [e09df7e]
- Updated dependencies [5a68eda]
- Updated dependencies [f151e6a]
- Updated dependencies [5307163]
- Updated dependencies [2b22295]
- Updated dependencies [884b66d]
- Updated dependencies [76f7a5b]
- Updated dependencies [93c6821]
- Updated dependencies [a37e89c]
- Updated dependencies [195bc6e]
- Updated dependencies [ced6896]
- Updated dependencies [d433ff8]
- Updated dependencies [376a32c]
- Updated dependencies [b03622e]
- Updated dependencies [ad8bcea]
- Updated dependencies [cdd3eaa]
- Updated dependencies [d09a796]
- Updated dependencies [38b8004]
- Updated dependencies [dcb0ffb]
- Updated dependencies [59a9656]
- Updated dependencies [dcb0ffb]
- Updated dependencies [4204569]
- Updated dependencies [79f310c]
- Updated dependencies [898069d]
- Updated dependencies [e01bb6f]
- Updated dependencies [e8ca6d4]
- Updated dependencies [e669b15]
- Updated dependencies [81a0d18]
- Updated dependencies [dcb0ffb]
- Updated dependencies [dcb0ffb]
- Updated dependencies [38990ad]
- Updated dependencies [03bed3f]
- Updated dependencies [b089126]
- Updated dependencies [957933f]
- Updated dependencies [e3c8bbc]
- Updated dependencies [ceed46f]
- Updated dependencies [2ea38f4]
- Updated dependencies [a0da535]
- Updated dependencies [2d841de]
- Updated dependencies [b6ac8bc]
- Updated dependencies [3256ccd]
- Updated dependencies [84a82cb]
- Updated dependencies [e3bf75d]
- Updated dependencies [6321c2e]
- Updated dependencies [80243cb]
- Updated dependencies [f3f09d5]
- Updated dependencies [75b9cf7]
- Updated dependencies [c345284]
  - @danielsimonjr/mathts-functions@0.90.0
  - @danielsimonjr/mathts-expression@0.15.0
  - @danielsimonjr/mathts-core@0.31.0
  - @danielsimonjr/mathts-statistics@0.6.0
  - @danielsimonjr/mathts-matrix@0.14.0
  - @danielsimonjr/mathts-parallel@0.12.3
  - @danielsimonjr/mathts-geometry@0.2.0
  - @danielsimonjr/mathts-numbers@0.3.0

## 0.7.25

### Patch Changes

- 1fa2ede: Add MathJS-compatible toVector, isFinite, and expm1 methods on complex numbers.
  Add acot, asec, and acsc instance methods with the MathJS real-axis and origin conventions.
- 1fa2ede: Support reading and replacing indexed subsets of sparse compatibility matrices while preserving sparse storage.
- Updated dependencies [1fa2ede]
- Updated dependencies [1fa2ede]
  - @danielsimonjr/mathts-core@0.30.3
  - @danielsimonjr/mathts-functions@0.89.22

## 0.7.24

### Patch Changes

- ba839d1: Support fraction negation and exact ratio, mixed-number, and continued-fraction representations through the MathJS instance methods.
- ba839d1: Infer Unit results from scalar calls to unit, including when composing them with sqrt and other unit operations.
- Updated dependencies [ba839d1]
  - @danielsimonjr/mathts-core@0.30.2

## 0.7.23

### Patch Changes

- 792a54b: Match MathJS matrix formatting and support swapping rows in place on dense and sparse compatibility matrices.
- 792a54b: Report the public DenseMatrix and SparseMatrix names from typeOf for compatibility matrices.
  Compare matrix contents in compareNatural and use the public storage type to break ties.
- Updated dependencies [792a54b]
- Updated dependencies [792a54b]
  - @danielsimonjr/mathts-functions@0.89.21

## 0.7.22

### Patch Changes

- f3ba0d6: Restore MathJS ranges, indices, and expression nodes with the default compatibility JSON reviver.
- f3ba0d6: Match the MathJS JSON representation of fractions and BigNumbers when using the compatibility replacer.
- f3ba0d6: Support unit operands in square roots, squares, and cubes, and complex operands in expm1.
- Updated dependencies [f3ba0d6]
  - @danielsimonjr/mathts-functions@0.89.20

## 0.7.21

### Patch Changes

- 55d5ee9: Match the MathJS log-gamma domain for negative real values and infinite inputs.
- 55d5ee9: Accept numeric text in multiplication and beside array and matrix operands in addition and multiplication.
- 55d5ee9: Use MathJS dispatch for arg, conj, im, and re with real values, fractions, and collections.
- 55d5ee9: Accept MathJS mixed, repeating, and colon notation when parsing fraction strings.
- Updated dependencies [55d5ee9]
- Updated dependencies [55d5ee9]
- Updated dependencies [55d5ee9]
  - @danielsimonjr/mathts-functions@0.89.19

## 0.7.20

### Patch Changes

- a46575c: Use the MathJS floating-point fraction approximation for the compatibility fraction factory.
- a46575c: Support negative integer powers of invertible matrices through the MathJS compatibility entry points.
- a46575c: Match MathJS text comparison dispatch for strings, arrays, and matrices in compatibility instances and named functions.
- a46575c: Use the MathJS default engineering offset for toBest in compatibility entry points and dependency bundles.
- a46575c: Match MathJS natural ordering of unit quantities by normalized value or unit name.
- a46575c: Accept numeric strings in MathJS-compatible scalar addition and expressions.
- Updated dependencies [a46575c]
- Updated dependencies [a46575c]
- Updated dependencies [a46575c]
- Updated dependencies [a46575c]
  - @danielsimonjr/mathts-functions@0.89.18

## 0.7.19

### Patch Changes

- f14d001: Accept MathJS string infinity norm orders for vectors and the positive infinity norm order for matrices.
- f14d001: Expose the named MathJS documentation catalog and add help entries for fraction numerator and denominator.
- f14d001: Expose MathJS factory bundles for permutations, Catalan numbers, multinomial coefficients, Stirling numbers of the second kind, and Bell numbers.
- f14d001: Accept preferred unit lists and a display offset in the default MathJS-compatible toBest.
- f14d001: Expose selected MathJS Fourier transform, inverse Fourier transform, and matrix square-root dependency bundles.
- f14d001: Expose selected MathJS eigenvalue, norm, rotation, Schur, Sylvester, Lyapunov, matrix exponential, and Riemann zeta factory bundles. Match MathJS class factory metadata in the dependency catalog.
- f14d001: Support complex arguments and an optional logarithm base in the default MathJS-compatible log1p.
- f14d001: Support unit-valued operands in the default MathJS-compatible cube root and rounding to a target unit.
- f14d001: Expose selected MathJS gamma and factorial factory bundles with BigNumber precision and input handling.
- f14d001: Expose MathJS JSON reviver and version factory bundles. Selected instances report the installed MathTS compatibility package version.
- f14d001: Expose MathJS factory bundles for median, median absolute deviation, variance, standard deviation, quantiles, and their applicable expression transforms.
- f14d001: Expose selected MathJS correlation, extended greatest common divisor, and modular inverse factory bundles.
- f14d001: Preserve MathJS display unit prefixes on physical constants imported by name or read from a compatibility instance. Use BigNumber magnitudes when a compatibility instance is configured for BigNumber arithmetic.
- f14d001: Expose MathJS factory bundles for solving linear systems by LU factorization and for solving ordinary differential equations.
- f14d001: Resolve the compatibility package version as a symbol in expressions.
- f14d001: Expose MathJS expression simplification, symbolic equality, differentiation, and rationalization factory bundles. Selected parsers register string-to-node conversion with their own typed dispatcher.
- Updated dependencies [f14d001]
- Updated dependencies [f14d001]
- Updated dependencies [f14d001]
- Updated dependencies [f14d001]
- Updated dependencies [f14d001]
- Updated dependencies [f14d001]
- Updated dependencies [f14d001]
- Updated dependencies [f14d001]
- Updated dependencies [f14d001]
- Updated dependencies [f14d001]
- Updated dependencies [f14d001]
- Updated dependencies [f14d001]
- Updated dependencies [f14d001]
  - @danielsimonjr/mathts-functions@0.89.17
  - @danielsimonjr/mathts-expression@0.14.5

## 0.7.18

### Patch Changes

- 057ba46: Expose MathJS expression transform factories for map, filter, and forEach.
- 057ba46: Expose MathJS factory bundles for filter frequency response, Kullback–Leibler divergence, and integer compositions.
- 057ba46: Expose MathJS expression transform factories for min, max, sum, cumsum, mean, and mapSlices.
- 057ba46: Expose MathJS expression transform factories for or, bitOr, nullish, column, row, and concat.
- 057ba46: Expose MathJS Parser, parser, Help, and help factory bundles for selected instances.
- 057ba46: Expose MathJS factory bundles for combinations with and without replacement.
- 057ba46: Expose MathJS expression transform factories for and, bitAnd, diff, index, print, range, and subset.
- 057ba46: Expose MathJS factory bundles for bigint, boolean, and string conversions.
- 057ba46: Expose MathJS factory bundles for the Range constructor and JSON replacer.
- 057ba46: Expose MathJS factory bundles for the numerator and denominator of fractions, including nested collections.
- Updated dependencies [057ba46]
- Updated dependencies [057ba46]
- Updated dependencies [057ba46]
- Updated dependencies [057ba46]
- Updated dependencies [057ba46]
- Updated dependencies [057ba46]
- Updated dependencies [057ba46]
- Updated dependencies [057ba46]
  - @danielsimonjr/mathts-functions@0.89.16

## 0.7.17

### Patch Changes

- fa760f9: Expose selected MathJS factories for leafCount, pinv, and zpk2tf. Accept expression strings in leafCount.
- fa760f9: Expose MathJS factory bundles for compiling expressions and taking multiset unions.
- fa760f9: Expose MathJS factory bundles for unit conversion, best-unit selection, splitting measurements across units, and sparse matrix construction.
- fa760f9: Expose the MathJS divide factory bundle, including right division using the injected inverse factory.
- fa760f9: Expose MathJS factory bundles for geometric intersections and symbolic variable resolution.
- fa760f9: Expose MathJS factory bundles for calculating means and finding polynomial roots.
- Updated dependencies [fa760f9]
- Updated dependencies [fa760f9]
- Updated dependencies [fa760f9]
- Updated dependencies [fa760f9]
- Updated dependencies [fa760f9]
- Updated dependencies [fa760f9]
  - @danielsimonjr/mathts-functions@0.89.15

## 0.7.16

### Patch Changes

- 1e8bb2b: Expose 51 selected MathJS 15.2 physical constant factory bundles with the values and units supplied by MathJS.
- Updated dependencies [1e8bb2b]
  - @danielsimonjr/mathts-functions@0.89.14

## 0.7.15

### Patch Changes

- 96c3d0d: Expose selected MathJS factory bundles for matrix powers and decompositions, units, expression parsing, and evaluation. Honor the matrix factory when selected assignment nodes update arrays.
- Updated dependencies [96c3d0d]
  - @danielsimonjr/mathts-functions@0.89.13

## 0.7.14

### Patch Changes

- 22f4d3e: Expose the selected MathJS multiply factory and its dependency bundle for scalar, vector, dense, and sparse multiplication.
- Updated dependencies [22f4d3e]
  - @danielsimonjr/mathts-functions@0.89.12

## 0.7.13

### Patch Changes

- e9c3b59: Expose selected MathJS dependency bundles for minimum, maximum, cumulative sum, sum, product, count, and symmetric difference.
- Updated dependencies [e9c3b59]
  - @danielsimonjr/mathts-functions@0.89.11

## 0.7.12

### Patch Changes

- c38f2cc: Expose selected MathJS dependency bundles for QR and LUP decompositions, the sparse accumulator, and the Fibonacci heap.
- 8a05164: Expose selected MathJS dependency bundles for 13 expression node constructors.
- c38f2cc: Expose selected MathJS dependency bundles for index construction, immutable matrices, set operations, rows, and columns.
- Updated dependencies [c38f2cc]
- Updated dependencies [8a05164]
- Updated dependencies [c38f2cc]
  - @danielsimonjr/mathts-functions@0.89.10

## 0.7.11

### Patch Changes

- e649d66: Expose MathJS dependency bundles for triangular solves, range generation, distance, log1p, and Bernoulli numbers.
- cd4f430: Expose selected MathJS factory bundles for bignumber, fraction, complex, and numeric conversions.
- cd4f430: Expose more selected MathJS arithmetic and matrix factories, including scalar division, elementwise division, logarithms, and roots.
- Updated dependencies [e649d66]
- Updated dependencies [cd4f430]
- Updated dependencies [cd4f430]
  - @danielsimonjr/mathts-functions@0.89.9

## 0.7.10

### Patch Changes

- aafaf92: Expose native MathJS factory bundles for rounding, modular arithmetic, matrix construction, sorting, and set size.
- 602aec8: Expose MathJS factory bundles for Chain, chain, and ResultSet.
- Updated dependencies [aafaf92]
- Updated dependencies [602aec8]
  - @danielsimonjr/mathts-functions@0.89.8

## 0.7.9

### Patch Changes

- 9ed1bee: Expose native MathJS dependency bundles for mode and mapSlices, including empty-input errors and injectable dimension validation.
- 75fc560: Expose the MathJS number factory and dependency bundle, including signed word-size literals, radix fractions, and JSON revival.
- Updated dependencies [9ed1bee]
- Updated dependencies [75fc560]
  - @danielsimonjr/mathts-functions@0.89.7

## 0.7.8

### Patch Changes

- b6915dd: Expose more native MathJS factory bundles for bit shifts, matrix operations, comparisons, and numeric functions.
- c71620c: Expose native MathJS dependency bundles for binary, hexadecimal, and octal formatting and cube roots.
- Updated dependencies [b6915dd]
- Updated dependencies [c71620c]
  - @danielsimonjr/mathts-functions@0.89.6

## 0.7.7

### Patch Changes

- 3ae5e5d: Expose native MathJS factory bundles for matrix creation and manipulation.
- 3ae5e5d: Expose native MathJS dependency bundles for binary operations, comparisons, and numeric predicates.
- 3ae5e5d: Expose MathJS addition and subtraction factories for selected scalar and matrix instances.
- Updated dependencies [3ae5e5d]
- Updated dependencies [3ae5e5d]
- Updated dependencies [3ae5e5d]
  - @danielsimonjr/mathts-functions@0.89.5

## 0.7.6

### Patch Changes

- 59fd216: Expose selected scalar arithmetic, comparison, and numeric factories with their MathJS dependency bundles.
- 59fd216: Accept arrays of factories and bind instance create options to the original factory selection.
- 59fd216: Expose the MathJS sine factory, its dependency bundle, and the class and typed factories it uses.
- fa2f915: Expose native MathJS matrix, comparison, concatenation, and atan2 factory bundles.
- fa2f915: Expose MathJS square-root and negation factory bundles with their declared dependencies.
- fa2f915: Apply instance settings when resolving and invoking functions from selected compatibility factory bundles.
- fa2f915: Expose the MathJS mathematical constant factories and their dependency bundles, including configured precision for selected instances.
- fa2f915: Expose more MathJS collection, formatting, and random factories and their dependency bundles.
- 59fd216: Expose the MathJS trigonometric and hyperbolic factories and their minimal dependency bundles.
- Updated dependencies [59fd216]
- Updated dependencies [59fd216]
- Updated dependencies [59fd216]
- Updated dependencies [fa2f915]
- Updated dependencies [fa2f915]
- Updated dependencies [fa2f915]
- Updated dependencies [fa2f915]
- Updated dependencies [59fd216]
  - @danielsimonjr/mathts-functions@0.89.4

## 0.7.5

### Patch Changes

- 0f1826b: Accept nested expression arrays and expression matrices in compat evaluate and compile, keeping their shape and sharing the supplied scope across expressions.
- e405551: Load custom mathjs factory bundles passed to compat create, including nested bundles with dependencies.
- 158b82c: Expose MathJS constructors, type predicates, fraction helpers, and factory directly from compat.
- 158b82c: Expose a read-only MathJS-compatible global config and the random, randomInt, and pickRandom named imports.
- 0f1826b: Keep each compat instance's custom typed functions, type registrations, and conversions isolated.
- 158b82c: Expose existing MathTS mathematical functions as named imports through the MathJS compatibility package.
- 0f1826b: Provide direct mathjs-style imports for evaluate, compile, parse, Parser, parser, and chain.
- 158b82c: Match MathJS setUnion ordering in compat, including duplicate elements and matrix inputs.
- 158b82c: Expose MathJS physical constants, number predicates, and typed as named imports.
- 158b82c: Bind chain and its Chain constructor to the same instance and expose Chain as a named import.
- Updated dependencies [e405551]
- Updated dependencies [0f1826b]
- Updated dependencies [158b82c]
  - @danielsimonjr/mathts-functions@0.89.3

## 0.7.4

### Patch Changes

- 2e88a10: Match mathjs 15.2 instance constants, including configured BigNumber precision, alternate names, and physical values. Use the same resolved constants for direct calls, interpreted expressions, and compiled expressions. Emit instance configuration changes with previous, current, and changed values.
- 2e88a10: Give compat mathjs-style random, randomInt, and pickRandom streams scoped to an instance. Direct, interpreted, and compiled calls share the same streams and honor changes to randomSeed.
- Updated dependencies [2e88a10]
- Updated dependencies [2e88a10]
  - @danielsimonjr/mathts-functions@0.89.2

## 0.7.3

### Patch Changes

- 7704089: Publish the source changes that were missing from the previous npm versions so that the runtime dependencies expose the contracts used by the functions bundle. Compute determinants, means, and covariances without premature overflow. Apply instance precision to BigNumber arithmetic, simplify exact radical identities before numerical approximation, and clarify errors for untracked autodiff operands.
- Updated dependencies [7704089]
  - @danielsimonjr/mathts-core@0.30.1
  - @danielsimonjr/mathts-matrix@0.13.1
  - @danielsimonjr/mathts-functions@0.89.1

## 0.7.2

### Patch Changes

- 291a3e9: `fraction`, `number` and `transpose` are typed-functions, as in mathjs. As a callback of `map`, `forEach`, `filter`, the `map` and `forEach` methods of a Matrix and of a SparseMatrix, `mapSlices`, `chain` and `evaluate`, each one now reads the value alone. Before, a callback adapter passed the index as the second argument: `map([1, 4], fraction)` threw `Fraction denominator cannot be zero`, and `map(['1', '4'], number)` threw about a unit. The compat `fraction` is the same function, with the no-argument and `undefined` calls that give 0. A call with a type that mathjs rejects now throws a TypeError: `number(undefined)`, `number({})`, `number(complex)`, `fraction(complex)`, `fraction(1, 2, 3)`, `fraction(1, null)` and a `Date` or a typed array as the argument. `transpose()` throws a TypeError too. (Refs #1160)
- Updated dependencies [90ff360]
- Updated dependencies [576726b]
- Updated dependencies [04df2cc]
- Updated dependencies [576726b]
- Updated dependencies [884eada]
- Updated dependencies [576726b]
- Updated dependencies [576726b]
- Updated dependencies [0c124c0]
- Updated dependencies [576726b]
- Updated dependencies [67c9b6f]
- Updated dependencies [291a3e9]
- Updated dependencies [291a3e9]
- Updated dependencies [291a3e9]
- Updated dependencies [90ff360]
- Updated dependencies [576726b]
  - @danielsimonjr/mathts-functions@0.89.0
  - @danielsimonjr/mathts-parallel@0.12.2

## 0.7.1

### Patch Changes

- 33acba1: `std`, `corr`, `skewness`, `kurtosis`, `describe`, the factory 2-norm, `parallelStatStd`, `parallelStatNorm`, the pool `variance` and the statistics that use the same sum now compute the result again with an exact power-of-2 scale when a sum of squares is below 2^-800 or overflows. Before, subnormal squares lost digits: `std([1e-160, 3e-160])` had a relative error of 5.6e-6, and `std` of data of order 1e-170 was 0. `skewness` and `kurtosis` do the same when the third or fourth powers leave the range. `linregress`, `linearRegression`, `partialCorrelation`, the effect sizes, the t tests, `fTest`, `bartlettTest`, `jarqueBera`, `dagostinoTest`, `acf`, `pacf`, `ljungBox`, `distance2D`, `distance3D`, `distanceND` and `gaussianKDE` use the same core helpers. `linregress` and `linearRegression` keep a finite slope when the two scales differ by more than the double range. Core adds `SQUARES_SAFE_MIN`, `ROOT_SAFE_MIN`, `squareSumsKeepDigits`, `powerOfTwoBelow`, `powerOfTwoScaleOf`, `scaleForVariance`, `divideByScale` and `stdFromSquaredDeviations`. Compat `std` and `variance` now use the functions implementations: they honour the dimension argument, the variadic form and BigNumber data, as mathjs does. (Refs #1280)
- a5bc409: `add`, `subtract` and `mod` of two Arrays broadcast like mathjs and NumPy. The axes are right-aligned and an axis of size 1 stretches, so `add([9, 8], zeros([2, 1]))` is `[[9, 8], [9, 8]]` and `add([[1, 2], [3, 4]], [10, 20])` is `[[11, 22], [13, 24]]`. Before, the walk paired the first axes. Shapes that cannot broadcast throw `RangeError`, for example `add([[1, 2, 3]], [1, 2])`. `add(matrix([1, 2]), [[1, 2], [3, 4]])` follows from the same rule. The compat `add` and `subtract` send operands of different sizes to the same function: `create(all).add(matrix([1, 2]), matrix([[1, 2], [3, 4]]))` threw `Matrix dimensions must match` and is now `[[2, 4], [4, 6]]`. (Refs #1302)
- 789a41a: A result matrix takes its size from the operands, not from its nested data. `multiply`, `add` and `subtract` of 0 x 0 matrices keep the size `[0, 0]`, `sparse(zeros(0, 3))` keeps the size 0 x 3, and compat `matrix(x, format)` keeps the size of a native matrix with a zero dimension. `freqz` throws a `RangeError` for a coefficient matrix that is not a vector. Compat `divide` of two native `DenseMatrix` operands gives a native `DenseMatrix`. (Refs #1337)
- 33acba1: The public types of `median`, `mode` and `mad` give the number type for a `readonly number[]` argument, and `median('x')`, `median({})`, `median()`, `mad()`, `mode()` and `mode(array, 0)` are compile errors. A spread of a plain array (`median(...xs)`) no longer compiles: pass the array. `matrix()` and `sparse()` return the new public type `BridgeMatrix`, and `bignumber()` of a scalar returns `BigNumber`. So `median`, `mode`, `mad`, `mean`, `variance` and `std` of `matrix(x)` compile. The statistics functions take the new public type `MatrixValue`. Compat `matrix()` and `sparse()` return the same `BridgeMatrix`. At run time, `mode` of a Matrix inside the argument list throws a `TypeError` in place of the false NaN message. `parallelFFT`, `parallelConv`, `parallelXCorr`, `parallelAutoCorr`, `dct`, `dst`, `hilbertTransform`, `polymul`, `newtonInterp`, `polyFit` and the other callers of the shared sample copy throw a `TypeError` for an array entry with no numeric reading (a nested array such as the column `[[1], [3], [5]]`, an object, `undefined`, a string that is no number). A BigNumber, a Fraction and a numeric string entry still convert, and `''`, `' '`, `true` and `null` read as 0, 0, 1 and 0. `parallelStatStd` and `parallelStatVariance` throw the `TypeError` of `std` for an unknown normalization string. (Refs #964, Refs #1359)
- 789a41a: `expm` of a matrix returns a matrix of the same class and storage. Before, `expm(matrix(A))` returned a native `DenseMatrix` with no `size` method, and `expm(sparse(A))` returned an Array. Now a dense matrix gives a dense matrix, a sparse matrix gives a sparse matrix of its own kind, and an Array gives an Array. A matrix with one or three dimensions now throws the square error with its real size. A matrix that is not square throws a `RangeError` at every site, as in mathjs; before, the same rule threw a plain `Error` at some sites. Each message stays the same, except `eigsh`: an empty input throws `eigsh: dense matrix input must be non-empty`, and a ragged input throws `eigsh: dense matrix input must be square`. A `catch` of `Error` still catches the error. `pinv`, `re`, `im`, `arg` and `setDistinct` of a matrix give a matrix (they gave an Array); `pinv([])` is `[]`, and a 1-D matrix gives a 1-D result. (Refs #1264)
- 8879eea: `matrix(data, format)` checks its format, as in mathjs. A format other than `'dense'`, `'default'` or `'sparse'` throws `Unknown matrix type "foo".` (a boolean is read as a string), and a format that is not a string or boolean throws a `TypeError`. `matrix(sparseMatrix, 'dense')` and `matrix(sparseMatrix, 'default')` return a dense matrix with the same entries; before, they returned the sparse matrix. `matrix(m)` of a matrix, and `matrix(data)` of an Array, give a copy, as in mathjs. (Refs #1284)
- 789a41a: `pow` of a 0 x 0 matrix returns a 0 x 0 matrix of the same kind: `pow([], 2)` is `[]`, and a Matrix gives a Matrix. Before, the call threw `TypeError`. A 0 x 3 matrix throws the square `RangeError`, and the exponent rule (a non-negative integer) holds for an empty matrix too. `pow` and `sqrtm` of a non-empty Matrix now return a Matrix, as mathjs does (a sparse matrix gives a dense matrix); an Array still gives an Array. A call of the `compat` adapter with a native `DenseMatrix` now returns a public `DenseMatrix` for a result with a zero dimension, where it returned `[]` or threw: `sqrtm`, `sylvester`, `kron`, `inv`, `map`, `larger`, `equal` and the factors of `qr`. (Refs #1278)
- 8879eea: `zeros` and `ones` take an Array size, three or more sizes and a format, as in mathjs. `zeros([2, 3, 2])` is a 2 x 3 x 2 Array, `zeros(2, 3, 2)` is a matrix of size [2, 3, 2], `zeros([])` is `[]` and `zeros(2, 2, 'sparse')` is a sparse matrix. `zeros(n)` is still a `number[]` and `zeros(r, c)` is still a native DenseMatrix. (Refs #1288)
- 8879eea: `matrix(undefined)` throws a `TypeError`, as in mathjs, and `matrix(undefined, 'sparse')` does too. Before, an explicit `undefined` data argument gave an empty matrix. A call with no argument, `matrix()`, is still an empty dense matrix, and `matrix(data, undefined)` is still read as no format. (Refs #1284)
- a5bc409: `multiply` takes a 1-D operand, as mathjs does. A vector times a vector is the scalar product (`multiply([1, 2], [3, 4])` is 11, and it conjugates a Complex entry of the left vector, as `dot` does). A matrix times a vector and a vector times a matrix give a vector. A length mismatch throws `RangeError` with the mathjs text, and an operand of 3 or more dimensions throws `Error` with the mathjs text. `evaluate('[1,2]*[3,4]')` gives 11. The compat instance sends a 1-D operand to the same function: `create(all).multiply([[1, 2], [3, 4]], [1, 1])` threw `TypeError` and is now `[3, 7]`. A compat result of a 1-D matrix now has the mathjs shape, not a 1 x n row: `subtract(matrix([3, 4]), 1)` was `[[2, 3]]` and is `[2, 3]`, `multiply(matrix([1, 3, 4]), matrix([[-1], [0], [-2]]))` was `[[-9]]` and is `[-9]`, and `multiply(matrix([-3, 4, 4]), matrix([0, -4, 0]))` threw and is `-16`. A product with an empty axis follows mathjs: `multiply([[1], [2]], [[]])` threw `TypeError` and is `[[], []]`, and `multiply([[], []], [])` was `[0, 0]` and throws `TypeError`. (Refs #1007)
- Updated dependencies [8879eea]
- Updated dependencies [9cda207]
- Updated dependencies [a7c47d4]
- Updated dependencies [44d5dd0]
- Updated dependencies [b866b34]
- Updated dependencies [a5bc409]
- Updated dependencies [3b2ffe6]
- Updated dependencies [9cda207]
- Updated dependencies [9cda207]
- Updated dependencies [ba1fdea]
- Updated dependencies [2df36db]
- Updated dependencies [33acba1]
- Updated dependencies [c12439a]
- Updated dependencies [a5bc409]
- Updated dependencies [c12439a]
- Updated dependencies [789a41a]
- Updated dependencies [f4df499]
- Updated dependencies [2df36db]
- Updated dependencies [aaa52d3]
- Updated dependencies [8879eea]
- Updated dependencies [3b2ffe6]
- Updated dependencies [33acba1]
- Updated dependencies [f4df499]
- Updated dependencies [b866b34]
- Updated dependencies [6c87a8b]
- Updated dependencies [44d5dd0]
- Updated dependencies [789a41a]
- Updated dependencies [44d5dd0]
- Updated dependencies [a50902c]
- Updated dependencies [789a41a]
- Updated dependencies [a50902c]
- Updated dependencies [a50902c]
- Updated dependencies [4966096]
- Updated dependencies [44d5dd0]
- Updated dependencies [8879eea]
- Updated dependencies [89f1ec7]
- Updated dependencies [c12439a]
- Updated dependencies [789a41a]
- Updated dependencies [aaa52d3]
- Updated dependencies [a7c47d4]
- Updated dependencies [3b2ffe6]
- Updated dependencies [a50902c]
- Updated dependencies [3b2ffe6]
- Updated dependencies [a50902c]
- Updated dependencies [3b2ffe6]
- Updated dependencies [8879eea]
- Updated dependencies [aaa52d3]
- Updated dependencies [4966096]
- Updated dependencies [44d5dd0]
- Updated dependencies [6c87a8b]
- Updated dependencies [a50902c]
- Updated dependencies [a50902c]
- Updated dependencies [a5bc409]
- Updated dependencies [9cda207]
- Updated dependencies [8879eea]
- Updated dependencies [a5bc409]
- Updated dependencies [2df36db]
- Updated dependencies [c12439a]
- Updated dependencies [c12439a]
- Updated dependencies [6c87a8b]
- Updated dependencies [44d5dd0]
- Updated dependencies [8879eea]
- Updated dependencies [a5bc409]
- Updated dependencies [ba1fdea]
- Updated dependencies [a5bc409]
- Updated dependencies [b866b34]
- Updated dependencies [6c87a8b]
- Updated dependencies [aaa52d3]
- Updated dependencies [89f1ec7]
- Updated dependencies [b866b34]
- Updated dependencies [89f1ec7]
- Updated dependencies [33acba1]
- Updated dependencies [c12439a]
- Updated dependencies [8879eea]
- Updated dependencies [33acba1]
- Updated dependencies [8879eea]
- Updated dependencies [89f1ec7]
- Updated dependencies [44d5dd0]
- Updated dependencies [a7c47d4]
- Updated dependencies [f4df499]
- Updated dependencies [3b2ffe6]
- Updated dependencies [2df36db]
- Updated dependencies [6c87a8b]
- Updated dependencies [c12439a]
- Updated dependencies [44d5dd0]
- Updated dependencies [2df36db]
- Updated dependencies [aaa52d3]
- Updated dependencies [a7c47d4]
- Updated dependencies [ba1fdea]
- Updated dependencies [4966096]
- Updated dependencies [33acba1]
- Updated dependencies [b866b34]
  - @danielsimonjr/mathts-functions@0.88.0
  - @danielsimonjr/mathts-core@0.30.0
  - @danielsimonjr/mathts-matrix@0.13.0
  - @danielsimonjr/mathts-parallel@0.12.1

## 0.7.0

### Minor Changes

- 5b284e3: A compat instance from `create(all)` no longer exposes the internal names of the functions namespace (#1216). The 80 names are the 64 `factory_*` functions and 16 ALL_CAPS tuning constants (`ARRAY_WORKER_THRESHOLD`, `CAS_BATCH_THRESHOLD`, `CENTRALITY_WORKER_THRESHOLD`, `DEFAULT_MUTATION_WEIGHTS`, `DIST_WORKER_THRESHOLD`, `EVALUATE_SCOPE_OMIT`, `GAUSS_WORKER_THRESHOLD`, `GL4_A`, `GL4_B`, `GL4_C`, `GPU_ELEMENTWISE_OPS`, `GPU_MIN_ELEMENTS`, `GPU_REDUCE_OPS`, `MASS_PROPERTY_SHAPES`, `MUTATE_CONSTANT_NEGATE_PROBABILITY`, `WASM_INTERP_THRESHOLD`). They are gone from `in`, `for...in`, property reads, the `MathInstance` type, `math.chain`, and `math.evaluate` / `math.compile` / `math.parser()`. They stay exported from `@danielsimonjr/mathts-functions`. The list is `compat/src/internal-names.generated.ts`, written by `compat/scripts/gen-internal-names.mjs`; its `--check` in CI fails when the functions namespace adds an internal name that the list does not hold.
  
  Measured on `create(all)`:
  
  |                                            | 0.6.0 (published) | main before this change | this change |
  | ------------------------------------------ | ----------------- | ----------------------- | ----------- |
  | `for...in` names                           | 1406              | 1406                    | 1326        |
  | `Object.keys` names                        | 1406              | 317                     | 317         |
  | the 80 names reachable through `in`        | 80                | 80                      | 0           |
  | the 80 names that `math.evaluate` resolves | 72                | 72                      | 0           |
  | the 80 names that `math.parser()` resolves | 72                | 72                      | 0           |
  
  `EARTH_RADIUS_KM` stays: it is the default radius of `haversine`, a physical constant. The mathjs constants `LN2`, `LN10`, `LOG2E`, `LOG10E`, `SQRT2` and `SQRT1_2` stay. A factory object that you pass to `create` keeps all its names: only a name whose value is the value of the functions namespace is hidden, so `create({ MY_CONST: 5, R: 8.31 })`, `create({ ...all, X1: 7 })` and `create({ ...all, GL4_A: 99 })` keep `MY_CONST`, `R`, `X1` and `GL4_A` as in 0.6.0 (#1250). `math.import({ GL4_A: 5 })` now makes `GL4_A` resolve to 5 in `math.evaluate`; in 0.6.0 it threw `Cannot import "GL4_A": already exists`. The expression scope does not read instance properties, as in 0.6.0: `create({ ...all, GL4_A: 99 }).evaluate('GL4_A')` gave the internal table and now throws `Undefined symbol`.
  
  `math.parser()` of a `create(all)` instance now evaluates with the evaluator of its instance. In 0.6.0 it used the module scope of the functions package, so it resolved the internal names, did not resolve a name from `math.import`, and ignored the instance config (after `math.config({ number: 'BigNumber' })`, `math.parser().evaluate('1/3')` returned a number and now returns a BigNumber). A `parser` that you pass to `create` in your own factory object is not changed.
  
  This change is breaking because 0.6.0 exposes all of these names. No non-breaking path is worth it: the names are tuning constants and internal factories, not mathjs API.
- ba3a7bb: Breaking: the `create(all)` instance holds only the mathjs-parity names as own keys. `compat/src/parity-names.generated.ts` lists the 402 own keys of the mathjs 15.2.0 instance `create(all)`. The compat surface has 317 of them, and these 317 are the own keys (measured: `Object.keys(create(all)).length` is 317). The other 85 names of the list, for example `Unit`, `Complex` and `PI`, are not compat names before or after this change. The other 1089 names are inherited from prototype levels below the instance. Every name stays readable, assignable and enumerable.
  
  Why: V8 keeps an object in fast mode only up to 1020 own properties. The instance had 1406, so every `math.x` read was a dictionary lookup. A read of `math.add` cost 18.0 ns per call on Node 26 and 17.7 ns on Node 22, against 9.5 and 10.6 ns for a detached `add`. Now the instance and each prototype level (at most 900 names) stay fast after creation, after every name is read, after `import` and after `config`. Measured with 2e7 reads of one own name and one name on each level, 3 runs: a read costs 2.4 to 7.2 ns on Node 26 and 4.2 to 10.1 ns on Node 22, against 14.8 to 27.4 ns and 13.4 to 19.0 ns before. The `compat-add` wall-clock gate median went from 1.48 to 1.70 down to 0.49 to 0.57 (3 runs each, Node 26). `tools/test/compat-fast-instance.test.mjs` pins this with `%HasFastProperties`.
  
  Changed behaviour for the inherited names:
  
  - `Object.keys(math)`, `Object.entries(math)`, `Object.values(math)` and `Object.getOwnPropertyNames(math)` give the 317 parity names only.
  - A spread `{ ...math }` and `Object.assign({}, math)` copy the parity names only.
  - `Object.hasOwn(math, name)` and `math.hasOwnProperty(name)` are false for an inherited name.
  - `JSON.stringify(math)` writes the parity names only.
  - `delete math[name]` of an inherited name has no effect: the name stays readable with the same value, and `name in math` stays true. JavaScript gives no hook on `delete` of an inherited property without a proxy, and a proxy puts every read back on a slow path.
  - `math.import(otherInstance)` still throws, with another message: `Cannot import "Chain": already exists` (before: `Factory, Object, or Array expected`).
  - `math.import(otherInstance, { silent: true, override: true })` copies only the own names of `otherInstance`, because `import` reads the own keys of an object. Before, it read all 1406 names.
  - `Object.getPrototypeOf(math)` is the first prototype level, not `Object.prototype`.
  - An assignment to a name of a frozen instance throws a `TypeError`. Before, an assignment to a lazy name such as `det` changed the frozen instance. A sealed or non-extensible instance keeps every name writable, as before.
  - An assignment of an inherited name through an object that inherits from the instance (`Object.create(math)`) defines an own property on that object and leaves the instance unchanged, as before.
  
  Replacements: `for (const name in math)` lists all 1406 names, `name in math` is true for every name, and `math[name]` reads every name. `create(math)` with an instance as input now keeps every name, own and inherited.
  
  `importFactory` of `@danielsimonjr/mathts-functions` now sees an inherited name as an existing name. A factory import of such a name without `override` gives "already exists", as for an own name.
  
  Size: the name list adds to the bundle. `compat/dist/index.js` (the unminified build) goes from 19438 to 26821 bytes, and `tools/test/bundle-budget.json` records the new size.
  
  Fixes #1200

### Patch Changes

- b1977e7: Brand-based type tests accept a value of a second copy of core (#1033). The typed `sum` keeps Complex, BigNumber and Fraction values exact, sums nested arrays and matrices in the pairwise kernel, and sums along a dimension (#1039). The typed `min` and `max`, and `mean`, `variance` and `std`, keep exact types; complex variance uses the conjugate. A 1-D sparse matrix is a column vector. The typed `dot` keeps exact types and conjugates its first argument. A 1-D Matrix keeps its shape when it converts to an Array. New core exports: `pairwiseSumChecked`, `sumSquaredDeviationsChecked` and `pairwiseDotChecked`.
- 8edf4e2: `bignumber` converts an Array or a Matrix element by element, as mathjs does. Before, `bignumber([1, 2])` gave -Infinity, and null, a boolean, a bigint and a Fraction gave ±Infinity. A scalar call keeps the `BigNumber` return type. `bignumber()` still returns 0.
- 680d90a: `eigs` of a matrix with Complex entries keeps the imaginary part of each entry (#1220). The factory scope `complex(x)` built `new Complex(x, undefined)`, so a Complex argument became a Complex that held the entry in `re`, and `abs` read it as its modulus. `complex()` now follows mathjs: no argument or `null` gives 0, it clones a Complex, and it accepts a number, BigNumber, Fraction, bigint, boolean, string, `{re, im}`, `{r, phi}`, `{abs, arg}` and an Array. Before: `eigs([[complex(2,1)]])` gave 2.236 (now 2+i); `eigs([[complex(0,1),0],[0,1]])` gave 1, 1 (now i, 1); `diag(2+i, 5+i)` gave 2.236, 5.099 (now 2+i, 5+i); `[[2+i,1],[0,3]]` gave 2.236, 3 (now 2+i, 3); `[[2,1-i],[1+i,3]]` gave 0.9999999999999991, 4.000000000000001 (now 1.0000000000000002, 4, within 1e-8 of 1 and 4, as mathjs 15.2.0). The public `complex(complexValue)`, `complex({re, im})` and `complex('2+i')` returned a Complex that held the argument in `re`; they now return the Complex. `complex(Matrix)` maps each entry and returns a Matrix. A part of `(re, im)` that is not a number, BigNumber, Fraction, bigint, boolean or numeric string throws a TypeError, as do a single argument of another type (`complex(undefined)`) and a third argument, as in mathjs. `complex(1, undefined)` returned 1 and now throws. The parts of an object convert to numbers. The call shape `(value, index, collection)` converts the value, so `[1, 2].map(complex)` gives 1 and 2. The compat `complex` shim uses the functions `complex` for every input except no argument and a single Complex, which it still returns unchanged; `complex(z, 5)` returned `z` and now throws a TypeError, and a third argument throws.
- d0a18ca: A matrix of a second copy of the matrix package works in every public function (#1041). New export: isNativeMatrix.
- 0ebdaa3: `math.import(otherInstance)` on a compat instance throws one `TypeError` ("import of a math instance is not supported; import its functions (an object of functions or factories) instead"), also when the instance sits inside an array or object, when it comes from another bundled copy of compat (a `Symbol.for('mathts.compat.instance')` brand on the instance's own prototype level marks it), and with `override` or `silent` (Refs #1222). mathjs 15.2.0 throws for every such call too, with messages that depend on the instance content. Before, on main: `create({}).import(create(all))` threw `Signature "Array" is defined twice`; `create(all).import(inst, {override:true})` threw `Factory, Object, or Array expected`; `{silent:true}` threw `Signature "Array" is defined twice`; `create(all).import(create(all))` threw `Cannot import "Chain": already exists`. `import({ T: [1, 2, 3] })` keeps the mathjs message `Factory, Object, or Array expected` (same in mathjs 15.2.0; with `silent` it is skipped). The check reads data properties only, so a getter in the imported object runs once, as before. Plain objects, arrays and factories import as before.
- 852f6e2: Four small numeric defects.
  
  - A number as the data argument of a stable reduction in core (`pairwiseSum`, `pairwiseDot`, `sumSquaredDeviations`, their `Checked` variants, `neumaierSum`, `neumaierCumsum`, `norm2`, `scaledDistance`, `extrema`) now throws a `TypeError` that names the function. A string, and an object whose `length` is not a non-negative integer, throw the same error. Before, `pairwiseSum(0)` and `sumSquaredDeviations(0)` threw `RangeError: Maximum call stack size exceeded`, and `norm2(5)` gave `0` (#1011).
  - `numberVector` rejects a value that is not an array, typed array, array-like or iterable object. The statistics, signal and linear-algebra functions that take a number vector read a number as `[]`. Before, `zscore(5)` was `[]`, `skewness(5)` was `NaN`, `trapz(5)` was `0` and `signTest(5)` was `{ statistic: 0, pValue: 1 }`. Now each throws a `TypeError` that names the function, for example `zscore: expects an array of numbers, got a number` (#1083).
  - The SVD gave wrong singular values for a matrix whose leading column entry is negative with zeros below it, because the Householder helper returned the non-orthogonal `beta = -2` for that column. Before, `norm([[-3,0],[0,1]], 2)` was `9`, and the singular values were `[9, 1]`. Now the norm is `3` and the singular values are `[3, 1]` (NumPy and mathjs). `pinv`, `lowRankApprox` and `svd` rebuild such a matrix correctly. The default `norm` of a matrix was already the spectral norm (`p = 2`), as in mathjs. A new test pins that default, and the fix above corrects its value for such a matrix: `norm([[-3,0],[0,1]])` was `9` and is `3`. `norm([[1,0],[0,2]])` is `2` (#1082, #995).
  - In `parallel`, `parallelMean`, `parallelVariance` and `parallelStd` on the sequential path pass the data to `pairwiseSum` before they read its length. A number now throws the `TypeError` of core. Before, `parallelMean(1)` gave `0` (#1011).
- Updated dependencies [a0945d9]
- Updated dependencies [f97d51c]
- Updated dependencies [354d57b]
- Updated dependencies [c0222fa]
- Updated dependencies [5b09394]
- Updated dependencies [6b4e603]
- Updated dependencies [c5ea0d7]
- Updated dependencies [fe2cf32]
- Updated dependencies [f1a4b33]
- Updated dependencies [b1977e7]
- Updated dependencies [98a54f8]
- Updated dependencies [e233385]
- Updated dependencies [db4818f]
- Updated dependencies [03b5d7a]
- Updated dependencies [1dec729]
- Updated dependencies [d297c16]
- Updated dependencies [ab37729]
- Updated dependencies [52f96d8]
- Updated dependencies [fbc5277]
- Updated dependencies [f88c4bc]
- Updated dependencies [4c361f5]
- Updated dependencies [3f8840c]
- Updated dependencies [4304ad1]
- Updated dependencies [e6c3657]
- Updated dependencies [f0d9581]
- Updated dependencies [d9f3a33]
- Updated dependencies [cb23b66]
- Updated dependencies [0c85f33]
- Updated dependencies [01765bf]
- Updated dependencies [90a75f9]
- Updated dependencies [00c530e]
- Updated dependencies [0c85f33]
- Updated dependencies [98a54f8]
- Updated dependencies [1f8ff61]
- Updated dependencies [9f8cbaf]
- Updated dependencies [5b284e3]
- Updated dependencies [d8b3c68]
- Updated dependencies [24e06d4]
- Updated dependencies [f7a4aa7]
- Updated dependencies [c4ddb8c]
- Updated dependencies [b473e94]
- Updated dependencies [1629b29]
- Updated dependencies [64c9721]
- Updated dependencies [680d90a]
- Updated dependencies [0e2cfea]
- Updated dependencies [67b7cbb]
- Updated dependencies [2771df1]
- Updated dependencies [7975f0b]
- Updated dependencies [b2a29c7]
- Updated dependencies [d0a18ca]
- Updated dependencies [00d8732]
- Updated dependencies [a41228f]
- Updated dependencies [852f6e2]
- Updated dependencies [4312c30]
- Updated dependencies [e08d7df]
- Updated dependencies [9a720bf]
- Updated dependencies [56e8b0f]
- Updated dependencies [1906ed4]
- Updated dependencies [ba3a7bb]
- Updated dependencies [a5a8eff]
- Updated dependencies [3e089aa]
- Updated dependencies [d21f9cc]
- Updated dependencies [3eadf13]
- Updated dependencies [8e50670]
- Updated dependencies [4467c8a]
- Updated dependencies [5ba5401]
- Updated dependencies [dd3cb3b]
- Updated dependencies [aa18779]
- Updated dependencies [a593d34]
- Updated dependencies [3929108]
- Updated dependencies [b799410]
- Updated dependencies [d05f7f4]
- Updated dependencies [4cb2099]
- Updated dependencies [64e1e93]
- Updated dependencies [404e8a4]
- Updated dependencies [073ec8b]
- Updated dependencies [2165c36]
- Updated dependencies [bf0c777]
- Updated dependencies [29cc252]
- Updated dependencies [0c767ba]
- Updated dependencies [6bc82a2]
- Updated dependencies [db3f34f]
- Updated dependencies [d2b506e]
  - @danielsimonjr/mathts-functions@0.87.0
  - @danielsimonjr/mathts-matrix@0.12.0
  - @danielsimonjr/mathts-core@0.29.0
  - @danielsimonjr/mathts-parallel@0.12.0

## 0.6.0

### Minor Changes

- 799b0fe: Compat output matches mathjs for `toString` and scalar trig (#889, #891, #892, #737).
  
  Breaking, visible output changes:
  
  - `Fraction#toString` prints the repeating decimal (`1/3` is now `0.(3)`, `1/2` is `0.5`). `format()` still prints the ratio (`1/3`), and a whole value prints without a denominator (`format(fraction(4, 2))` is `2`, not `2/1`).
  - `Matrix#toString` (matrix package, and the compat dense and sparse matrices) prints the nested-array form through `format()`: `[[1, 2], [3, 4]]` for 2-D, nested brackets for 3-D and more. Entries use `format()`: a Fraction entry prints `1/3` and a string entry prints quoted. The sparse matrix no longer prints the `Sparse Matrix [n x m]` listing from `toString`.
  - `Complex#toString` prints `NaN` when a part is NaN and `Infinity` when a part is infinite, as mathjs does (`log(-Infinity)` prints `Infinity`).
  - The compat instance type has no string index signature: `MathInstance` is the functions namespace plus the compat members. Code that read `math[name]` as `unknown` needs a cast.
  
  Workbook cells keep the ratio form for a Fraction result (`1/3`).
  
  Compat scalar `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `sqrt`, `abs`, `exp` and `log` take a number fast path.
  
  Documented exception: `asin(NaN)`, `acos(NaN)` and `log(NaN)` return a real `NaN` (mathjs returns Complex `NaN`); the printed text is the same.
- b95de8a: **Breaking:** Node 20 is dropped (`engines.node` >=22.12); packed-consumer contract (#886, #888, #890, #893, #905, #912, #914, #916, #930).
  
  Every package sets `engines.node` to `>=22.12`, and CI tests 22.x and 24.x.
  
  Every `exports` entry gains a `default` condition equal to `import`, so `require()` of the ES build works at run time on Node >= 22.12 (`mathts-wasm` has top-level await and stays import-only). Node 22.12 prints an `ExperimentalWarning` for it; 22.13 and later do not. On Node 22.11 and earlier, `require()` reports `ERR_REQUIRE_ESM`; use `import()`. TypeScript accepts the `require()` of these packages from CommonJS under `moduleResolution: nodenext`; `node16` reports TS1471. Issue #736 closed docs-only because its acceptance allowed documenting ESM-only; the `default` condition is the `require(esm)` fix.
  
  Published `.d.ts` files name no Node, workerpool, DOM or WebGPU global, so strict `tsc` with no `@types/node` passes. The `mathts-gpu` handle types are the WebGPU global types when the consumer has them, and interfaces of the package when it has not. `mathts-workerpool` ships a `browser` build (the worker is one classic script), so a bundler pulls no Node builtin into `mathts-compat`. README code fences carry a runtime tag. `functions/evaluate` is not a size saving; use `mathts-expression` for a small bundle.

### Patch Changes

- aa76758: `evaluate('0.75 inch')` and `unit(0.75, 'inch')` store one exact value, and `60 mile/hour` agrees on both paths (#955). The `sin(200 grad)` result moves to the exact value, which is closer to sin(π) = 0.
- 69f09cc: Public factories resolve their own default dependencies. `createParse()` and `createEvaluate()` run with no argument (#883, #924). `createParse(create(all))` builds the AST node constructors on the caller's math scope (#924). The string-to-Node converter on the shared typed instance belongs to `functions`: `createParse` registers none, so `parse` works in every load order (#937). `simplify` tests nodes by their structure, so a node from another parse simplifies like an own node (#937). Caller-supplied dependencies always win. The nodes of `createParse(create(all))` hide the same denylisted names as `math.evaluate` (`import`, `createUnit`, `parse`, ...), and parse reads a config accessor such as compat's `math.config` on each call, so `number: 'BigNumber'` holds. `create(all).typed` has every member of `mathTyped` (`addConversion`, `find`, ...).
- Updated dependencies [59581d0]
- Updated dependencies [a66847e]
- Updated dependencies [9f2eefa]
- Updated dependencies [3e0fb02]
- Updated dependencies [e6a651b]
- Updated dependencies [9188123]
- Updated dependencies [e422aa3]
- Updated dependencies [9f3f5d6]
- Updated dependencies [2635bbb]
- Updated dependencies [2635bbb]
- Updated dependencies [aa76758]
- Updated dependencies [531b343]
- Updated dependencies [9188123]
- Updated dependencies [efa8b4f]
- Updated dependencies [69f09cc]
- Updated dependencies [ece9539]
- Updated dependencies [a1e3395]
- Updated dependencies [799b0fe]
- Updated dependencies [cee43ac]
- Updated dependencies [f89e84d]
- Updated dependencies [2635bbb]
- Updated dependencies [9188123]
- Updated dependencies [203ff66]
- Updated dependencies [b5e7dd8]
- Updated dependencies [b95de8a]
- Updated dependencies [9188123]
  - @danielsimonjr/mathts-functions@0.86.0
  - @danielsimonjr/mathts-matrix@0.11.0
  - @danielsimonjr/mathts-parallel@0.11.0
  - @danielsimonjr/mathts-core@0.28.0

## 0.5.0

### Minor Changes

- 0badf5b: Add mathjs instance methods (`import`, `typed`, `compile`), matrix `subset` via factory bridge, JSON reviver for Unit/BigNumber, and honest migration guide gap table (dogfood G16).
- 39e08ef: Real scalar `log`, `pow`, `nthRoot`, `acosh`, `atanh`, `asin`, and `acos` now match mathjs complex promotion when `predictable` is false. Previously these returned `NaN` for many out-of-domain reals. `predictable: true` preserves real-only `Math.*` results. Compat inverse-trig shims delegate to functions instead of calling `Math.asin` directly.

### Patch Changes

- 17f64da: Fraction `toString` uses decimal form when the denominator is a power of ten (`0.1`), and `toJSON` emits numeric `n` and `d` when they are safe integers. `size` returns a Matrix when `config.matrix` is `Matrix`, including for native dense matrices, and that matrix stringifies as `[2, 3]`. `createUnit` replaces an existing unit only when `{ override: true }` is passed. Unit conversions keep exact rational scales, so `1 L` is `1000 mL`.
- b5f036d: Publish public call overloads generated from the live typed-function signatures (add, abs, sqrt, exp, log, trig, mean, variance, std, det, evaluate), keep them in sync with a failing check, fix `Unit` as a type via interface merge, and stop referencing `@webgpu/types` so consumers resolve WebGPU names from the TypeScript DOM lib.
- 43e2715: G26 dogfood: faster number sort/median, blocked GEMM, packed `lusolve`, compat scalar fast path, wasm sin policy band, SVD README note.
- a07bf29: Packaging P2 (dogfood G29): ship LICENSE in tarballs, homepage/bugs links, `exports['./package.json']`, honest `sideEffects`, JS source maps from tsdown, and workerpool types that typecheck without `@types/node` (via updated `@danielsimonjr/workerpool` patch).
- Updated dependencies [ef236dc]
- Updated dependencies [a85e335]
- Updated dependencies [adcebad]
- Updated dependencies [e4900c1]
- Updated dependencies [17f64da]
- Updated dependencies [e47134f]
- Updated dependencies [0421fec]
- Updated dependencies [8d727a1]
- Updated dependencies [b5f036d]
- Updated dependencies [e817055]
- Updated dependencies [43e2715]
- Updated dependencies [d3313ec]
- Updated dependencies [6c0194b]
- Updated dependencies [0badf5b]
- Updated dependencies [e51c0d5]
- Updated dependencies [7247de3]
- Updated dependencies [25f7ffa]
- Updated dependencies [e7939a7]
- Updated dependencies [5e692c5]
- Updated dependencies [72df4ec]
- Updated dependencies [c4daa21]
- Updated dependencies [a07bf29]
- Updated dependencies [93c6e56]
- Updated dependencies [064c834]
- Updated dependencies [39e08ef]
- Updated dependencies [ca97716]
- Updated dependencies [5a0b2e1]
  - @danielsimonjr/mathts-core@0.27.0
  - @danielsimonjr/mathts-functions@0.85.0
  - @danielsimonjr/mathts-matrix@0.10.1
  - @danielsimonjr/mathts-parallel@0.10.1

## 0.4.52

### Patch Changes

- Updated dependencies [dca8981]
  - @danielsimonjr/mathts-functions@0.84.0

## 0.4.51

### Patch Changes

- Updated dependencies [52e586e]
- Updated dependencies [2f73d66]
- Updated dependencies [ff20f7c]
- Updated dependencies [be1a7de]
  - @danielsimonjr/mathts-functions@0.83.0
  - @danielsimonjr/mathts-core@0.26.0
  - @danielsimonjr/mathts-parallel@0.10.0
  - @danielsimonjr/mathts-matrix@0.10.0

## 0.4.50

### Patch Changes

- Updated dependencies [7dbceb5]
  - @danielsimonjr/mathts-functions@0.82.0

## 0.4.49

### Patch Changes

- Updated dependencies [47dac0f]
- Updated dependencies [790360f]
  - @danielsimonjr/mathts-functions@0.81.0

## 0.4.48

### Patch Changes

- 2b8dc33: Add or correct the doc comments of exported symbols, so the published declarations describe them. `create` in compat now carries its own doc comment. The change is to comments only: the emitted JavaScript is unchanged.
- Updated dependencies [2b8dc33]
  - @danielsimonjr/mathts-functions@0.80.1
  - @danielsimonjr/mathts-matrix@0.9.6

## 0.4.47

### Patch Changes

- Updated dependencies [685a2b4]
  - @danielsimonjr/mathts-functions@0.80.0

## 0.4.46

### Patch Changes

- Updated dependencies [2c631ff]
- Updated dependencies [2c631ff]
- Updated dependencies [2c631ff]
  - @danielsimonjr/mathts-functions@0.79.0
  - @danielsimonjr/mathts-parallel@0.9.0
  - @danielsimonjr/mathts-matrix@0.9.5

## 0.4.45

### Patch Changes

- Updated dependencies [e898069]
  - @danielsimonjr/mathts-functions@0.78.0

## 0.4.44

### Patch Changes

- Updated dependencies [42f3c97]
  - @danielsimonjr/mathts-core@0.25.0
  - @danielsimonjr/mathts-functions@0.77.3
  - @danielsimonjr/mathts-matrix@0.9.4
  - @danielsimonjr/mathts-parallel@0.8.4

## 0.4.43

### Patch Changes

- Updated dependencies [e7a003e]
  - @danielsimonjr/mathts-core@0.24.0
  - @danielsimonjr/mathts-functions@0.77.2
  - @danielsimonjr/mathts-matrix@0.9.3
  - @danielsimonjr/mathts-parallel@0.8.3

## 0.4.42

### Patch Changes

- Updated dependencies [3628d5a]
  - @danielsimonjr/mathts-core@0.23.0
  - @danielsimonjr/mathts-functions@0.77.1
  - @danielsimonjr/mathts-matrix@0.9.2
  - @danielsimonjr/mathts-parallel@0.8.2

## 0.4.41

### Patch Changes

- Updated dependencies [22cb17e]
  - @danielsimonjr/mathts-functions@0.77.0

## 0.4.40

### Patch Changes

- Updated dependencies [5fa92f7]
  - @danielsimonjr/mathts-functions@0.76.0

## 0.4.39

### Patch Changes

- Updated dependencies [c491a7e]
- Updated dependencies [c4ba088]
  - @danielsimonjr/mathts-functions@0.75.0

## 0.4.38

### Patch Changes

- Updated dependencies [05ef781]
- Updated dependencies [3e0e278]
- Updated dependencies [ed1ab85]
  - @danielsimonjr/mathts-functions@0.74.0

## 0.4.37

### Patch Changes

- Updated dependencies [09b4dde]
- Updated dependencies [ac4212b]
- Updated dependencies [6e3a978]
- Updated dependencies [2a6c91d]
- Updated dependencies [2979fc5]
- Updated dependencies [e53b514]
- Updated dependencies [0de3d7a]
- Updated dependencies [c042500]
- Updated dependencies [2fd73e8]
  - @danielsimonjr/mathts-core@0.22.0
  - @danielsimonjr/mathts-functions@0.73.0
  - @danielsimonjr/mathts-matrix@0.9.1
  - @danielsimonjr/mathts-parallel@0.8.1

## 0.4.36

### Patch Changes

- Updated dependencies [8a731dc]
- Updated dependencies [b8d55ee]
- Updated dependencies [b8d55ee]
- Updated dependencies [cb18d71]
- Updated dependencies [67e132f]
- Updated dependencies [1de5cfb]
- Updated dependencies [4245556]
- Updated dependencies [80433ef]
- Updated dependencies [d296f2b]
- Updated dependencies [9f8c4e7]
- Updated dependencies [f312049]
- Updated dependencies [ccb51a6]
- Updated dependencies [b8d55ee]
- Updated dependencies [b8d55ee]
- Updated dependencies [fa0d39c]
- Updated dependencies [b8d55ee]
- Updated dependencies [b8d55ee]
- Updated dependencies [3cb9f92]
  - @danielsimonjr/mathts-functions@0.72.0

## 0.4.35

### Patch Changes

- 78f8a1c: `create()` wraps each function with the instance config on first access instead of wrapping all of them up front. Wrappers are memoized (`math.add === math.add`), `Object.keys(math)` is unchanged, and a frozen instance keeps working (the wrapper is served from a closure when the property cannot be redefined).
- Updated dependencies [78f8a1c]
- Updated dependencies [78f8a1c]
- Updated dependencies [78f8a1c]
- Updated dependencies [78f8a1c]
  - @danielsimonjr/mathts-functions@0.71.0
  - @danielsimonjr/mathts-core@0.21.1
  - @danielsimonjr/mathts-matrix@0.9.0
  - @danielsimonjr/mathts-parallel@0.8.0

## 0.4.34

### Patch Changes

- Updated dependencies [3652c57]
  - @danielsimonjr/mathts-core@0.21.0
  - @danielsimonjr/mathts-functions@0.70.1
  - @danielsimonjr/mathts-matrix@0.8.1
  - @danielsimonjr/mathts-parallel@0.7.1

## 0.4.33

### Patch Changes

- 18f655b: Isolate compat `create(all, config)` from the process-wide functions config via a synchronous `runWithConfig` overlay and a config proxy on the activated factory graph. Fixes audit I-9 (#425).
- Updated dependencies [b1da434]
- Updated dependencies [45d691e]
- Updated dependencies [fa4e463]
- Updated dependencies [c5e752a]
- Updated dependencies [cbabf22]
- Updated dependencies [c7ef24d]
- Updated dependencies [5ec27a9]
- Updated dependencies [8ed70e9]
- Updated dependencies [8b5cac4]
- Updated dependencies [71f8c3c]
- Updated dependencies [c467f72]
- Updated dependencies [2761c87]
- Updated dependencies [1f0c509]
- Updated dependencies [0b085aa]
- Updated dependencies [1203b0f]
- Updated dependencies [ab33deb]
- Updated dependencies [e2be2c7]
- Updated dependencies [156e4ea]
- Updated dependencies [4f8bceb]
- Updated dependencies [a24444b]
- Updated dependencies [9f5a065]
- Updated dependencies [83d8074]
- Updated dependencies [c987ee5]
- Updated dependencies [ec7dcdb]
- Updated dependencies [d7daec0]
- Updated dependencies [7e71f31]
- Updated dependencies [e59fe83]
- Updated dependencies [c4f28d5]
- Updated dependencies [234726f]
- Updated dependencies [a01adf3]
- Updated dependencies [e591145]
- Updated dependencies [3f2d4e5]
- Updated dependencies [af7733a]
- Updated dependencies [19c4ba7]
- Updated dependencies [bcfcff4]
- Updated dependencies [3b240fb]
- Updated dependencies [11c4559]
- Updated dependencies [58fdd7a]
- Updated dependencies [914b9b1]
- Updated dependencies [8e16768]
- Updated dependencies [61d46ad]
- Updated dependencies [9dc97c5]
- Updated dependencies [1806a0a]
- Updated dependencies [37c0fd4]
- Updated dependencies [a6cf17a]
- Updated dependencies [55f6b3a]
- Updated dependencies [d8b1733]
- Updated dependencies [6e7532e]
- Updated dependencies [2fd47ee]
- Updated dependencies [c45524e]
- Updated dependencies [81b76ea]
- Updated dependencies [3400f59]
- Updated dependencies [bf374b0]
- Updated dependencies [0400aa1]
- Updated dependencies [18f655b]
- Updated dependencies [66d5896]
- Updated dependencies [ef55d67]
- Updated dependencies [8b0192c]
- Updated dependencies [5b9bf24]
- Updated dependencies [d305864]
- Updated dependencies [fbd543e]
- Updated dependencies [5dfc421]
- Updated dependencies [936f37e]
- Updated dependencies [e6fd1c2]
- Updated dependencies [f5ffe00]
- Updated dependencies [9ee55f8]
- Updated dependencies [9009676]
- Updated dependencies [d18eed3]
- Updated dependencies [bc74de0]
- Updated dependencies [0c02ffe]
- Updated dependencies [b1bdef8]
- Updated dependencies [468a9d1]
- Updated dependencies [b2a24a0]
- Updated dependencies [1f52df2]
- Updated dependencies [adfa43f]
- Updated dependencies [b802c14]
- Updated dependencies [5b79083]
- Updated dependencies [0902acd]
- Updated dependencies [2fd47ee]
- Updated dependencies [35ef447]
- Updated dependencies [55f6b3a]
- Updated dependencies [01e3d57]
- Updated dependencies [67406a8]
- Updated dependencies [974167d]
- Updated dependencies [5179cec]
- Updated dependencies [fc6c32b]
- Updated dependencies [2b8c5b9]
- Updated dependencies [b24e3ec]
- Updated dependencies [654984e]
- Updated dependencies [f915105]
- Updated dependencies [b540dfd]
- Updated dependencies [58a5ec7]
- Updated dependencies [760114e]
  - @danielsimonjr/mathts-functions@0.70.0
  - @danielsimonjr/mathts-matrix@0.8.0
  - @danielsimonjr/mathts-parallel@0.7.0
  - @danielsimonjr/mathts-core@0.20.0

## 0.4.32

### Patch Changes

- Updated dependencies [61426de]
  - @danielsimonjr/mathts-core@0.19.0
  - @danielsimonjr/mathts-functions@0.69.1
  - @danielsimonjr/mathts-matrix@0.7.9
  - @danielsimonjr/mathts-parallel@0.6.11

## 0.4.31

### Patch Changes

- Updated dependencies [02984be]
  - @danielsimonjr/mathts-functions@0.69.0

## 0.4.30

### Patch Changes

- Updated dependencies [15adc89]
  - @danielsimonjr/mathts-core@0.18.0
  - @danielsimonjr/mathts-functions@0.68.2
  - @danielsimonjr/mathts-matrix@0.7.8
  - @danielsimonjr/mathts-parallel@0.6.10

## 0.4.29

### Patch Changes

- Updated dependencies [f31f5ee]
  - @danielsimonjr/mathts-core@0.17.0
  - @danielsimonjr/mathts-functions@0.68.1
  - @danielsimonjr/mathts-matrix@0.7.7
  - @danielsimonjr/mathts-parallel@0.6.9

## 0.4.28

### Patch Changes

- Updated dependencies [75416dc]
  - @danielsimonjr/mathts-functions@0.68.0

## 0.4.27

### Patch Changes

- Updated dependencies [c9229ac]
  - @danielsimonjr/mathts-functions@0.67.0

## 0.4.26

### Patch Changes

- Updated dependencies [4f6365f]
- Updated dependencies [5b7ca6d]
- Updated dependencies [dad40d9]
- Updated dependencies [07fd902]
- Updated dependencies [8b87618]
  - @danielsimonjr/mathts-functions@0.66.0
  - @danielsimonjr/mathts-core@0.16.0
  - @danielsimonjr/mathts-matrix@0.7.6
  - @danielsimonjr/mathts-parallel@0.6.8

## 0.4.25

### Patch Changes

- 8b0f960: Two type fixes, with no runtime change.
  
  - **`chain()` now type-checks.** `chain(3).add(4).multiply(2).done()` failed to compile: the `Chain` index signature returned `Chain | unknown`, which is `unknown`. `Chain` is now `ChainMethods & ChainUnwrap`, so every function name returns the next `Chain` and `done()`/`valueOf()` still return `unknown`.
  - **`MathJSConfig` declares every key `config()` returns.** The returned object is the merged functions runtime config, but the type listed only five keys, so reading `relTol`, `absTol`, `numberFallback`, `predictable` or `legacySubset` did not compile. `number` also accepts `'bigint'`, which the runtime config supports.
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
  - @danielsimonjr/mathts-matrix@0.7.5
  - @danielsimonjr/mathts-functions@0.65.0
  - @danielsimonjr/mathts-core@0.15.5
  - @danielsimonjr/mathts-parallel@0.6.7

## 0.4.24

### Patch Changes

- a13ce7e: The published `.d.ts` files now carry explicit `.js` extensions on relative imports, so a consumer on `moduleResolution` `node16` or `nodenext` can use them.
  
  Declaration emit runs under `module`/`moduleResolution` `nodenext` (`tsconfig.dts.base.json`). `tsc` copies a relative specifier into the `.d.ts` verbatim and synthesises one for an inferred type, so the emit mode is what decides whether the extension is there. An extensionless relative import in `src` is now a build error instead of a silent consumer break. A NodeNext consumer type check of the packed tarballs reported 60 errors before this change (53 TS2834, 7 TS2709) and reports 0 after it.
  
  `@danielsimonjr/mathts-functions` also imports `Decimal` and `Complex` as named exports of `decimal.js` and `complex.js`. NodeNext resolves those two packages as CommonJS, where the default export is a namespace and not usable as a type (TS2709).
- Updated dependencies [a13ce7e]
  - @danielsimonjr/mathts-core@0.15.4
  - @danielsimonjr/mathts-functions@0.64.3
  - @danielsimonjr/mathts-matrix@0.7.4
  - @danielsimonjr/mathts-parallel@0.6.6

## 0.4.23

### Patch Changes

- 593c70e: The published `.d.ts` files no longer import from `typed-function`, which neither package declares as a dependency. Consumers with `skipLibCheck: false` got TS7016 errors (138 in matrix, 39 in compat), because the import resolved to an untyped `typed-function@4.2.2` copy hoisted by other packages. The typed-function exports now use the `TypedFunction` type that `@danielsimonjr/mathts-core` re-exports, so the declarations resolve through a declared dependency.
- Updated dependencies [593c70e]
  - @danielsimonjr/mathts-matrix@0.7.3

## 0.4.22

### Patch Changes

- Updated dependencies [57c8ffd]
- Updated dependencies [57c8ffd]
- Updated dependencies [57c8ffd]
  - @danielsimonjr/mathts-core@0.15.0
  - @danielsimonjr/mathts-functions@0.64.1
  - @danielsimonjr/mathts-matrix@0.7.2
  - @danielsimonjr/mathts-parallel@0.6.5

## 0.4.21

### Patch Changes

- Updated dependencies [8789126]
  - @danielsimonjr/mathts-functions@0.64.0

## 0.4.20

### Patch Changes

- Updated dependencies [104a1c9]
- Updated dependencies [0592f7b]
  - @danielsimonjr/mathts-core@0.14.1
  - @danielsimonjr/mathts-functions@0.63.0

## 0.4.18

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.61.0

## 0.4.17

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.60.0

## 0.4.16

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.59.0

## 0.4.15

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.58.0

## 0.4.14

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.57.0

## 0.4.13

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.56.0

## 0.4.12

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.55.0

## 0.4.11

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.54.0

## 0.4.10

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.53.0

## 0.4.9

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.52.0

## 0.4.8

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.51.0

## 0.4.7

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.50.0

## 0.4.6

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.49.0

## 0.4.5

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.48.0

## 0.4.4

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.47.0

## 0.4.3

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.46.0

## 0.4.2

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-matrix@0.7.0
  - @danielsimonjr/mathts-functions@0.45.0

## 0.4.1

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.44.0

## 0.4.0

### Minor Changes

- Resolve the deduplication campaign's final decisions: a compat compatibility correction and an internal WasmLoader consolidation.

  **compat (behavior change):** `zeros(n)` and `ones(n)` with a single argument now return a length-`n` **vector** (`[0,0,0]` / `[1,1,1]`), matching mathjs, instead of an `n×n` square matrix. Two-argument `zeros(r, c)` / `ones(r, c)` continue to return an `r×c` matrix. compat's purpose is mathjs compatibility, and the previous square result diverged from mathjs (`math.zeros(3)` is a size-`[3]` vector) — this was a bug. Anyone relying on `zeros(n)` returning a square must now pass `zeros(n, n)`.

  **core / functions / matrix (internal, no runtime behavior change):** the shared WASM-loader logic — the SHA-384 integrity verification (`sha384OfBuffer` / `verifyWasmIntegrity` / `loadWasmManifest`) and packaged-binary resolution (`resolvePackagedWasm` / `defaultWasmLocation`) — was byte-identical in `functions` and `matrix` and is now single-sourced in `@danielsimonjr/mathts-core/internal` (`core/src/wasm-loader.ts`), with each package injecting its own binary/manifest path. The SHA-384 verify-before-instantiate security invariant is preserved byte-for-byte (Node `crypto.createHash('sha384')` / browser `crypto.subtle.digest('SHA-384')`, mismatch throws), node built-ins stay behind lazy dynamic `import()`, and core's browser-safe `.` entry is unaffected. The per-package `WasmLoader` class stays local (distinct AS allocation models).

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.13.0
  - @danielsimonjr/mathts-functions@0.43.2
  - @danielsimonjr/mathts-matrix@0.6.3
  - @danielsimonjr/mathts-parallel@0.6.3

## 0.3.32

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.12.0
  - @danielsimonjr/mathts-functions@0.43.1
  - @danielsimonjr/mathts-matrix@0.6.2
  - @danielsimonjr/mathts-parallel@0.6.2

## 0.3.31

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.43.0
  - @danielsimonjr/mathts-core@0.11.0
  - @danielsimonjr/mathts-matrix@0.6.1
  - @danielsimonjr/mathts-parallel@0.6.1

## 0.3.30

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.42.0

## 0.3.29

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.41.0

## 0.3.28

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-matrix@0.6.0
  - @danielsimonjr/mathts-functions@0.40.1

## 0.3.27

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.40.0

## 0.3.26

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.39.0

## 0.3.25

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.38.0

## 0.3.24

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-matrix@0.5.0
  - @danielsimonjr/mathts-functions@0.37.1

## 0.3.23

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @danielsimonjr/mathts-functions@0.37.0
  - @danielsimonjr/mathts-matrix@0.4.6

## 0.3.22

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.36.0

## 0.3.21

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.35.0

## 0.3.20

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.34.0

## 0.3.19

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.33.0

## 0.3.18

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.32.0

## 0.3.17

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.31.0

## 0.3.16

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.30.0

## 0.3.15

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.29.0

## 0.3.14

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.28.0

## 0.3.13

### Patch Changes

- Updated dependencies [1174c41]
  - @danielsimonjr/mathts-functions@0.27.0

## 0.3.12

### Patch Changes

- Updated dependencies [199da08]
  - @danielsimonjr/mathts-functions@0.26.0

## 0.3.11

### Patch Changes

- Updated dependencies [000679d]
  - @danielsimonjr/mathts-core@0.10.0
  - @danielsimonjr/mathts-functions@0.25.0
  - @danielsimonjr/mathts-parallel@0.6.0
  - @danielsimonjr/mathts-matrix@0.4.5

## 0.3.10

### Patch Changes

- Updated dependencies [397493e]
  - @danielsimonjr/mathts-core@0.9.0
  - @danielsimonjr/mathts-functions@0.24.0
  - @danielsimonjr/mathts-matrix@0.4.4
  - @danielsimonjr/mathts-parallel@0.5.1

## 0.3.9

### Patch Changes

- Updated dependencies [a726fd7]
  - @danielsimonjr/mathts-core@0.8.0
  - @danielsimonjr/mathts-functions@0.23.0
  - @danielsimonjr/mathts-parallel@0.5.0
  - @danielsimonjr/mathts-matrix@0.4.3

## 0.3.8

### Patch Changes

- Updated dependencies [b8bf018]
  - @danielsimonjr/mathts-core@0.7.0
  - @danielsimonjr/mathts-functions@0.22.0
  - @danielsimonjr/mathts-parallel@0.4.0
  - @danielsimonjr/mathts-matrix@0.4.2

## 0.3.7

### Patch Changes

- Updated dependencies [ea044c4]
  - @danielsimonjr/mathts-functions@0.21.0
  - @danielsimonjr/mathts-matrix@0.4.1

## 0.3.6

### Patch Changes

- Updated dependencies [b7784ef]
  - @danielsimonjr/mathts-functions@0.20.0

## 0.3.5

### Patch Changes

- Updated dependencies [abbe883]
  - @danielsimonjr/mathts-functions@0.19.0
  - @danielsimonjr/mathts-matrix@0.4.0

## 0.3.4

### Patch Changes

- Updated dependencies [7c53d7f]
  - @danielsimonjr/mathts-functions@0.18.0

## 0.3.3

### Patch Changes

- Updated dependencies [b78b8bc]
- Updated dependencies [2353e0a]
- Updated dependencies [908f19b]
- Updated dependencies [4b4ccd6]
  - @danielsimonjr/mathts-matrix@0.3.0
  - @danielsimonjr/mathts-functions@0.17.0

## 0.3.2

### Patch Changes

- Updated dependencies [557e27f]
  - @danielsimonjr/mathts-functions@0.16.0

## 0.3.1

### Patch Changes

- Updated dependencies [86f786e]
  - @danielsimonjr/mathts-functions@0.15.0

## 0.3.0

### Minor Changes

- 1df691c: **GC12 — `config()` now drives behavior + compat uses the real functions types.**

  - functions gains a `config()` accessor (`config-api.ts`): read the global runtime config, or pass a partial to merge it. Functions read this shared object live at call time (e.g. `identity`/`range`'s `config.matrix === 'Array'` return-type switch, `zeta`'s `config.relTol`), so `config({ matrix: 'Array' })` genuinely changes results. It is process-global (the functions surface is a singleton), not per-instance like mathjs `create()`.
  - compat's `config()` was **inert** (mutated a private object nothing read); it now forwards to `functions.config`, so `math.config({ matrix: 'Array' })` drives the functions surface, and `create(all, { … })` seeds it.
  - Deleted `compat/src/functions.d.ts` — an outdated ambient `declare module` stub (21 functions) whose own header said "until the functions package has proper .d.ts files." It was **shadowing** the real, complete functions types, so `import * as F` saw an empty namespace (even `F.zeta`/`F.cbrt` were invisible). compat now type-checks against the real 829-export surface. This closes GC12's "widen functions.d.ts" at root cause.

  Config is now process-global: a `delegation` test that asserted per-instance isolation was updated to reflect this (isolation was only ever "true" because config did nothing).

### Patch Changes

- Updated dependencies [1df691c]
- Updated dependencies [f2211c8]
  - @danielsimonjr/mathts-functions@0.14.0

## 0.2.11

### Patch Changes

- Updated dependencies [cb4bebf]
- Updated dependencies [a5b5af6]
  - @danielsimonjr/mathts-core@0.6.0
  - @danielsimonjr/mathts-functions@0.13.2
  - @danielsimonjr/mathts-matrix@0.2.2

## 0.2.10

### Patch Changes

- Updated dependencies [598e72d]
- Updated dependencies [ce8f929]
  - @danielsimonjr/mathts-functions@0.13.0

## 0.2.9

### Patch Changes

- Updated dependencies [779fcde]
- Updated dependencies [583817d]
- Updated dependencies [538c672]
- Updated dependencies [5f3b401]
  - @danielsimonjr/mathts-functions@0.12.0
  - @danielsimonjr/mathts-core@0.5.0
  - @danielsimonjr/mathts-matrix@0.2.0
  - @danielsimonjr/mathts-parallel@0.3.2

## 0.2.8

### Patch Changes

- Updated dependencies [dc14440]
- Updated dependencies [18871e1]
  - @danielsimonjr/mathts-functions@0.11.0

## 0.2.7

### Patch Changes

- Updated dependencies [dfb1b25]
- Updated dependencies [23642f2]
  - @danielsimonjr/mathts-functions@0.10.0

## 0.2.6

### Patch Changes

- Updated dependencies [5611a77]
- Updated dependencies [25b80ed]
- Updated dependencies [d27e0a5]
- Updated dependencies [c041b4e]
- Updated dependencies [c041b4e]
- Updated dependencies [82bb0b1]
  - @danielsimonjr/mathts-core@0.4.0
  - @danielsimonjr/mathts-functions@0.9.0
  - @danielsimonjr/mathts-matrix@0.1.14

## 0.2.5

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.8.0

## 0.2.4

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.3.1
  - @danielsimonjr/mathts-functions@0.7.0

## 0.2.3

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.6.0

## 0.2.2

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.3.0
  - @danielsimonjr/mathts-functions@0.5.0
  - @danielsimonjr/mathts-matrix@0.1.12

## 0.2.1

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.2.0
  - @danielsimonjr/mathts-functions@0.4.0
  - @danielsimonjr/mathts-matrix@0.1.11

## 0.2.0

### Minor Changes

- - **feat (GC12):** fluent `chain` API — `math.chain(3).add(4).multiply(2).done()`.

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @danielsimonjr/mathts-functions@0.3.0
  - @danielsimonjr/mathts-parallel@0.3.0
  - @danielsimonjr/mathts-matrix@0.1.10

## 0.1.9

### Patch Changes

- `add`/`subtract`/`multiply` are now variadic (mathjs parity): they fold over all arguments instead of dropping the 3rd+ operand. Previously `add(1, 2, 3)` returned `3` and `multiply(2, 3, 4)` returned `6`. Matrix operands and 2-arg calls are unchanged.
- Repin to `@danielsimonjr/mathts-core@^0.1.5` and `@danielsimonjr/mathts-functions@^0.2.8`.

## 0.1.8

### Patch Changes

- Switch inter-package dependencies from exact pins to caret (`^`) ranges so compatible patch releases of MathTS packages propagate without a full-tree republish.

## 0.1.7

### Patch Changes

- Matched-set repin to `@danielsimonjr/mathts-core@0.1.4` (adds BigNumber `toBinary`/`toOctal`/`toHexadecimal`) and updated internal pins.

## 0.1.6

### Patch Changes

- Re-pin `@danielsimonjr/mathts-functions` to `0.2.5` (special-function fixes) for the matched set.

## Unreleased

### Tests

- Raise vitest line coverage of `compat/src/**` to 100% (`shims.ts` 159/159 lines, up from 95%). Added 19 tests across two new files:
  - `tests/coverage-gaps.test.ts` — factory pass-through (same `Fraction`/`BigNumber`/`DenseMatrix`/`SparseMatrix` instance returned unchanged), empty `sparse()` constructor, `det()` edge cases (0x0 empty matrix returns 1, `TypeError` on `SparseMatrix` input, 4x4 singular matrix returns 0 via the LU pivot-underflow path), and `size()` on matrix objects.
  - `tests/delegation.test.ts` — `create(all)` builds a mathjs-compatible instance whose arithmetic/statistics/rounding/type-creation surface delegates to the core types and functions ops, with per-instance config isolation.
- Add a `test:coverage` npm script to `compat/package.json` for parity with sibling packages.

## 0.1.5

### Patch Changes

- Re-pin `@danielsimonjr/mathts-functions` to `0.2.4` (which now ships type declarations) to keep the matched MathTS set on one version.

## 0.1.4

### Patch Changes

- Re-pin `@danielsimonjr/mathts-functions` to `0.2.3` to keep the matched MathTS package set on a single `expression`/`functions` version.

## 0.1.3

### Patch Changes

- Pin internal `@danielsimonjr/mathts-*` dependencies to exact versions instead of `*`, so a matched package set always installs together.
- Rebuilt against `@danielsimonjr/mathts-core@0.1.3`, which restores the missing `Unit` export.

## 0.1.1

### Patch Changes

- e771b4e: Fix all pre-existing build, typecheck, and configuration issues across the monorepo.

  ### assembly/ (WASM)
  - Fix AssemblyScript build: prefix 114 bare math calls with `Math.`, fix abort path in asconfig.json
  - Add 6 missing inverse trig methods to Complex class (asin, acos, atan, asinh, acosh, atanh)
  - Fix complex_pow calling wrong method (pow → powReal for f64 args)

  ### expression/
  - Enable build: fix broken types.ts import, create tsconfig.json, restore build script
  - Copy shared mathjs utils into package, fix 60+ import paths
  - Export missing types (CompiledExpression, StringOptions), clean up unused @ts-expect-error directives

  ### parallel/ + matrix/ + compat/
  - Fix typecheck failures caused by workerpool shipping raw .ts sources
  - Create workerpool type stub (parallel/types/workerpool.d.ts) with full declarations
  - Redirect workerpool resolution via tsconfig paths in all affected packages

  ### All packages
  - Add @types/node to all 7 workspace package devDependencies
  - Add vitest.config.ts to 5 packages missing local test configs
  - Fix missing beforeAll/afterAll imports in ParallelMatrix tests

- Updated dependencies [e771b4e]
  - @danielsimonjr/mathts-core@0.1.1
  - @danielsimonjr/mathts-matrix@0.1.1
  - @danielsimonjr/mathts-functions@0.1.1
  - @danielsimonjr/mathts-parallel@0.1.1
