# @danielsimonjr/mathts-units

## 0.10.1

### Patch Changes

- ee84e28: Move conversion factories to the units package while retaining the functions and compat signatures.
- Updated dependencies [ee84e28]
- Updated dependencies [cf03d7a]
- Updated dependencies [cb88b95]
- Updated dependencies [bce1602]
  - @danielsimonjr/mathts-core@0.33.2

## 0.10.0

### Minor Changes

- 7e29a12: Expand unit systems, unit registry breadth, CODATA 2022 `physical_constants`, Wolfram quantity/uncertainty APIs, currency/inflation helpers, unitary matrix operations, unit-aware plot axes, symbolic `rewrite`, and Pythagorean trig simplification (#1709).
- b6c1673: `VectorAround` for correlated uncertain quantities, propagation of its covariance through `AroundReplace`, and `year` and `Julian_year` in `scipyConstants` (#1710).
- 9956377: Mathcad worksheets: `parse(text, { worksheet: true })`, `createWorksheet` and `worksheet()`, numeric and symbolic operators, feet-inch, DMS and clock formats, CSV/PRN text and tables with units. A unit name now wins over the scipy constant of the same name in `evaluate`, `5 min` and `1 degree` are units although functions have these names, `2 dBm` is a level of 2 dBm, and compat reads these names as mathjs does (#1711).

### Patch Changes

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

## 0.9.1

### Patch Changes

- Updated dependencies [c1d3ed6]
- Updated dependencies [525734a]
  - @danielsimonjr/mathts-core@0.32.0

## 0.9.0

### Minor Changes

- b03622e: BREAKING: MathTS-owned names no longer carry the `mathjs` name, and the native JSON type key is `mathts` (#1800). No deprecated alias is kept.
  
  Renames: `factory_mathjsCompat` is `factory_compatBridge` (`functions`); the matrix classes `MathJSDenseMatrix` / `MathJSSparseMatrix` are `BridgeDenseMatrix` / `BridgeSparseMatrix`, so `constructor.name` changes; `MathJsInstance` is `MathTSInstance`; the alias `MathJsConfig` of `core/internal` is removed (use `ConfigOptions`) and `createMathjsUnitClass` is `createCompatUnitClass`; `EvaluatePolicy` is `'safe' | 'compat'` (was `'safe' | 'mathjs'`) on `expression`, `parser`, `ast` and `evaluator`; the `createParse` option `mathjsSyntax` is `compatSyntax`.
  
  JSON: `toJSON()` of every native type, and the `replacer` of `functions`, write `{ mathts: 'Complex', ... }` instead of `{ mathjs: 'Complex', ... }` (`numbers` and `units` re-export those types). Every native `reviver` / `fromJSON` reads both keys, so older JSON and JSON written by mathjs still revive. `compat` keeps writing the `mathjs` key and reads both; loading compat selects the `mathjs` key for the whole process, because it shares the native classes.
  
  `docs/migration-guide.md` has the full old-to-new table.

### Patch Changes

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

## 0.8.2

### Patch Changes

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

## 0.8.1

### Patch Changes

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

## 0.8.0

### Minor Changes

- b95de8a: **Breaking:** Node 20 is dropped (`engines.node` >=22.12); packed-consumer contract (#886, #888, #890, #893, #905, #912, #914, #916, #930).
  
  Every package sets `engines.node` to `>=22.12`, and CI tests 22.x and 24.x.
  
  Every `exports` entry gains a `default` condition equal to `import`, so `require()` of the ES build works at run time on Node >= 22.12 (`mathts-wasm` has top-level await and stays import-only). Node 22.12 prints an `ExperimentalWarning` for it; 22.13 and later do not. On Node 22.11 and earlier, `require()` reports `ERR_REQUIRE_ESM`; use `import()`. TypeScript accepts the `require()` of these packages from CommonJS under `moduleResolution: nodenext`; `node16` reports TS1471. Issue #736 closed docs-only because its acceptance allowed documenting ESM-only; the `default` condition is the `require(esm)` fix.
  
  Published `.d.ts` files name no Node, workerpool, DOM or WebGPU global, so strict `tsc` with no `@types/node` passes. The `mathts-gpu` handle types are the WebGPU global types when the consumer has them, and interfaces of the package when it has not. `mathts-workerpool` ships a `browser` build (the worker is one classic script), so a bundler pulls no Node builtin into `mathts-compat`. README code fences carry a runtime tag. `functions/evaluate` is not a size saving; use `mathts-expression` for a small bundle.

### Patch Changes

- 2635bbb: The README states that `Unit.value` is the SI magnitude and that an offset unit keeps its zero point out of `value`. Its samples use `toNumeric()`, not the deprecated `toNumber()` (#921).
- Updated dependencies [2635bbb]
- Updated dependencies [aa76758]
- Updated dependencies [799b0fe]
- Updated dependencies [b95de8a]
  - @danielsimonjr/mathts-core@0.28.0

## 0.7.6

### Patch Changes

- ef236dc: Linear-time unit parsing with a 10k length cap; decibel (power) and neper (field) units; physics scope binds `e0`/`G`/`c`/`hbar` (bare `e` stays Euler — breaking for callers that read `physicsScope().e` as the elementary charge); CODATA 2022 absolute uncertainties on physical constants, `0` when the constant is exact. Dimensionless CODATA values (`fineStructure`, `weakMixingAngle`, `sackurTetrode`) stay usable as numbers via `valueOf` and also expose `.unc` (their runtime type is object).
- b5f036d: Publish public call overloads generated from the live typed-function signatures (add, abs, sqrt, exp, log, trig, mean, variance, std, det, evaluate), keep them in sync with a failing check, fix `Unit` as a type via interface merge, and stop referencing `@webgpu/types` so consumers resolve WebGPU names from the TypeScript DOM lib.
- a07bf29: Packaging P2 (dogfood G29): ship LICENSE in tarballs, homepage/bugs links, `exports['./package.json']`, honest `sideEffects`, JS source maps from tsdown, and workerpool types that typecheck without `@types/node` (via updated `@danielsimonjr/workerpool` patch).
- Updated dependencies [ef236dc]
- Updated dependencies [adcebad]
- Updated dependencies [17f64da]
- Updated dependencies [b5f036d]
- Updated dependencies [7247de3]
- Updated dependencies [e7939a7]
- Updated dependencies [a07bf29]
- Updated dependencies [ca97716]
  - @danielsimonjr/mathts-core@0.27.0

## 0.7.5

### Patch Changes

- Updated dependencies [2f73d66]
  - @danielsimonjr/mathts-core@0.26.0

## 0.7.4

### Patch Changes

- Updated dependencies [42f3c97]
  - @danielsimonjr/mathts-core@0.25.0

## 0.7.3

### Patch Changes

- Updated dependencies [e7a003e]
  - @danielsimonjr/mathts-core@0.24.0

## 0.7.2

### Patch Changes

- Updated dependencies [3628d5a]
  - @danielsimonjr/mathts-core@0.23.0

## 0.7.1

### Patch Changes

- Updated dependencies [09b4dde]
- Updated dependencies [ac4212b]
- Updated dependencies [2a6c91d]
- Updated dependencies [0de3d7a]
- Updated dependencies [2fd73e8]
  - @danielsimonjr/mathts-core@0.22.0

## 0.7.0

### Minor Changes

- 78f8a1c: Re-exports `REFUSED_UNIT_SPELLINGS` and the `UnitInstance` type from core. A test pins the facade's runtime export names.

### Patch Changes

- Updated dependencies [78f8a1c]
  - @danielsimonjr/mathts-core@0.21.1

## 0.6.1

### Patch Changes

- Updated dependencies [3652c57]
  - @danielsimonjr/mathts-core@0.21.0

## 0.6.0

### Minor Changes

- a6cf17a: BREAKING: `SiDimensionVector` is now a readonly 7-tuple of `Fraction` exponents; use `vec.map((f) => f.toNumber())` instead of comparing tuple elements with `===` on numbers. `fromSiDimensionVector` accepts `SiDimensionExponent` (`number | Fraction`) and still returns the length-10 `number[]` for `Unit`. There is no `toSiDimensionNumbers` helper.

### Patch Changes

- 45d691e: Drop the unused `typed-function` dependency (upstream 4.x was never imported by these re-export packages).
- 9009676: Add supplementary unit aliases `d` → day and `Angstrom` → angstrom. A unit symbol oracle test builds `new Unit(1, symbol)` for all 104 symbols and pins each scale and SI dimension (storage `bit` keeps its own scale; angle, solid-angle and bit exponents are an explicit allow-list).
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

## 0.5.0

### Minor Changes

- 61426de: Add the units UPT was keeping locally, read a single solidus the ISO 80000 way, accept µ μ Ω ℃ and Å, convert cycle rates such as Hz to rad/s, and let createUnit register an exact scale.

### Patch Changes

- Updated dependencies [61426de]
  - @danielsimonjr/mathts-core@0.19.0

## 0.4.0

### Minor Changes

- 15adc89: Exact-scale follow-ups after #346:
  
  - **Breaking (0.x minor): `ExactScale` holds irrational powers in one map.** `{ num, den, pi, ln2 }` is now `{ num, den, irrationals }`, where `irrationals` maps a name from the new `NAMED_IRRATIONALS` registry (`pi`, `ln2`) to its nonzero integer power (`{}` for a rational scale, `{ pi: 1 }` for `deg`'s π). Parsing, arithmetic, rounding and formatting all read the registry, so a new constant is one entry there. New helpers: `namedIrrationalScale(name)`, `irrationalPower(scale, name)`, `isRationalScale(scale)`; new types `IrrationalName`, `IrrationalPowers`. `PI_EXACT_SCALE` and `LN2_EXACT_SCALE` remain.
  - **Behavior change from #346 (0.17.0), now documented: `UNITS.degF.value` and `UNITS.degR.value` are numbers.** They were `Fraction(5, 9)` before 0.17.0 and are now the double nearest 5/9, like every other unit value. The exact 5/9 is on the definition's exact scale; conversions of Fraction values stay exact through it.
  - **Scale expressions accept parentheses and whitespace.** `a/(b*c)` reads as a/(b·c) (the same as the single-solidus `a/b*c`), groups nest and take powers (`(1/2)^-1`), and spaces around tokens are ignored (`lbf / inch ^ 2`). Juxtaposition (`2 3`) and unbalanced groups throw.
  - **`exactScaleToNumber` rounds correctly at any magnitude.** Rounding is integer base-2 (53-bit significand, ties to even); the normalization shift comes from the operands' bit lengths, not a bit-by-bit loop. Values below the smallest normal double round on the fixed 2^-1074 grid, and values past the largest finite double overflow to Infinity at the tie. Both operands within 2^53 take one IEEE division, which rounds the same way.
  - **Conversions that still hold their exact SI reading round the AB ratio once.** A number-valued `Unit` built from a built-in exact unit keeps `_exactSI`; `to()` and `toNumeric(other)` use `reading x fromScale / toScale` rounded once. They use the stored quantity only while `value` is still the double it rounds to, so a unit changed by `abs()`, arithmetic, `splitUnit` or an assignment to `value` converts from its current SI double. `createUnit` / non-exact units stay on the float route.
  - **ln 2 is a registered irrational.** Scale expressions accept `ln2`; its constant holds 120 correct decimal places. The Fraction and BigNumber routes give no exact value for a scale with an ln 2 factor, so those callers use the float route. This lets units such as `nat` and `bit` carry ln 2 without embedding it as a float (see #347).
  - **Speed.** `Unit.prototype.exactScale` is memoized per unit list (definition, prefix and power of each component; at most 1024 lists). The constructor builds a number reading's exact SI quantity once and rounds it once; each exact scale object remembers its rounded double. `exactScaleToNumber` keeps its string-keyed memo, bounded at 4096 results, least recently used first. `bun tools/benchmarks/unit-conversions.ts [core/src]` measures the hot conversion paths.

### Patch Changes

- Updated dependencies [15adc89]
  - @danielsimonjr/mathts-core@0.18.0

## 0.3.0

### Minor Changes

- f31f5ee: Unit values are now exact, and the built-in units live in one table.
  
  **Corrected values** (SI value of 1 unit; old → new):
  
  - `torr`: 133.322 → 133.32236842105263 Pa (101325/760 Pa exactly)
  - `mmHg`, `mmhg`: 133.322 → 133.322387415 Pa (conventional mmHg, NIST SP 811). `torr` and `mmHg` are now distinct.
  - `psi`: 6894.75729276459 → 6894.757293168362 Pa (lbf/in²)
  - `hp`: 745.6998715386 → 745.6998715822702 W (550 ft·lbf/s)
  - `kip`, `kips`: 4448.2216 → 4448.2216152605 N (1000 lbf)
  - `parsec`, `pc`, `parsecs`: 30856775814913700 → 30856775814913670 m (648000/π au, IAU 2015 B2)
  - `rd`: 5.02921 → 5.0292 m (16.5 ft, the same as `rod`)
  - `sqrd`: 25.29295 → 25.29285264 m² ((16.5 ft)²)
  - `sqch`: 404.6873 → 404.68564224 m² ((66 ft)²)
  - `acre`, `acres`: 4046.86 → 4046.8564224 m² (43 560 ft²)
  - `pica`, `picas`: 0.004233333333333333 → 0.004233333333333334 m (1/6 in, now rounded once)
  - the flat registry (`ALL_UNITS` / `DERIVED_UNITS`): `torr` 133.322368421 → 133.32236842105263 Pa and `psi` 6894.757293168361 → 6894.757293168362 Pa.
  
  **One table, exact scales.** `UNIT_ROWS` (`core/src/types/unit/unit-table.ts`) states every built-in unit's scale as an exact expression (`psi: 'lbf/inch^2'`, `hp: '550*foot*lbf'`, `torr: 'standard_atmosphere/760'`, `parsec: '648000*astronomical_unit/pi'`) over named defining values (`NAMED_SCALES`), and `UNIT_ROW_ALIASES` lists the other spellings. The `Unit` class builds `UNITS` from it, and `ALL_UNITS` / `DERIVED_UNITS` read their multipliers from it, so the two can no longer disagree. Each value is the exact scale rounded once (`exactScaleToNumber`, π carried to 120 digits).
  
  **Conversions round once.** A number-valued `Unit` with built-in units converts through the exact product of its unit and prefix scales: `1 g/cm^3` is 1000 kg/m³ (was 999.9999999999999), `72 mN/m` is 0.072 N/m (was 0.07200000000000001), and `1 m` in `ft` is 3.2808398950131235 (the correctly rounded 1/0.3048; was 3.280839895013123, one ulp low). Expect last-digit changes like this wherever the old float route rounded twice. A typed reading is taken as the decimal it prints as; a normalized value is taken at its exact binary value. Offset conversions are exact too: `212 degF` is 100 degC, `32 degF` is 273.15 K, and a number value now stays a number (it came back as a `Fraction` before, because `degF`'s scale was stored as `Fraction(5, 9)`). Fraction values convert exactly and BigNumber values at their precision. Units made with `createUnit`, VAR, and non-integer powers keep the float route.
  
  **New.** `cal` / `calorie` / `calories`: the thermochemical calorie, 4.184 J (so `kcal` is 4184 J); it was in `ALL_UNITS` but not in `Unit`. `Unit.exactScale(text)` and `unit.exactScale()` return a unit's exact SI scale (`{ num, den, pi }`, bigints and a power of π) or null. Exported from core and units: `UNIT_ROWS`, `UNIT_ROW_ALIASES`, `NAMED_SCALES`, `getUnitRow`, `unitRowExactScale`, `unitRowValue`, `namedExactScale`, `readUnitScale`, and the exact-scale functions (`exactScaleToNumber`, `exactScaleOf`, `binaryExactScale`, `decimalExactScale`, `ratioExactScale`, `multiplyExactScales`, `divideExactScales`, `powerExactScale`, `addExactScales`, `exactScalesEqual`, `formatExactScale`, `readScaleExpression`, `UNIT_EXACT_SCALE`, `PI_EXACT_SCALE`) with the `ExactScale`, `UnitRow`, `UnitBaseKey`, `UnitPrefixSetKey` and `UnitPrefix` types.
  
  **Prefixes and offsets in the table.** `UNIT_PREFIX_SETS` states every prefix set as `radix^power`, generated from one SI list (quecto to quetta) and one IEC list. `Unit.PREFIXES` is built from it (same keys, prefixes and values as before). `getUnitPrefix(unit, prefix)` says whether a built-in unit takes a prefix, `unitPrefixExactScale` gives the prefix's exact factor, and `unitRowExactOffset` gives an affine unit's exact offset in its own degrees (`degF`: 459.67). `SI_PREFIXES` is now read from the same set, so it gains `R`, `Q`, `r` and `q` (1e27, 1e30, 1e-27, 1e-30), which the hand-written list was missing.
  
  Conventions kept and now labelled in the table: `teaspoon`/`tablespoon` are the metric 5 mL / 15 mL, `drop` is 0.05 mL, `stick` is 0.115 kg, `month` is 1/12 Julian year, `BTU` is the International Table BTU, and `bit` (`b`) is its own BIT dimension (storage), not ln 2 nat.
  
  This changes numeric results, so it is a minor bump on these 0.x packages.

### Patch Changes

- Updated dependencies [f31f5ee]
  - @danielsimonjr/mathts-core@0.17.0

## 0.2.0

### Minor Changes

- 5b7ca6d: Add a conversion between the length-10 `Unit` exponent vector and the 7 SI base dimensions, exported from core and re-exported from units. `toSiDimensions` / `toSiDimensionVector` produce the BIPM order `[L, M, T, I, Θ, N, J]`; `fromSiDimensions` / `fromSiDimensionVector` go the other way. Nonzero angle, bit, or solid-angle exponents throw unless `ignoreExtra` is set.

### Patch Changes

- Updated dependencies [5b7ca6d]
  - @danielsimonjr/mathts-core@0.16.0

## 0.1.17

### Patch Changes

- a13ce7e: The published `.d.ts` files now carry explicit `.js` extensions on relative imports, so a consumer on `moduleResolution` `node16` or `nodenext` can use them.
  
  Declaration emit runs under `module`/`moduleResolution` `nodenext` (`tsconfig.dts.base.json`). `tsc` copies a relative specifier into the `.d.ts` verbatim and synthesises one for an inferred type, so the emit mode is what decides whether the extension is there. An extensionless relative import in `src` is now a build error instead of a silent consumer break. A NodeNext consumer type check of the packed tarballs reported 60 errors before this change (53 TS2834, 7 TS2709) and reports 0 after it.
  
  `@danielsimonjr/mathts-functions` also imports `Decimal` and `Complex` as named exports of `decimal.js` and `complex.js`. NodeNext resolves those two packages as CommonJS, where the default export is a namespace and not usable as a type (TS2709).
- Updated dependencies [a13ce7e]
  - @danielsimonjr/mathts-core@0.15.4

## 0.1.16

### Patch Changes

- Updated dependencies [57c8ffd]
  - @danielsimonjr/mathts-core@0.15.0

## 0.1.14

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.13.0

## 0.1.13

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.12.0

## 0.1.12

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.11.0

## 0.1.11

### Patch Changes

- Updated dependencies [000679d]
  - @danielsimonjr/mathts-core@0.10.0

## 0.1.10

### Patch Changes

- Updated dependencies [397493e]
  - @danielsimonjr/mathts-core@0.9.0

## 0.1.9

### Patch Changes

- Updated dependencies [a726fd7]
  - @danielsimonjr/mathts-core@0.8.0

## 0.1.8

### Patch Changes

- Updated dependencies [b8bf018]
  - @danielsimonjr/mathts-core@0.7.0

## 0.1.7

### Patch Changes

- Updated dependencies [cb4bebf]
- Updated dependencies [a5b5af6]
  - @danielsimonjr/mathts-core@0.6.0

## 0.1.6

### Patch Changes

- Updated dependencies [779fcde]
  - @danielsimonjr/mathts-core@0.5.0

## 0.1.5

### Patch Changes

- 82bb0b1: **BREAKING (Unit merge complete): one `Unit`.** The former standalone core `Unit` class (the canonical-value subset in `core/src/types/unit.ts`) is retired; `@danielsimonjr/mathts-core`'s `Unit` is now the single, feature-complete merged implementation, and `functions` `unit()`/`to()`/`toBest()`/arithmetic+comparison operators all return that one class (the `to`/`toBest` operator dual-flavor branching is gone).

  Caller migration:

  - Unit arithmetic is at the operator level — use `add`/`subtract`/`multiply`/`divide` from `@danielsimonjr/mathts-functions`, not `unit.add(…)`/`.sub`/`.mul`/`.div`. `u1 / u2` of the same dimension returns a plain dimensionless number (mathjs parity).
  - `unit.equalBase(other)` replaces `unit.dimensionsEqual(other)`; dimensions are a 9-element exponent array, not a struct; `unit.formatUnits()`/`unit.toString()` replace `.notation`.
  - Temperature offsets apply on conversion (`new Unit(20,'degC').value === 20`; `.to('K')` → `293.15 K`); `°C`/`°F`/`°` are accepted.
  - `DimensionMismatchError`/`UnitParseError` are still thrown and exported; `Unit`/`isUnitValue`/`DIMENSIONLESS`/`dim`/`Dimensions`/`UnitDef` keep their import paths. New `UnitInstance` type export for type position.

  Also corrects `eV` to the exact 2019-SI value `1.602176634e-19` J.

- Updated dependencies [5611a77]
- Updated dependencies [25b80ed]
- Updated dependencies [d27e0a5]
- Updated dependencies [82bb0b1]
  - @danielsimonjr/mathts-core@0.4.0

## 0.1.4

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.3.0

## 0.1.3

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.2.0

## 0.1.2

### Patch Changes

- Switch inter-package dependencies from exact pins to caret (`^`) ranges so compatible patch releases of MathTS packages propagate without a full-tree republish.

## 0.1.1

### Patch Changes

- Matched-set repin to `@danielsimonjr/mathts-core@0.1.4` (adds BigNumber `toBinary`/`toOctal`/`toHexadecimal`) and updated internal pins.

## 0.1.0

### Minor Changes

- Initial release. Exposes the MathTS units / dimensional-analysis system as a focused package that re-exports the `Unit` class, the unit registry, SI prefixes, and the dimensional-analysis errors/types from `@danielsimonjr/mathts-core` (pinned `0.1.3`). Not a copy.
