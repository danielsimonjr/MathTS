# @danielsimonjr/mathts-expression

## 0.16.2

### Patch Changes

- db33d88: Speed up workbook previews and saves, expression evaluation, numeric kernels and WebAssembly operations. Preserve saved edits, dependency values and numeric behavior when reusing cached results.
- Updated dependencies [db33d88]
  - @danielsimonjr/mathts-core@0.33.4

## 0.16.1

### Patch Changes

- 6b248ff: When an expression reads a promise from the scope, or calls a function that returns one, the evaluator observes a rejection. A caller that ignores the result no longer ends the process. A caller that awaits the same promise still receives the rejection or the fulfilled value.
- Updated dependencies [ddceace]
- Updated dependencies [6818948]
- Updated dependencies [ebbc3bb]
- Updated dependencies [4eb63b5]
- Updated dependencies [127063e]
  - @danielsimonjr/mathts-core@0.33.1

## 0.16.0

### Minor Changes

- 134ff20: Implement parity issue #1651: evolution controls of symbolic regression. Add mutation objects (`AbstractMutation`, `OperatorMutation`, `ConstantMutation`, `SimplifyMutation`, `OptimizeMutation`, `BacksolveMutation`, `builtInMutation`), plugins (`AbstractPlugin`, `AdaptiveParsimonyPlugin`, `SimulatedAnnealingPlugin`, `AdaptiveMutationWeightsPlugin`, `MutationBurstPlugin`), `evolution: 'regularized'`, mutation weights, and front and seed migration.
- e4f4f4e: Add constant `parsimony`, custom `complexityOf` hook, `iterations` (`'max-iterations'` stop reason), `cyclesPerGeneration`, `warmupMaxSize` (with optional `effectiveMaxSize` parameter on `scalarGrammarAccepts`), and `(loss, complexity) => boolean` `earlyStop.when` predicate to `searchScalars` / `runScalarSearch` (#1650).
- 134ff20: Implement parity issue #1646: 19 operators for scalar trees and symbolic regression (`ceil`, `floor`, `round`, `sign`, `relu`, `atanh_clip`, `max`, `min`, `mod`, `cond`, `greater`, `greater_equal`, `less`, `less_equal`, `logical_and`, `logical_or`, `clamp`, `fma`, `muladd`), with the new `nary` field of a `ScalarGrammar` and the lookups `getScalarNaryOperator` and `hasScalarNaryOperator`.
- 829878a: Unify the scalar operator registry (`SCALAR_OPERATORS`, `getScalarOperator`, `getScalarUnaryOperator`, `getScalarBinaryOperator`, `hasScalarUnaryOperator`, `hasScalarBinaryOperator`), add `cube`/`erf`/`erfc`/`gamma` rules to `DUAL_UNARY_RULES`, and add 20 smooth/safe unary operators (`inv`, `square`, `cube`, `cbrt`, `neg`, `asin`, `acos`, `asinh`, `acosh`, `atanh`, `erf`, `erfc`, `gamma`, `log1p`, `sqrt_abs`, `log_abs`, `log2_abs`, `log10_abs`, `log1p_abs`, `acosh_abs`) plus binary `pow_abs` for symbolic regression (#1645).
- 134ff20: Implement parity issue #1654: expression specifications and value types for symbolic regression. Add `AbstractExpressionSpec`, `StandardExpressionSpec`, `ComposableExpression`, `TemplateExpression`, `TemplateExpressionSpec`, `templateSpec`, `GraphExpressionSpec`, `scalarDerivative`, `ScalarTypeSpec`, `complexScalarType`, `compileScalarTyped` and `searchTypedScalars`, the option `precision` (16, 32 or 64), and unit strings (`xUnits`, `yUnits`).
- 134ff20: Implement parity issue #1647: user-defined operators for symbolic regression. `defineScalarOperator` registers functions of any number of arguments, `defineScalarOperatorFromFormula('inv(x) = 1/x')` reads a formula, and `scalarOperatorSet` takes operators keyed by arity, as the `operators` option of `SymbolicRegressor` does.
- 9956377: Mathcad worksheets: `parse(text, { worksheet: true })`, `createWorksheet` and `worksheet()`, numeric and symbolic operators, feet-inch, DMS and clock formats, CSV/PRN text and tables with units. A unit name now wins over the scipy constant of the same name in `evaluate`, `5 min` and `1 degree` are units although functions have these names, `2 dBm` is a level of 2 dBm, and compat reads these names as mathjs does (#1711).

### Patch Changes

- 8334a0a: Inline `escapeLatex` in `@danielsimonjr/mathts-expression` (matching `escape-latex@1.2.0` with `preserveFormatting: true`) and remove the `escape-latex` runtime dependency from `@danielsimonjr/mathts-functions` (DR-1, Refs #1804).
- Updated dependencies [7e29a12]
- Updated dependencies [7e29a12]
- Updated dependencies [b6c1673]
- Updated dependencies [903097d]
- Updated dependencies [903097d]
- Updated dependencies [9956377]
- Updated dependencies [829878a]
- Updated dependencies [9956377]
- Updated dependencies [a18eac6]
- Updated dependencies [3daae79]
- Updated dependencies [cd764a6]
- Updated dependencies [a18eac6]
- Updated dependencies [9956377]
- Updated dependencies [cf3396a]
- Updated dependencies [9956377]
  - @danielsimonjr/mathts-core@0.33.0

## 0.15.1

### Patch Changes

- Updated dependencies [c1d3ed6]
- Updated dependencies [525734a]
  - @danielsimonjr/mathts-core@0.32.0

## 0.15.0

### Minor Changes

- 2bcf965: Relational compares and statistics parity with mathjs 15.3.0, and live config tolerance (#1788, #1844).
  
  functions: `equal`, `unequal`, `larger`, `largerEq`, `smaller`, `smallerEq`, `compare`, `equalScalar` and `deepEqual` read `relTol` / `absTol` from the active config (`config()` and a `runWithConfig` overlay) on every call. Two numbers or two BigNumbers that are equal within the tolerance now compare as equal in all of them (`larger(1 + 1e-13, 1)` is `false`, `compare(1 + 1e-13, 1)` is `0`). The `compareNatural` factory orders bigints; `mapSlices` of a one-dimensional matrix returns a scalar callback result as it is.
  
  compat: the relational functions and `min`, `max`, `sum`, `prod`, `mean`, `median`, `mode`, `mad`, `variance`, `std`, `cumsum`, `quantileSeq`, `corr` of a `create(all)` instance give the results and the errors of mathjs 15.3.0.
  
  expression: `std(A, dim, normalization)` and `variance(A, dim, normalization)` read the dimension as one-based, like every other form (it was zero-based when a normalization followed).
- 18dc341: Breaking (#1860): a matrix literal `[...]` in `evaluate`, `compileExpr`, `parse(...).evaluate`, `parser()` and everything built on them follows `config.matrix`: a dense matrix under the default `'Matrix'`, an Array under `'Array'` (process-wide config or a `runWithConfig` overlay), as in mathjs. Before, `evaluate('[1, 2]')` returned an Array. A function with no Matrix signature (`dct`, `distance2D`, `polyFit`, ...) receives the Array form of a matrix argument from an expression. Expression: a nested literal builds one matrix (its rows stay plain). Functions: `matrix(data, format, datatype)` and `matrix(format, datatype)` set the datatype (a matrix argument keeps its own; a sparse result converts its entries to the datatype, as mathjs does); dense and sparse matrices have `rowList()` and `columnList()` (`columns()` is an alias). Compat: an instance revives AST nodes, `Parser`, `Chain`, `Help` and `ResultSet` with its own classes before the native reviver.
- 18dc341: `parser()` returns an instance of the new `Parser` export (`getAll`, `getAllAsMap`, `toJSON`, `Parser.fromJSON`; sandboxed by default, opt-out per parser, a revived parser is sandboxed). A scope function with `rawArgs = true` receives the argument nodes. `reviver` revives the AST nodes, `ResultSet` and `Range`, and keeps a matrix `datatype`. Every function of the native expression namespace (the 17 mathjs functions included), `help` and the type guards are `chain` methods. Expression: `new Parser(options)` passes its options to `evaluate`, `reviveFunctionDefinition`, and expression functions carry `expr`.
- 80b5234: Native packages adopt the error framework (#1799). Breaking for native callers that test the class or the `name` of an error: the expression parser throws `ParseError` (a `SyntaxError` with `offset`, `char`, `line`, `column`, `expression`; `name` is `'ParseError'`), singular-matrix and non-convergence failures throw `NumericError` (codes `SINGULAR_MATRIX`, `NO_CONVERGENCE`, `NUMERIC_OVERFLOW`) and domain failures such as `factorial(-1)` throw `DomainError` (code `DOMAIN_ERROR`), where they threw a plain `SyntaxError` or `Error`. The message text of every site is unchanged; catch by `isMathError(error)` and `error.code`. `core`: the structured form of `DomainError` and `NumericError` takes an optional `message`. `compat` is unchanged for its callers: the new module `error-mapping.ts` turns the native classes back into the plain `SyntaxError` / `Error` of mathjs 15.3.0 at the compat boundaries.
- b03622e: BREAKING: MathTS-owned names no longer carry the `mathjs` name, and the native JSON type key is `mathts` (#1800). No deprecated alias is kept.
  
  Renames: `factory_mathjsCompat` is `factory_compatBridge` (`functions`); the matrix classes `MathJSDenseMatrix` / `MathJSSparseMatrix` are `BridgeDenseMatrix` / `BridgeSparseMatrix`, so `constructor.name` changes; `MathJsInstance` is `MathTSInstance`; the alias `MathJsConfig` of `core/internal` is removed (use `ConfigOptions`) and `createMathjsUnitClass` is `createCompatUnitClass`; `EvaluatePolicy` is `'safe' | 'compat'` (was `'safe' | 'mathjs'`) on `expression`, `parser`, `ast` and `evaluator`; the `createParse` option `mathjsSyntax` is `compatSyntax`.
  
  JSON: `toJSON()` of every native type, and the `replacer` of `functions`, write `{ mathts: 'Complex', ... }` instead of `{ mathjs: 'Complex', ... }` (`numbers` and `units` re-export those types). Every native `reviver` / `fromJSON` reads both keys, so older JSON and JSON written by mathjs still revive. `compat` keeps writing the `mathjs` key and reads both; loading compat selects the `mathjs` key for the whole process, because it shares the native classes.
  
  `docs/migration-guide.md` has the full old-to-new table.
- b7de0d6: Parser, `evaluate`, `compile`, `parser()` and AST node parity with mathjs 15.3.0 (#1786, #1843 rows 1 and 6). compat builds its node classes under an opt-in mathjs policy of the expression package (`compatSyntax: true`: the mathjs member-access rules, tokenizer and LaTeX output); the default of the expression package is unchanged, except that both member-access rule sets refuse `Object.prototype` and `Array.prototype` as a receiver and the default `createParse` builds default-policy nodes even for a scope that carries mathjs-policy node classes. `OperatorNode` lists its own keys in the mathjs order, and `errorTransform` keeps an `IndexError` without an upper bound without one. The compat matrix bridge of functions reports a negative index with the axis length on reads and assignments.
- ff586ee: Typed-package surface exports and decisions (#1567–#1571): `core` exports canonical error classes and lowercase constant aliases; `functions` exports matrix helpers, `ArgumentsError`, and 63 `create*` factory aliases; `expression` exports `docs`, `ResultSet`, Node classes, and `Parser`. Compat adapters restore mathjs 15.3.0 broadcast errors, block `evaluate` `ResultSet` shapes, shared `DimensionError`, and the embedded-docs map. Native typed arithmetic is unchanged (`RangeError` on mismatched vectors). Expression `ResultSet`/parse identity fixes are native **good idea** changes for `instanceof` parity.
- e01bb6f: Function-valued parameters of expression functions, exact binary/octal/hexadecimal literals with a fraction part or a word-size suffix (one reader in core, shared by `number`, `fraction` and `bignumber`), and a bounded `kolmogorovSmirnov2Test` (#1879, #1874).
  
  Breaking: expression method calls are default-deny (a `_` name is never callable; matrices, units, numbers, ResultSet, Arrays, typed arrays and tensors expose only the methods listed in `docs/expressions/security.md`; an Array mutator needs `{ unsafe: true }`), and `partitionSelect` no longer reorders its argument in place.

### Patch Changes

- 6161427: Compat `version` reports the emulated mathjs version (#1581): `version` is `"15.3.0"` on the compat instance, the named export, and the expression scope, and a `compatVersion` named export carries the compat package version; `help('version')` and other doc examples evaluate through the instance evaluator.
  
  Native expression compile looks up scope with `has` then `get`, so an explicit `undefined` binding is not treated as a missing symbol (`evaluate('pi', { pi: undefined })` returns `undefined`). BREAKING: code reading the compat package version from `math.version` must read `compatVersion`.
- f207f7e: Preserve native matrix storage for factorial and dense elementwise arithmetic, map bitwise NOT over native sparse entries, and evaluate lazy bitwise operations on native matrices element by element.
- ebc2851: Apply expression dimension conversion to native dense and sparse matrix arguments.
- c4d21a3: Compat `create(all)` now populates `instance.expression.transform` with all 26 mathjs 15.3.0 transform functions (including `apply`) and mirrors `instance.expression.mathWithTransform` as the full instance function/constant surface with those 26 replaced by their transform versions (#1572). The `mathWithTransform` entries are live getters over the instance, so config-dependent constants (`pi`, the physical constants) stay live; the evaluator keeps its own scope so the built-in typed signatures the expression language relies on are unchanged. `@danielsimonjr/mathts-expression` adds the `createApplyTransform` factory (`expression/src/transform/apply.transform.ts`) — the one-based `apply` transform was never built, which is the root cause of the empty `transform` object — and compat instances expose the typed `expression` property.
- d3b4826: Compute exact quantile locations and interpolation weights for bigint data. Number and bigint partition counts preserve integer or rational results. Explicit BigNumber counts and probabilities request decimal results.
- 98094c3: Render registered unit symbols upright in native expression TeX output.
- f151e6a: Compat `create(all)` matches mathjs **15.3.0** expression behavior by default (#1549, #1556, #1562, #1576, #1580): assignment, in-expression `help` / `config` / `parse` / `evaluate` / `compile` / `parser`, and `ResultSet` block results. Pass `{ safe: true }` on compat `evaluate` / `compile` / `parser` to opt back into the MathTS sandbox. Native `@danielsimonjr/mathts-expression` and `evaluate` from `@danielsimonjr/mathts-functions` stay safe by default (`{ unsafe: true }` opt-out); block statements keep native return semantics (ResultSet is enabled only when `compatBlockResultSet` is in the math scope). Expression assignment compilation fixes index/property scope-binding bugs (security). `createInstanceEvaluator` accepts optional compat-only unsafe-scope bindings without changing default native evaluate. Native bug (#1551): `isPositive` / `isNegative` / `fix` on Fraction now call `isPositive()` / `isNegative()` instead of reading undefined fraction.js `.s` / `.n` fields. Compat `isValuelessUnit('d')` uses an instance-local constructor (`wrapCompatUnitConstructor` in `compat/src/mathjs-unit.ts`) and does not patch the shared core `Unit` class (#1557). G14 PR #1730 owns `Unit.UNITS` / `wrapCompatUnitClass`; this PR owns the constructor wrapper until that lands.
- 59a9656: Expose the mathjs factories through compat's `all` bundle for custom instances.
  Export `num`, `den`, `compile`, and the mathjs type predicates from the functions package.
  Use mathjs scalar signatures for trigonometric, exponential, and counting functions across named imports and instance expressions. Parsed nodes use the instance’s expression bindings. Compat also matches mathjs Unicode tokenization and complex square roots on the real axis.
  Compatibility units now normalize and format readings using the mathjs order of floating-point operations. Native MathTS units retain exact conversion scales.
  Each full compatibility instance keeps its own custom unit definitions for conversion, expressions, and JSON restoration.
  Compatibility combinations follow mathjs floating-point rounding for safe integer inputs. Compatibility xgcd uses mathjs coefficient arithmetic and the configured matrix output.
  Decimal combinations round each multiplication and division at the configured precision. Combinations with replacement use the mathjs range products for number inputs.
  BigNumber exponential and precision formatting now round the significand before choosing notation and account for carries into the next exponent.
- f3f09d5: Correct the types of expression nodes and the Help and Parser constructors.
- Updated dependencies [1db8f5a]
- Updated dependencies [b5c3a08]
- Updated dependencies [81a0d18]
- Updated dependencies [f712d08]
- Updated dependencies [0c31994]
- Updated dependencies [37dd8a8]
- Updated dependencies [2355d55]
- Updated dependencies [06c0267]
- Updated dependencies [8e10287]
- Updated dependencies [74b1ee6]
- Updated dependencies [41819c8]
- Updated dependencies [80b5234]
- Updated dependencies [c6d0432]
- Updated dependencies [7f076f4]
- Updated dependencies [06d6041]
- Updated dependencies [432a0b0]
- Updated dependencies [b03622e]
- Updated dependencies [c77aae6]
- Updated dependencies [faf8abb]
- Updated dependencies [01620eb]
- Updated dependencies [c102550]
- Updated dependencies [2d841de]
- Updated dependencies [e6f5401]
- Updated dependencies [3f14de9]
- Updated dependencies [6aaf0dc]
- Updated dependencies [ff586ee]
- Updated dependencies [b03622e]
- Updated dependencies [59a9656]
- Updated dependencies [e01bb6f]
- Updated dependencies [81a0d18]
- Updated dependencies [957933f]
- Updated dependencies [2d841de]
- Updated dependencies [6321c2e]
  - @danielsimonjr/mathts-core@0.31.0

## 0.14.5

### Patch Changes

- f14d001: Expose the named MathJS documentation catalog and add help entries for fraction numerator and denominator.

## 0.14.4

### Patch Changes

- 96c3d0d: Expose selected MathJS factory bundles for matrix powers and decompositions, units, expression parsing, and evaluation. Honor the matrix factory when selected assignment nodes update arrays.

## 0.14.3

### Patch Changes

- 7704089: Publish the source changes that were missing from the previous npm versions so that the runtime dependencies expose the contracts used by the functions bundle. Compute determinants, means, and covariances without premature overflow. Apply instance precision to BigNumber arithmetic, simplify exact radical identities before numerical approximation, and clarify errors for untracked autodiff operands.
- Updated dependencies [7704089]
  - @danielsimonjr/mathts-core@0.30.1

## 0.14.2

### Patch Changes

- 3b2ffe6: The default expression scope returns a Complex for `sqrt` and `log` of a negative real and for a negative real to a non-integer power, as mathjs does: `sqrt(-4)` is `2i`, `log(-1)` is `πi` and `(-8)^(1/3)` is `1 + 1.732i`. These calls gave `NaN`. An integer power stays real, the real limits `(-0.5)^Infinity` and `(-8)^(-Infinity)` stay 0, and a `NaN` argument stays the number `NaN`.
  
  `Complex.pow` uses the algorithm of complex.js, so `pow` of a Complex equals mathjs bit for bit on core, the typed functions, compat and the evaluators: `sqrt(-4)^2` is `-4` and was `-4 + 4.9e-16i`, `i^2` is `-1`, and `pow(-8, 1/3)` is `1 + 1.732050807568877i` and was `1.0000000000000002 + 1.7320508075688772i`. Many other results change by one unit in the last place. A zero base follows the IEEE 754 pow rules: `0^y` is 0 for `y > 0` and `Infinity` for `y < 0`. mathjs gives `-0 + 0i` for `0^2` and `0 - Infinity i` for `0^(-1)`. Where complex.js computes `Infinity * 0` and gives `NaN + NaN i`, the result keeps the IEEE value: `(1e300 + 1e300i)^2` stays `Infinity + Infinity i`, and `(1e300 + 1e300i)^0.5` is finite (a part above about 2.7e154 made the squares in complex.js overflow). The new methods `Complex.cbrt()` and `Complex.cbrtRoots()` hold the mathjs cube root, and the typed, factory and default-scope `cbrt` of a Complex call them, so all three equal mathjs. (Refs #1086)
- c12439a: Four small defects of the CAS and of the LaTeX output are fixed (Refs #1014; item 3, `symbolicEqual('(x+1)^2', 'x^2+2*x+1')`, is fixed with #1178).
  
  - `factor` of a polynomial with rational coefficients: `factor('x^2/2-1/2')` returned the input. It now returns `(x - 1)*(x + 1)/2`. The factor of the integer polynomial that the common denominator gives is divided by that denominator. `x^2-1/4` gives `(2*x - 1)*(2*x + 1)/4` and `2*x/3-2/3` gives `2*(x - 1)/3`. An irreducible polynomial (`x^2/2+1/2`) is returned as it is. The content path of `factor` also cut a number literal: `2*x/3-2/3` gave `2*(x/3 + -/3)`, `2^3*x+4` gave `2*(^3*x + 2)` and `4*x+2.5*y` gave `2*(2*x + .5*y)`, all with a wrong value. It now returns the input for these. It writes a negative term as `x - 1`, not `x + -1`.
  - `symbolicPartialDerivative('x^2*y', 'x')` returned `d/dx(x^2*y)`. The term reader of the function cannot read a power of the variable with another symbol, so it leaves that placeholder. For such an input the function now returns the derivative of the expression tree: `2 * y * x`. A term that the term reader reads keeps its text.
  - `realRoots([1, -3, 2])` returned `[0.49999999999272404, 1.0000000000218279]`: the bisection stops at a relative bracket width of 1e-10 and returned the middle. Newton steps inside the bracket now polish each root: the result is `[0.5, 1]`, and `[-6, 11, -6, 1]` gives `[1, 2, 3]`. A double root keeps the accuracy of the bisection. The documentation of `realRoots` states the order of the coefficients (ascending), the meaning of `tol` and the order of the roots (ascending, each once). `solve` of a polynomial uses `realRoots`, so its roots are more exact.
  - The LaTeX of an operator that is a command (`\neg`, `\cdot`, `\wedge`, `\mod`) is no longer joined to an operand that starts with a letter: `parse('not true').toTex()` was `\negtrue` and is now `\neg true`. `2*true` gives `2\cdot true`. A digit and a symbol are not changed (`\neg1`, `\neg a`). (Refs #1014)
- 6c87a8b: `quantileSeq` now uses the NumPy `method` for BigNumber, Fraction and Unit data and for a BigNumber probability. Before, these inputs gave the `linear` result for eight of the 13 methods: `quantileSeq([1, 2, 3, 4], bignumber(0.1), 'inverted_cdf')` gave 1.3 and the NumPy result is 1. One plan (`quantilePlan`) now gives the two order statistics and the weight for every type. A BigNumber probability uses exact BigNumber arithmetic.
  
  Every dimension form now accepts a method, an options object, and `sorted` with a method. `quantileSeq([[5, 2], [9, 1]], 0, 'hazen', 1)` threw "Too many arguments" and now gives `[2, 1]`. The expression language passes the method and the options object, and it counts `dim` from one.
  
  A NaN probability gives NaN. A BigNumber NaN probability gives a BigNumber NaN. Before, the result was `undefined`. NumPy raises `ValueError` for a NaN probability, and mathjs returns `undefined`. A probability outside 0 to 1 in a list now throws for every type of value.
  
  (Refs #1130)
- ba1fdea: Safe evaluate returns a matrix of the matrix package. Before, it refused the matrix as a host object, so `inv(A)`, `pinv(A)` and `transpose(A)` threw for a DenseMatrix or SparseMatrix `A` in scope. Inside such a matrix, safe evaluate accepts a typed array only as a plain numeric buffer: a real Float64Array, Float32Array or Int32Array with the exact prototype of its kind and no own property other than its indices. A typed-array subclass now throws at every position, as a result and as the receiver of a method call. Core exports the matrix brand `NATIVE_MATRIX_BRAND` from `/internal`, and the matrix classes and the guard read this one definition. (Refs #1036)
- Updated dependencies [3b2ffe6]
- Updated dependencies [ba1fdea]
- Updated dependencies [33acba1]
- Updated dependencies [789a41a]
- Updated dependencies [3b2ffe6]
- Updated dependencies [b866b34]
- Updated dependencies [789a41a]
- Updated dependencies [3b2ffe6]
- Updated dependencies [3b2ffe6]
- Updated dependencies [b866b34]
- Updated dependencies [89f1ec7]
- Updated dependencies [a7c47d4]
- Updated dependencies [3b2ffe6]
- Updated dependencies [a7c47d4]
- Updated dependencies [ba1fdea]
- Updated dependencies [b866b34]
  - @danielsimonjr/mathts-core@0.30.0

## 0.14.1

### Patch Changes

- d21f9cc: The default evaluator binds the imaginary unit `i`. Its operators and functions take a complex value: `+ - * / ^`, unary minus, `exp`, `sin`, `cos`, `tan`, `sqrt`, `cbrt`, `abs` and `log`. `mod` and `nthRoot` throw a `TypeError` on a complex value, as in mathjs. `trigToExp` now puts parentheses around each argument and each result, handles nested calls, and leaves `asin` and `sinh` unchanged. Its output evaluates to the value of its input (#1025).
- Updated dependencies [fe2cf32]
- Updated dependencies [b1977e7]
- Updated dependencies [fbc5277]
- Updated dependencies [4304ad1]
- Updated dependencies [f7a4aa7]
- Updated dependencies [c4ddb8c]
- Updated dependencies [1629b29]
- Updated dependencies [2771df1]
- Updated dependencies [852f6e2]
- Updated dependencies [9a720bf]
- Updated dependencies [1906ed4]
- Updated dependencies [a5a8eff]
- Updated dependencies [aa18779]
- Updated dependencies [3929108]
- Updated dependencies [404e8a4]
- Updated dependencies [db3f34f]
  - @danielsimonjr/mathts-core@0.29.0

## 0.14.0

### Minor Changes

- 50c506c: Breaking: a radical sign parses as a function call. `√x` is `sqrt(x)` (a `FunctionNode`), not an `OperatorNode`, so `toString()` is `sqrt(2)` and `toTex()` is `\sqrt{2}` (#885). `∛` is `cbrt` and `∜` is `nthRoot(x, 4)`; both work in the expression package alone. The operand of a radical is the operand of unary minus (`√2^2` is `sqrt(2 ^ 2)`), and a radical can be the right operand of implicit multiplication (`2√3`). `·`, `⋅`, `×`, `÷` and `−` are operators. A Unicode mathematical digit is a parse-time `SyntaxError` (#922). mathjs 15.2.0 rejects these symbols; MathTS accepts them as a deliberate superset.
- b95de8a: **Breaking:** Node 20 is dropped (`engines.node` >=22.12); packed-consumer contract (#886, #888, #890, #893, #905, #912, #914, #916, #930).
  
  Every package sets `engines.node` to `>=22.12`, and CI tests 22.x and 24.x.
  
  Every `exports` entry gains a `default` condition equal to `import`, so `require()` of the ES build works at run time on Node >= 22.12 (`mathts-wasm` has top-level await and stays import-only). Node 22.12 prints an `ExperimentalWarning` for it; 22.13 and later do not. On Node 22.11 and earlier, `require()` reports `ERR_REQUIRE_ESM`; use `import()`. TypeScript accepts the `require()` of these packages from CommonJS under `moduleResolution: nodenext`; `node16` reports TS1471. Issue #736 closed docs-only because its acceptance allowed documenting ESM-only; the `default` condition is the `require(esm)` fix.
  
  Published `.d.ts` files name no Node, workerpool, DOM or WebGPU global, so strict `tsc` with no `@types/node` passes. The `mathts-gpu` handle types are the WebGPU global types when the consumer has them, and interfaces of the package when it has not. `mathts-workerpool` ships a `browser` build (the worker is one classic script), so a bundler pulls no Node builtin into `mathts-compat`. README code fences carry a runtime tag. `functions/evaluate` is not a size saving; use `mathts-expression` for a small bundle.

### Patch Changes

- 69f09cc: Public factories resolve their own default dependencies. `createParse()` and `createEvaluate()` run with no argument (#883, #924). `createParse(create(all))` builds the AST node constructors on the caller's math scope (#924). The string-to-Node converter on the shared typed instance belongs to `functions`: `createParse` registers none, so `parse` works in every load order (#937). `simplify` tests nodes by their structure, so a node from another parse simplifies like an own node (#937). Caller-supplied dependencies always win. The nodes of `createParse(create(all))` hide the same denylisted names as `math.evaluate` (`import`, `createUnit`, `parse`, ...), and parse reads a config accessor such as compat's `math.config` on each call, so `number: 'BigNumber'` holds. `create(all).typed` has every member of `mathTyped` (`addConversion`, `find`, ...).
- Updated dependencies [2635bbb]
- Updated dependencies [aa76758]
- Updated dependencies [799b0fe]
- Updated dependencies [b95de8a]
  - @danielsimonjr/mathts-core@0.28.0

## 0.13.0

### Minor Changes

- 6c0194b: Expression lexer and sandbox: `/* */` and `//` comments; `parse("1e")` and `evaluate("1e")` now throw `SyntaxError` (incomplete scientific notation); parenthesis nesting accepts 125 levels per docs; evaluate sanitizes results so host scope objects (e.g. `process`) are not returned by identity; object literals skip forbidden keys at runtime. `substitute` uses resolve + simplifyConstant with constant folding.

### Patch Changes

- fd3cbef: Ship default-wired `parse`, `evaluate`, and one-argument `compileExpression` on the focused parser/evaluator packages so README samples run without the functions barrel.
- a07bf29: Packaging P2 (dogfood G29): ship LICENSE in tarballs, homepage/bugs links, `exports['./package.json']`, honest `sideEffects`, JS source maps from tsdown, and workerpool types that typecheck without `@types/node` (via updated `@danielsimonjr/workerpool` patch).
- 064c834: Bind Unicode `π` and `√` in the default evaluate scope; throw on IEEE numeric literal overflow, including decimals; keep compiler and dispatch symbols (`parse`, `typed`, `createUnit`, `resolve`, and the other forbidden calls) out of the safe evaluate namespace and out of the namespace expression callbacks compile against; fix expression README MathML sample and sandbox docs.
- Updated dependencies [ef236dc]
- Updated dependencies [adcebad]
- Updated dependencies [17f64da]
- Updated dependencies [b5f036d]
- Updated dependencies [7247de3]
- Updated dependencies [e7939a7]
- Updated dependencies [a07bf29]
- Updated dependencies [ca97716]
  - @danielsimonjr/mathts-core@0.27.0

## [Unreleased]

### Minor Changes

- G32a: `/* */` and `//` comments in the lexer; `1e` without exponent is `SyntaxError`; nesting limit 125; evaluate sanitizes return values; object literals skip forbidden keys at parse and eval time.

## 0.12.7

### Patch Changes

- Updated dependencies [2f73d66]
  - @danielsimonjr/mathts-core@0.26.0

## 0.12.6

### Patch Changes

- 2b8dc33: Add or correct the doc comments of exported symbols, so the published declarations describe them. `create` in compat now carries its own doc comment. The change is to comments only: the emitted JavaScript is unchanged.

## 0.12.5

### Patch Changes

- Updated dependencies [42f3c97]
  - @danielsimonjr/mathts-core@0.25.0

## 0.12.4

### Patch Changes

- Updated dependencies [e7a003e]
  - @danielsimonjr/mathts-core@0.24.0

## 0.12.3

### Patch Changes

- Updated dependencies [3628d5a]
  - @danielsimonjr/mathts-core@0.23.0

## 0.12.2

### Patch Changes

- Updated dependencies [09b4dde]
- Updated dependencies [ac4212b]
- Updated dependencies [2a6c91d]
- Updated dependencies [0de3d7a]
- Updated dependencies [2fd73e8]
  - @danielsimonjr/mathts-core@0.22.0

## 0.12.1

### Patch Changes

- 36e8d0c: The scalar subset gains two unary calls: `sqrt` and `atan`. `scalar.call('sqrt', x)` and `scalar.call('atan', x)` lower to themselves; a grammar may list either lowered name in `unary`. No other operator is added.
  
  ---
  
  '@danielsimonjr/mathts-functions': patch
  ---
  
  `evaluateScalar`, `compileScalar`, and `compileScalarGradient` support the scalar calls `sqrt` and `atan`, using the existing MathTS functions and the existing `DUAL_UNARY_RULES` derivative rules. The gradient batch uses the same primal row mask as `compileScalar`; non-finite partials become `NaN` in `grad` and do not drop rows from the fitter's loss. `scalar-node-bridge` lowered names are derived from `SCALAR_FUNCTION_LOWERING`. Dimension inference: `atan` joins the dimensionless-transcendental set; `sqrt` scales a dimensional argument by one half (the same scaling `^` applies at the literal exponent 0.5) and keeps a dimensionless argument dimensionless.

## 0.12.0

### Minor Changes

- 78f8a1c: MathML parity: `toMathML()` now typesets AccessorNode, ArrayNode, BlockNode, ConditionalNode, FunctionAssignmentNode, IndexNode, ObjectNode and RangeNode (previously escaped `<mtext>`). `evaluate` keeps a bounded (256) LRU of compiled expressions per namespace and parser, so repeated expressions skip parse, validate and compile. Sandbox hardening: `obj?.method()` no longer probes the member with a raw property read; unsafe names (`__proto__`, `constructor`) are rejected through the sandbox helpers. IndexNode converts BigNumber index values explicitly and throws a RangeError for a non-integer instead of truncating. `access` and `assign` TypeErrors name the offending type. Parser operator tables are built once.

### Patch Changes

- Updated dependencies [78f8a1c]
  - @danielsimonjr/mathts-core@0.21.1

## 0.11.1

### Patch Changes

- Updated dependencies [3652c57]
  - @danielsimonjr/mathts-core@0.21.0

## 0.11.0

### Minor Changes

- 4594b6c: Add a ScalarNode structural toolkit: traversal, size, depth, weighted complexity, symbol collection, and a canonical structural key.
- 540691c: Add `enumerateScalars`, `scalarGrammarAccepts`, and grammar/budget types for deterministic bounded scalar expression enumeration (M11).

### Patch Changes

- 5ec27a9: Sprint 2R clone reduction: `setStringSubset` is the single string-assignment body; functions `_setSubstring` delegates to it (mirrors `getStringSubset` / `_getSubstring`).
- 71f8c3c: Add scalarToNode, nodeToScalar, simplifyScalar, and scalarToTex. Expression re-exports the MathNode and StringOptions types those signatures use.
- 45d691e: Drop the unused `typed-function` dependency (upstream 4.x was never imported by these re-export packages).
- dc47a4b: Sprint 2R near-clone reduction: shared `renderRelational` for RelationalNode string/TeX output, `prepareTransformArrayAndCallback` for filter/forEach transform arg compilation, and `scatterArgExtrema` for TapedTensor max/min adjoints. Public APIs unchanged.
- af7733a: Document the ScalarNode toolkit, compileScalar, and the Pareto front with runnable TSDoc examples.
- 49a347a: Fix `scalarComplexity` reading inherited keys of the weight records: a symbol named `constructor` or `toString` returned a function weight and the sum became `NaN`. Weights are now read with the existing own-property helper, so an absent name weighs 1.
- 48becfb: Consolidate shared child-array loop for AST node `map` methods (IndexNode, OperatorNode, FunctionNode, ArrayNode) per Sprint 2R clone batch 3 G4; public API and map behavior unchanged.
- cdec291: Consolidate duplicate expression transform helpers (filter/forEach, cumsum/mapSlices dim shift, and/or/bitwise short-circuit) per Sprint 2R clone batch 1. The shared dim shift also fixes `cumsum`/`mapSlices` with a BigNumber `dim`, which used to throw `dim.minus is not a function`.
- 6e7532e: Sprint 2R clone reduction: shared `assertSameShape` for DualTensor/TapedTensor; unified ConditionalNode/RangeNode render helpers; `getStringSubset` barrel export with shared string subset body for functions `subset`.
- da5e661: Share assignment/object relational node render helpers (clones plan PR-A).
- Updated dependencies [9f5a065]
- Updated dependencies [83d8074]
- Updated dependencies [d7daec0]
- Updated dependencies [19c4ba7]
- Updated dependencies [11c4559]
- Updated dependencies [a6cf17a]
- Updated dependencies [2fd47ee]
- Updated dependencies [9009676]
- Updated dependencies [b1bdef8]
- Updated dependencies [b2a24a0]
- Updated dependencies [1f52df2]
- Updated dependencies [2fd47ee]
  - @danielsimonjr/mathts-core@0.20.0

## 0.10.3

### Patch Changes

- Updated dependencies [61426de]
  - @danielsimonjr/mathts-core@0.19.0

## 0.10.2

### Patch Changes

- Updated dependencies [15adc89]
  - @danielsimonjr/mathts-core@0.18.0

## 0.10.1

### Patch Changes

- Updated dependencies [f31f5ee]
  - @danielsimonjr/mathts-core@0.17.0

## 0.10.0

### Minor Changes

- 75416dc: Add a public scalar-expression builder. `@danielsimonjr/mathts-expression` exports `createScalarBuilder`, `SCALAR_FUNCTIONS`, and `SCALAR_FUNCTION_LOWERING`. `@danielsimonjr/mathts-functions` exports `scalar` and `evaluateScalar`. `ln` lowers to natural `log` and `log` lowers to `log10`. Nodes are built from a typed tree. A formula string is rejected.
  
  Publish `@danielsimonjr/mathts-expression@0.10.0` before `@danielsimonjr/mathts-functions@0.68.0`. The functions package still depends on `@danielsimonjr/mathts-expression` `^0.9.0`, which also matches 0.9.0. Tighten that range to `^0.10.0` in the release so 0.68.0 cannot load an expression package that has no builder.

## 0.9.0

### Minor Changes

- 6e751af: Resolve valueless unit symbols in the expression compiler, so `evaluate('1 km')` matches `unit(1, 'km')`. Names that are already on the math namespace (such as `min`) are unchanged, and a user-scope binding still wins.

### Patch Changes

- Updated dependencies [5b7ca6d]
  - @danielsimonjr/mathts-core@0.16.0

## 0.8.2

### Patch Changes

- 8b0f960: More public type fixes for the expression tree, with no runtime change. Type-checking the package's own tests found them.
  
  - **A `toString`/`toTex`/`toHTML` handler can return `undefined`.** `StringOptions.handler` was typed to return `string`, but the nodes already fall back to their default output when a handler returns `undefined`, and mathjs documents that use: a handler customises some nodes and returns nothing for the rest. The return type is now `string | undefined`.
  - **Every node's `toJSON` returns its exact JSON shape.** `IndexNode`, `OperatorNode`, `ObjectNode`, `ParenthesisNode`, `RangeNode`, `RelationalNode` and `SymbolNode` returned `Record<string, unknown>`, so `IndexNode.fromJSON(node.toJSON())` did not type-check and `json.op` was `unknown`. They now declare their fields, like the other node classes. `RangeNode`'s constructor and `fromJSON` accept `step: null`, which its `toJSON` emits for a range without a step and which the constructor already handled.
- 8b0f960: Public type fixes for the expression tree, with no runtime change.
  
  - **Every node class now has the base `Node` members in its type.** Seven node files (`IndexNode`, `ObjectNode`, `OperatorNode`, `ParenthesisNode`, `RangeNode`, `RelationalNode`, `SymbolNode`) typed their `Node` dependency with a local stub interface. At runtime each class extends the real `Node`, but its declared type inherited only the stub, so `equals`, `traverse`, `evaluate`, `compile` and more were missing and a `SymbolNode` was not assignable to `Node`. They now extend the real `MathNode` type, like the other node classes, and nine `@ts-expect-error`s that existed only because of the stub are gone.
  - **`parse` has precise overloads.** `parse(string)` returns a node and `parse(string[])` returns an array of nodes. The single `string | string[]` signature made every result a `MathNode | MathNode[]` that callers had to narrow.
  - **The `isConstantNode` and `isSymbolNode` guards narrow to shapes that include `value` and `name`.**
- Updated dependencies [8b0f960]
  - @danielsimonjr/mathts-core@0.15.5

## 0.8.1

### Patch Changes

- a13ce7e: The published `.d.ts` files now carry explicit `.js` extensions on relative imports, so a consumer on `moduleResolution` `node16` or `nodenext` can use them.
  
  Declaration emit runs under `module`/`moduleResolution` `nodenext` (`tsconfig.dts.base.json`). `tsc` copies a relative specifier into the `.d.ts` verbatim and synthesises one for an inferred type, so the emit mode is what decides whether the extension is there. An extensionless relative import in `src` is now a build error instead of a silent consumer break. A NodeNext consumer type check of the packed tarballs reported 60 errors before this change (53 TS2834, 7 TS2709) and reports 0 after it.
  
  `@danielsimonjr/mathts-functions` also imports `Decimal` and `Complex` as named exports of `decimal.js` and `complex.js`. NodeNext resolves those two packages as CommonJS, where the default export is a namespace and not usable as a type (TS2709).
- Updated dependencies [a13ce7e]
  - @danielsimonjr/mathts-core@0.15.4

## 0.8.0

### Minor Changes

- 57c8ffd: The parser treats `
  ` as a newline, so CRLF input parses. New `setStringSubset` supports index assignment on strings.

### Patch Changes

- Updated dependencies [57c8ffd]
  - @danielsimonjr/mathts-core@0.15.0

## 0.7.1

### Patch Changes

- 104a1c9: Fix Complex.fromPolar Inf×0 NaN, close expression object-literal sandbox holes, and fail-closed workbook YAML chart-spec parsing.
- Updated dependencies [104a1c9]
  - @danielsimonjr/mathts-core@0.14.1

## 0.6.7

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.13.0

## 0.6.6

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.12.0

## 0.6.5

### Patch Changes

- Arithmetic correctness fixes (BigNumber/Fraction pow/round/equal) + cross-package util consolidation

  **Correctness fixes** (`functions`): three live public-API bugs, fixed at root by delegating the
  rich-type policy cases of the typed dispatchers to core's oracle-pinned scalar primitives:
  - `pow(bignumber(2), 0.5)` returned `1` (silently) — now `1.4142…`; `pow(fraction(3), 2.9)` silently
    floored the exponent to `27` — now `24.19…`.
  - `round(bignumber(-2.5))` returned `-3` — now `-2` (core's type-consistent `halfCeil`).
  - `equal(0.1+0.2, 0.3)` returned `false` (strict `===`) — now `true` (mathjs-parity tolerance via
    `nearlyEqual`; `bigint` stays exact).
    Hot `number`/`bigint` cases remain inline (unchanged, no perf impact). A new equivalence guard
    (fast-check property: typed case ≡ core primitive, + edge corpus) prevents future drift.

  **Consolidation** (`core`/`expression`/`functions`): duplicate mathjs-derived cold utilities
  (factory/string/formatter/array/collection/map) and error classes (`MathjsError`/`DimensionError`/
  `IndexError`) that `expression` and `functions` each carried are now unified on a single
  `@danielsimonjr/mathts-core/internal` canonical, with per-package re-export shims (no public API
  change). Two latent bugs fixed in passing (`ObjectWrappingMap[Symbol.iterator]` type-soundness;
  `sortFactories` now throws on indirect dependency cycles).

- Updated dependencies
  - @danielsimonjr/mathts-core@0.11.0

## 0.6.4

### Patch Changes

- Updated dependencies [000679d]
  - @danielsimonjr/mathts-core@0.10.0

## 0.6.3

### Patch Changes

- Updated dependencies [397493e]
  - @danielsimonjr/mathts-core@0.9.0

## 0.6.2

### Patch Changes

- Updated dependencies [a726fd7]
  - @danielsimonjr/mathts-core@0.8.0

## 0.6.1

### Patch Changes

- Updated dependencies [b8bf018]
  - @danielsimonjr/mathts-core@0.7.0

## 0.6.0

### Minor Changes

- fd3e417: Add two AST node serializers: `Node.toMarkdown()` (display/inline math wrapper over `toTex`) and `Node.toDOT()` (Graphviz digraph of the expression tree).

## 0.5.3

### Patch Changes

- Updated dependencies [cb4bebf]
- Updated dependencies [a5b5af6]
  - @danielsimonjr/mathts-core@0.6.0

## 0.5.2

### Patch Changes

- 3ad126d: Remove three superseded, test-only factory duplicates from `expression/src/function/`: `compile.ts` (`createCompile`), `evaluate.ts` (`createEvaluate`), and `help.ts` (`createHelp`). These were mathjs-lineage dependency-injection factories duplicating the active `compiler/compile.ts`, `evaluator/evaluate.ts`, and `Help.ts` — which use MathTS-native positional signatures and are what `functions`/`workbook` actually consume. They were unreachable from the package index (wiring them would have collided with the `createEvaluate` already exported by `evaluator/index.ts`) and exercised only by one test, now pruned to its surviving `createParser` block. With this, the expression package has **zero dormant files** — every source file is reachable from a public entry point. Published surface unchanged.

## 0.5.1

### Patch Changes

- 7b2b651: Remove 8 dead (unreachable, unexported, untested) source files surfaced by the upgraded dependency-graph tool: `expression` `ArgumentsError.ts`; `functions` `utils/{function,log,lruQueue,bignumber/constants}.ts` (a closed import subgraph reachable from nothing); `matrix` `types.ts`; `parallel` `workers/compute.worker.ts` (a superseded worker never built — `matrix.worker.ts` is the live one); `wasm` `env/abort.ts` (a custom AssemblyScript abort handler never wired via asconfig, tree-shaken by `asc`). None were reachable from any package entry point or build root, so the published bundles are byte-identical; this is a source-tree cleanup. Verified: build 22/22, wasm build, typecheck 28/28, test 44/44, eslint clean.

## 0.5.0

### Minor Changes

- ce8f929: **Expression-language transforms wired** (the formerly-dormant `expression/src/transform` pocket — 25 transforms, mathjs-verified). Inside the expression language, semantics now match mathjs exactly (verified against mathjs 15 output): indices and dimensions are **one-based** (`A[1]` is the first element — previously zero-based, contradicting the parser's documented one-based design; `A[end]` works; `row(M, 1)`/`column(M, 1)` return the first row/column; `max`/`min`/`sum`/`mean`/`std`/`variance`/`cumsum` accept 1-based `dim` arguments — previously rejected), ranges include their end (`1:3` = `[1,2,3]`), map/filter/forEach callbacks receive one-based index arrays, and `and`/`or`/`??` short-circuit lazily (`rawArgs` — `true or undefinedVar` no longer throws). Each transform factory takes its base function as an **injected dependency** (no parallel implementation layer); the standalone compiler gained `rawArgs` and `end` support; the `MathJSDenseMatrix` bridge now invokes callbacks arity-appropriately (a typed 2-arg expression lambda previously threw "Too many arguments"). The programmatic API is unchanged — only the expression namespace gets transform semantics, exactly like mathjs. **This is a breaking change for expression strings that relied on the old zero-based indexing.**

### Patch Changes

- 598e72d: Wire the 92 formerly-dormant `embeddedDocs` entries (MathTS-native extensions: CAS/algebra, geometry, numeric, probability, signal, special) into the docs index — `help('polyFit')`, `help('gaussQuad')`, `help('besselJ0')`, etc. now work; previously these doc files existed but were invisible to `help()`. The one doc for a nonexistent function (`distribution`, a removed mathjs factory) was deleted rather than wired. A completeness test now pins that every documented function exists in the surface (docs never lie). Combined with the transform wiring, the expression package's dormant-file count drops 127 → ~4.

## 0.4.5

### Patch Changes

- Updated dependencies [779fcde]
  - @danielsimonjr/mathts-core@0.5.0

## 0.4.4

### Patch Changes

- 22427a8: Dead-code sweep: remove all 31 verified-unreferenced exports flagged by the fixed dependency-graph unused-analysis (plus 4 cascade orphans), ~630 LOC. None were public API — every symbol was verified unimported by source, tests, docs, and factory name-string dispatch before deletion. Highlights: the mathjs number-only-bundle factory remnants (`createNthRootNumber`, `createCompareTextNumber`, `createEqualScalarNumber`, `createBigNumberClass`, `createComplexClass`, `createArgumentsError`, `createIndexError`), the dead `functions/src/expression/operators.ts` precedence/associativity chain (the live copy is the `expression` package's own), orphan utils (`initial`, `toObject`, `noIndex`/`noSubset`, `endsWith`/`escape`, `operatorPrecedence`), unused JSON/type contracts, `SI_PREFIX_KEYS`, and AssemblyScript complex-constant helpers. The unused-analysis deletion-candidate count is now **0**.
- Updated dependencies [22427a8]
  - @danielsimonjr/mathts-core@0.4.1

## 0.4.3

### Patch Changes

- Updated dependencies [5611a77]
- Updated dependencies [25b80ed]
- Updated dependencies [d27e0a5]
- Updated dependencies [82bb0b1]
  - @danielsimonjr/mathts-core@0.4.0

## 0.4.2

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.3.0

## 0.4.1

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.2.0

## 0.4.0

### Minor Changes

- - **feat (GC4):** export `embeddedDocs` (enables the `help()` function in the
    functions package).

## 0.3.0

### Minor Changes

- **`Node.toMathML()` — MathML serialization, alongside `.toTex()`/`.toHTML()`.** A per-node serializer method (each node implements `_toMathML()`; shared helpers in `utils/mathml.ts`) that renders an expression AST to a MathML fragment, which browsers typeset natively — zero external dependencies. Supporting helpers: `mathMLDocument(node)` wraps a fragment in a self-contained `<math>` element, `mathMLError(src)` reports a parse failure, and `escapeMathML` / `toMathMLSymbol` are exported for reuse.

  Renders fractions, powers, roots, `abs`, sub/superscripts, a full Greek-letter map, scientific-notation numbers (`8.85e-12` → mantissa × 10⁻¹²), prefix **and** postfix unary operators (`5!`), assignments, and chained relationals — with precedence-aware grouping. All text is escaped, and it never throws (an unhandled node or a render error degrades to `<mtext>`/`<merror>`).

## 0.2.4

### Patch Changes

- Switch inter-package dependencies from exact pins to caret (`^`) ranges so compatible patch releases of MathTS packages propagate without a full-tree republish.

## 0.2.3

### Patch Changes

- Matched-set repin to `@danielsimonjr/mathts-core@0.1.4` (adds BigNumber `toBinary`/`toOctal`/`toHexadecimal`) and updated internal pins.

## Unreleased

### Tests

- Raise vitest line coverage of the active expression modules to ≥90% (overall
  subtotal ~96%). Added test suites for the parser grammar, AST node
  construction / `_compile` / `toString` / `toTex` / `toHTML` rendering
  (Operator, Function, Accessor, Index, Assignment, Conditional, Constant nodes
  and the base `Node`), the tree-walking compiler, the standalone evaluator's
  AST validator, the `function/` typed-function factories (`compile`,
  `evaluate`, `parser`, `help`), the `Help` class, and the `utils/` helpers
  (array, collection, number, bignumber formatter, string, object, factory).
  Added a shared `tests/helpers/bootstrap.ts` that wires node constructors and
  `parse`/`evaluate` from source so coverage attributes to `expression/src`.
  Added the active expression modules to the root `vitest.config.ts` coverage
  allowlist. Two files remain below 90% for documented reasons: `utils/number.ts`
  (dead `Math.*` polyfill fallback bodies that never execute on modern
  runtimes) and `utils/bignumber/formatter.ts` (binary/octal/hex BigNumber
  formatting that the current core `BigNumber` does not support). No production
  code changed; the security sandbox invariants are preserved and additionally
  asserted.

## 0.2.2

### Patch Changes

- Export `createParser` (the `math.parser()` instance factory) from the package entry. It was already implemented in `src/function/parser.js` but absent from the public index; this makes the stateful, scope-aware Parser instance factory available to consumers (and to the new `@danielsimonjr/mathts-parser` package).

## 0.2.1

### Patch Changes

- Pin internal `@danielsimonjr/mathts-*` dependencies to exact versions instead of `*`, so a matched package set always installs together.
- Rebuilt against `@danielsimonjr/mathts-core@0.1.3`, which restores the missing `Unit` export.

## 0.2.0

### Minor Changes (Security — BREAKING)

- 6e76d62: Restore RCE sandbox in tree-walking compiler. `evaluate()` and
  `compileExpression()` now default-reject `AssignmentNode`,
  `FunctionAssignmentNode`, and `FunctionNode` calls to denylisted builtins
  (`import`, `createUnit`, `evaluate`, `parse`, `compile`, `simplify`,
  `derivative`, `help`, `chain`). All five compile sites
  (`compileAccessorNode`, `compileAssignmentNode`, `compileObjectNode`,
  `compileSymbolNode`, `compileFunctionNode`) route through
  `getSafeProperty` / `setSafeProperty` / `getSafeMethod`. Hosts that need
  the legacy permissive behaviour can opt out with `{ unsafe: true }`.
  Adds `expression/tests/security/sandbox.test.ts` (13 tests).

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
