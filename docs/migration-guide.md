# Migrating from mathjs (v13–v15) to MathTS

Audience: users who have an existing codebase that imports from `mathjs` v13–v15
and want to move to `@danielsimonjr/mathts-*`. Parity checks in this repo use
Parity checks in this repo use **mathjs 15.3.0** as the oracle unless an issue
cites another version.

## TL;DR

- MathTS publishes **ESM only**. Packages declare `"type": "module"` and `exports`
  with an `import` condition only — there is no `require` entry and no CommonJS
  build. Use `import` / `await import()` from Node, Bun, or bundlers; legacy CJS
  apps need a small ESM wrapper or dynamic `import()`.
- The compat shim (`@danielsimonjr/mathts-compat`) implements much of the mathjs
  `create(all)` surface (`math.add`, `math.import`, `math.typed`, `math.compile`,
  `math.evaluate`, `math.subset`, JSON `reviver`, …) but is **not** a silent
  drop-in. Use the [compatibility matrix](#compat-matrix-mathjs-13v15) below before
  you plan porting effort.
- The typed-function API (`@danielsimonjr/mathts-functions`) is the recommended
  long-term surface: explicit TypeScript overloads and direct imports (not the
  `create(all)` / `math.*` style). The package still loads one bundled entry that
  activates the factory graph — do not expect per-symbol tree-shaking from that entry.
- The typed `Float64Array` and `Int32Array` overloads (arithmetic, trigonometry, bitwise,
  special functions, distributions) are synchronous: they return a typed array or a number.
  Only the `parallel*` exports (for example `parallelFFT`, `parallelStatSum`) are async.
  Use `ComputePool` or `parallelMap` from `@danielsimonjr/mathts-parallel` for worker threads.
- `Int32Array` bitwise inputs throw `RangeError` when the lengths differ. Bitwise WASM
  kernels are not enabled in `functions/src/wasm/policy.ts`, so the ops run in-process.
- `bigint` is a first-class scalar type for arithmetic and bitwise ops.

---

## Drop-in replacement (compat shim)

Install:

```bash
npm install @danielsimonjr/mathts-compat
```

Replace the import, then audit call sites against the matrix:

```ts
// Before
import { create, all } from 'mathjs';

// After
import { create, all } from '@danielsimonjr/mathts-compat';
```

Typical patterns that work on the compat instance:

```ts
const math = create(all);
math.import({ myFn: (x) => x + 1 });
math.typed('double', { number: (x) => x * 2 });
const compiled = math.compile('x^2'); // alias of compileExpr

// Arithmetic
math.add(1, 2); // 3
math.multiply(3, 4); // 12
math.sqrt(2); // 1.4142...

// Complex numbers
math.complex(3, 4); // Complex { re: 3, im: 4 }
math.abs(math.complex(3, 4)); // 5

// Matrices
const A = math.matrix([
  [1, 2],
  [3, 4],
]); // DenseMatrix
math.det(A); // -2
math.eigs(A); // eigenvalues/eigenvectors

// String evaluation
math.evaluate('sin(pi/2)'); // 1
math.evaluate('x^2 + y', { x: 3, y: 4 }); // 13

// Symbolic / CAS
math.simplify('x + x'); // 2x
math.integrate('x^2', 'x'); // x^3/3
```

Behavior parity with mathjs is an explicit goal, but gaps remain — see the
matrix. If you find a divergence, file an issue; do not assume differences are
intentional without checking.

### Compat matrix (mathjs 13–v15)

| Area                                          | mathjs                                                        | MathTS compat (`create(all)`)                      | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `math.import` / `math.typed` / `math.compile` | yes                                                           | yes                                                | `compile` aliases `compileExpr`; imports register with `evaluate`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `math.subset` + `math.index` on matrices      | yes                                                           | yes                                                | `math.matrix` returns the mathjs bridge matrix (subset/index compatible).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `JSON.stringify` + `math.reviver`             | Unit, BigNumber, Complex, Fraction, DenseMatrix, SparseMatrix | same set                                           | BigNumber keeps the full decimal string. Extra Unit field `skipSimp` is accepted on revive. The native `reviver` of `@danielsimonjr/mathts-functions` also revives every AST node class (as the nodes of its `parse`: a revived tree evaluates in the sandboxed namespace), `ResultSet` and `Range`, and keeps a matrix `datatype` (#1860). A native parser revives with `Parser.fromJSON`, with the default policy.                                                                                                                                       |
| Safe `math.evaluate`                          | not sandboxed                                                 | not sandboxed by default; `{ safe: true }` opts in | mathjs `evaluate` allows assignment, function definitions, and calls to `simplify`, `derivative`, `parse`, `evaluate`, `compile`, `parser`, `help`, and `config`; compat `create(all)` does the same by default. The typed `evaluate` of `@danielsimonjr/mathts-functions` rejects them unless `{ unsafe: true }`; compat callers who want that policy pass `{ safe: true }` (#1549). A native parser takes the opt-out once, for every evaluate: `parser({ unsafe: true }).evaluate('x = 3')` then `'x + 1'` is `4`; `parser().evaluate('x = 3')` throws. |
| `math.createUnit` on instance                 | yes                                                           | yes (via functions spread)                         | Not a package-level named export.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ESM-only                                      | CJS + ESM                                                     | ESM only                                           | No CommonJS `main` build.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Full factory / extension tree-shaking         | bundled instance                                              | bundled instance                                   | Same activation model as `@danielsimonjr/mathts-functions`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Drop-in “change one import line”              | —                                                             | **no**                                             | Read this guide + compat README before estimating effort.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

With the default `predictable: false` (same as mathjs), real inputs outside the
real domain of `log`, `pow`, `asin`, `acos`, `acosh`, and similar functions
return `Complex` principal values — for example `math.log(-1)` is `iπ`, not
`NaN`. `nthRoot(-8, 3)` stays the real odd root `-2` while `pow(-8, 1/3)` is the
principal complex cube root. Set `math.config({ predictable: true })` when you
want strictly real `Math.*` results (including `NaN` for those cases, and for
`sqrt` of a negative). A negative logarithm base promotes too: `log(8, -2)` is
complex, not `NaN`.

One confirmed divergence (see `CHANGELOG.md` audit section):
`divisorSigma(n, k)` — MathTS uses `(n, k=1)` where mathjs uses `(k, n)`
(both required). If your code calls `math.divisorSigma`, verify argument order.

### Unit conversion rounding (last digit of `toString()`)

A unit conversion in MathTS multiplies the exact scales of the two units and rounds
once. A unit has an exact scale when the unit table gives it as a decimal literal or a
rational (`inch` is `0.0254`, `L` is `0.001`). When both units have exact scales, the
result is the double nearest to the exact value, and `toString()` prints the shortest
digits that read back as that double. mathjs divides or adds two rounded doubles, so its
last digit can differ by one ULP, in either direction:

| Conversion                     | MathTS                   | mathjs 13 and 15          |
| ------------------------------ | ------------------------ | ------------------------- |
| `unit(5, 'cm').to('inch')`     | `1.968503937007874 inch` | `1.9685039370078743 inch` |
| `unit(1, 'L').to('mL')`        | `1000 mL`                | `1000.0000000000001 mL`   |
| `unit(100, 'degC').to('degF')` | `212 degF`               | `211.99999999999997 degF` |

For these three conversions, the `toNumeric()` values of the two libraries differ by one
ULP. For snapshot tests, choose one of these:

- Compare numbers with a tolerance (`toBeCloseTo`), not strings.
- Format with a fixed precision. `unit.format({ precision: 14 })` gives the same string
  in both libraries for the three conversions above.

---

## Switching to the typed-function API (recommended)

### Why switch

- **TypeScript types**: each function has explicit overload signatures rather
  than the compat layer's `any`-heavy surface.
- **Direct imports**: call `add`, `derivative`, `evaluate`, and the typed
  dispatch layer without `create(all)` / `math.*` indirection.
- **Single package entry**: `@danielsimonjr/mathts-functions` still builds one
  `dist/index.js` that activates the factory graph at load time, so
  `import { add } from '…/mathts-functions'` does not isolate a smaller
  runtime than importing the compat shim — choose typed imports for the API
  shape, not because the module is tree-shakeable today.

### Install

```bash
npm install @danielsimonjr/mathts-core @danielsimonjr/mathts-functions
```

### Import sites

```ts
import {
  add,
  subtract,
  multiply,
  divide,
  sqrt,
  pow,
  abs,
  sin,
  cos,
  tan,
  log,
  exp,
} from '@danielsimonjr/mathts-functions';

import { Complex, Fraction, BigNumber } from '@danielsimonjr/mathts-core';
```

### Typed packages and the mathjs instance

What the typed packages export, and what stays on `create(all)` from
`@danielsimonjr/mathts-compat` (#1567–#1571, updated by #1818–#1824):

- **Error and matrix classes (#1567).** `DimensionError` and `IndexError` come
  from `@danielsimonjr/mathts-core` (one class identity for the whole monorepo
  when those classes are thrown). Axis/index errors that use `DimensionError`
  are `instanceof DimensionError` against the core export. Native typed `add`
  of mismatched vectors still throws `RangeError`; `create(all).add` maps that
  to mathjs 15.3.0's plain `Error` and `shape mismatch` text (#G12).
  `ArgumentsError`, `FibonacciHeap`,
  `ImmutableDenseMatrix` and `Spa` come from `@danielsimonjr/mathts-functions`;
  `ResultSet`, the 16 Node classes (`Node`, `ConstantNode`, `SymbolNode`, …)
  and `Parser` come from `@danielsimonjr/mathts-expression`, next to the
  `create<X>` factories that build them with custom dependencies.
  `@danielsimonjr/mathts-functions` exports its own `Parser`: the class that
  its `parser()` returns, evaluating with its `evaluate` (#1860).
- **Events are per instance (#1568).** The typed packages export functions, not
  an event emitter; `on`, `off`, `once`, and `emit` exist only on
  `create(all)` from `@danielsimonjr/mathts-compat`, where `config` and
  `import` fire them.
- **`docs`, `all` and `expression` (#1569).** `docs` (the embedded-docs map,
  every mathjs key plus MathTS extras) is exported from
  `@danielsimonjr/mathts-expression` (also as `embeddedDocs`). `all` and the
  instance `expression` namespace stay compat-only: they are the instance
  bundle, not a module export.
- **Factories (#1570, #1821).** `@danielsimonjr/mathts-functions` exports 63
  mathjs `create*` names (`createAbs` … `createXgcd`). Since #1821 each one is
  the lazy mathjs-shaped factory: `createAbs(scope)` returns the function, and
  the factory carries `fn` and `dependencies`. `factory_abs` is the function
  that the package already built from it, so `createAbs !== factory_abs`.
  Before #1821 the two names were the same function object, and
  `createAbs(-2)` returned `2`; call `abs` or `factory_abs` for that now. The
  remaining 258 mathjs `create*` factories and the `*Dependencies` bundles are
  not on the typed packages; use compat for a mathjs-style build. See
  [Native packages vs mathjs 15.3.0](#native-packages-vs-mathjs-1530-what-lives-where).
- **Renamed constants and classes (#1571).** `pi`, `e`, `tau`, `phi`, `i` are
  exported from `@danielsimonjr/mathts-core` as the same values as
  `PI`, `E`, `TAU`, `PHI`, `I`. The Node classes and `Parser` are listed above.
  mathjs `factory(name, dependencies, create)` is `factory` on the
  `@danielsimonjr/mathts-core` root (#1820); `createFactory` on the same root
  is a different helper, for the MathTS `FunctionRegistry`. `import` stays
  `importFactory` (factory-only). The ten JS literals (`Infinity`, `NaN`,
  `true`, `false`, `null`, and the `_`-prefixed forms) are not exported;
  `version` is the emulated mathjs version on the compat instance, and core
  `VERSION` is the MathTS version.

### Scalar dispatch (synchronous)

```ts
add(1, 2); // 3
add(new Complex(1, 2), new Complex(3, 4)); // Complex(4, 6)
add(new Fraction(1, 3), new Fraction(1, 6)); // Fraction(1/2)
add(BigNumber.parse('0.1'), BigNumber.parse('0.2')); // BigNumber('0.3')
add(1n, 2n); // 3n  (bigint)
```

### Result types of mixed exact and number arguments (#1861, #1872)

The rule the native functions follow, per family:

- **Arithmetic** (`add`, `subtract`, `multiply`, `divide`, `pow`): a bigint with a number gives a
  number (`pow(5n, 2)` is `25`, `subtract(7n, 3)` is `4`; the bigint must be a safe integer). A
  Fraction with a number gives a Fraction when the number converts to a Fraction without loss
  (`add(fraction(1, 3), 0.5)` is the Fraction 5/6), as in mathjs, and is a `TypeError` otherwise.
  Two bigints stay exact: `divide(3n, 2n)` is the Fraction 3/2 for every pair (integer division is
  `floorDivide`), and `pow` of two bigints is a bigint, with a negative exponent a `RangeError`
  that names `pow(fraction(a), b)`.
- **Counting** (`combinations`, `composition`): a number argument gives a number, the correctly
  rounded value of the exact count (`composition(5n, 2)` is `4`). `stirlingS2` follows mathjs
  15.3.0 instead: a bigint with a number or a BigNumber gives the exact bigint.
- **Number theory and the factorial-type products** (`risingFactorial`, `fallingFactorial`,
  `divisorSigma`, `jacobiSymbol`, `gcd`, `lcm`): a number with a bigint or a Fraction converts to a
  Fraction (lossless, or a `TypeError`), and the result is the exact Fraction. `mod` and `invmod`
  of a bigint and an integer number give the exact bigint.
- **Real transcendental functions** (`exp`, `log`, `sin`, `cbrt`, …): a Fraction argument takes
  the number row and gives a number (or the Complex of the number row outside the real domain,
  `log(fraction(-2))`); before #1872 it took the Complex row. `sqrt` did so already.
- **Plain number-theory helpers** (`modPow`, `digitSum`, `chineseRemainder`, `isPerfect`): a bigint
  argument gives the exact bigint; all-number arguments give a number, and `chineseRemainder`
  throws a `RangeError` that asks for bigints when its solution is above 2^53 − 1.
- A Fraction with a BigNumber throws `Cannot implicitly convert a Fraction to BigNumber or vice
versa` in the counting functions; the arithmetic and number-theory functions convert the
  Fraction to a BigNumber (`gcd(fraction(12), bignumber(8))` is the BigNumber 4).

### Numeric text in addition and multiplication

Native `add` and `multiply` convert numeric strings through the registered scalar conversions. For example, `add("2.3", "4")` yields `6.3` with the default configuration. Under `number: "BigNumber"` or `"Fraction"`, conversion starts from the text to retain its digits. An explicit BigNumber or Fraction operand also selects that type. Under `"bigint"`, integer strings use bigint and other numeric strings use the configured `numberFallback`. Empty strings and nonnumeric text raise an error.

### Float64Array overloads (synchronous)

```ts
const a = new Float64Array([1, 2, 3, 4]);
const b = new Float64Array([5, 6, 7, 8]);

const result = add(a, b); // Float64Array([6, 8, 10, 12])
// runs in-thread; for worker threads use computePool.add(a, b)
```

The `Float64Array` overload is present on all element-wise arithmetic and
trigonometry functions, and it is synchronous. For worker threads, call the
`ComputePool` method or `parallelMap` yourself.

### Worker threads for special functions, distributions and FFTs

The `Float64Array` signatures of the special functions and the distributions are synchronous.
To run one of these functions on worker threads, get the kernel source from `workerKernel`.
Give the source to `computePool.applyKernel`:

```ts
import { computePool } from '@danielsimonjr/mathts-parallel';
import { besselK, workerKernel } from '@danielsimonjr/mathts-functions';

await computePool.initialize();
const { result } = await computePool.applyKernel(x, workerKernel('besselK', 1));
// result equals besselK(1, x) bit for bit
```

Give the scalar parameters in the order of the typed signature. Do not give the array. For
example, use `workerKernel('normalCDF', mu, sigma)` for `normalCDF(x, mu, sigma)`. For
`fft2d` and `spectrogram`, put the frames in one buffer and call `computePool.fftBatch`.
The pool uses worker threads when the array has 50 000 elements or more.

`gaussQuad` and `romberg` are synchronous. For the `workerCount` fan-out, call
`parallelGaussQuad` or `parallelRomberg` with the same options. Give a self-contained closure,
for example `(x) => Math.sin(x)`. A built-in function such as `Math.sin` cannot go to a worker.

### Int32Array bitwise overloads (synchronous)

```ts
import { bitAnd, bitOr, bitXor, bitNot, leftShift } from '@danielsimonjr/mathts-functions';

const a = new Int32Array([0b1100, 0b1010]);
const b = new Int32Array([0b1010, 0b0110]);

const r = bitAnd(a, b); // Int32Array([0b1000, 0b0010])
```

The typed bitwise functions are synchronous and return a new `Int32Array`. At or above
`WASM_BITWISE_THRESHOLD` (65 536 elements), the functions ask the WASM bridge first.
Because `wasmPolicyAllows` has no bitwise kernels (see `functions/src/wasm/policy.ts`),
the in-process JS loop runs. A length mismatch throws `RangeError`.

### Beyond mathjs: the scientific layer

The typed package is a superset of mathjs. `functions@0.72.0` closed a verified gap analysis
against SciPy/NumPy/SymPy/MATLAB (`docs/roadmap/GAP_ANALYSIS_2026-11-04.md`): 1,320 exports
in 27 categories, including weighted/robust statistics and effect sizes, extra distributions and
nonparametric tests, `erfinv`/`erfcx`/`dawson`, spherical Bessel and Wigner/Clebsch–Gordan
coefficients, tanh-sinh and Clenshaw–Curtis quadrature, `dblquad`/`tplquad`, differential
evolution and simulated annealing, modular arithmetic and Diophantine solvers, HNF/SNF/LLL,
Sturm real roots, Lomb–Scargle, `tf2ss`/`cont2discrete`, DTW, special matrices and
computational-geometry predicates. None of these exist in mathjs; browse them at
<https://danielsimonjr.com/MathTS/> or in [`docs/reference/functions.md`](./reference/functions.md).

---

## Native packages vs mathjs 15.3.0: what lives where

"Native" means every workspace package except `@danielsimonjr/mathts-compat`.
The inventory behind this section is
[`docs/reports/2026-11-27-native-mathts-vs-mathjs-parity.md`](./reports/2026-11-27-native-mathts-vs-mathjs-parity.md).
No mathjs 15.3.0 export name is absent from both native MathTS and compat. The
three lists below say where each remaining difference lives:

- **Promoted to native** (#1818–#1822): the code was already in native source,
  and it is now on a public native entry.
- **Stays on compat** (#1823): the mathjs container. It will not be
  re-exported from a native entry.
- **Intentional differences** (#1824): native MathTS differs from mathjs by
  design.

### Promoted to native

**`MatrixIndex`, the mathjs `Index` class (#1818).** The class that `index()`
constructs and `subset()` accepts is a public export of
`@danielsimonjr/mathts-functions` under the name `MatrixIndex`. The name
`Index` on `@danielsimonjr/mathts-tensor` is a different class (named tensor
axes). `@danielsimonjr/mathts-compat` still exports the mathjs class as `Index`.

```ts
import { MatrixIndex, index, subset } from '@danielsimonjr/mathts-functions';

const ix = index(0, 1); // programmatic indexes are 0-based
ix instanceof MatrixIndex; // true
subset(
  [
    [1, 2],
    [3, 4],
  ],
  new MatrixIndex(0, 1)
); // 2
```

**`epsilon` on the public `config()` (#1819).** `config()` of
`@danielsimonjr/mathts-functions` accepts the deprecated mathjs key `epsilon`
and translates it as the compat instance does: `relTol` is set to `epsilon`,
`absTol` is set to `epsilon * 1e-3`, the `epsilon` key itself is not stored,
and the mathjs deprecation warning is printed. A `relTol` or `absTol` given
beside `epsilon` is overwritten, as in mathjs. A `runWithConfig` overlay does
not translate `epsilon`.

```ts
import { config, runWithConfig, evaluate } from '@danielsimonjr/mathts-functions';

config({ epsilon: 1e-10 });
config().relTol; // 1e-10
config().absTol; // 1e-10 * 1e-3

// A synchronous per-call overlay; the process-wide config is not changed.
runWithConfig({ number: 'Fraction' }, () => evaluate('1/2')); // Fraction 1/2
```

The native config is still one process-wide singleton. There is no
per-`create()` instance config on the native packages: `config()` changes the
config that every caller in the process reads, and `runWithConfig(overlay, fn)`
applies an overlay for the synchronous run of `fn` only (a `Promise`
continuation does not see it). Per-instance config is `create(all, config)` on
compat.

**`factory` on the core root (#1820).** mathjs
`factory(name, dependencies, create, meta?)` is exported from the
`@danielsimonjr/mathts-core` package root. Before #1820 it was on
`@danielsimonjr/mathts-core/internal` only.

```ts
import { factory, typed } from '@danielsimonjr/mathts-core';

const createDouble = factory('double', ['typed'], ({ typed }) =>
  typed('double', { number: (x: number) => 2 * x })
);
createDouble.fn; // 'double'
createDouble.dependencies; // ['typed']
const double = createDouble({ typed });
double(4); // 8
```

The root `create` is still the typed-function `create` (it builds a
typed-function instance). It is not mathjs `create(all)`; that is compat. The
root type `FactoryFunction` and the root `createFactory` belong to the MathTS
`FunctionRegistry`, not to this helper.

**63 real `create*` factories on functions (#1821).** The 63 `create*` names of
`@danielsimonjr/mathts-functions` (`createAbs` … `createXgcd`; the list is the
A2 table of `functions/tests/parity/g12-exports.test.ts`) are lazy
mathjs-shaped factories. Each takes a dependency scope, returns the function,
and carries `fn` and `dependencies`. `factory_*` and the short names are
unchanged.

```ts
import { typed } from '@danielsimonjr/mathts-core';
import { abs, createAbs, factory_abs } from '@danielsimonjr/mathts-functions';

createAbs.fn; // 'abs'
createAbs.dependencies; // ['typed']
const myAbs = createAbs({ typed });
myAbs(-2); // 2

// Already constructed, as before:
abs(-2); // 2
factory_abs(-2); // 2
```

This is a behavior change. Before #1821, `createAbs` was an alias of the
constructed `factory_abs`, so `createAbs(-2)` returned `2`. That call now
passes `-2` as the dependency scope. Replace a direct call of a `create*` name
with the short name (`abs`) or with `factory_abs`.

**`PartitionedMap` and `ObjectWrappingMap` on the core root (#1822).** The two
mathjs scope maps are exported from the `@danielsimonjr/mathts-core` root.
Before #1822 they were on `/internal` only.

```ts
import { ObjectWrappingMap, PartitionedMap } from '@danielsimonjr/mathts-core';

const scope = new ObjectWrappingMap<string, number>({ x: 1 });
scope.get('x'); // 1

// Keys in the set go to the second map; all other keys go to the first.
const args = new Map<string, number>([['y', 2]]);
const child = new PartitionedMap(scope, args, new Set(['y']));
child.get('y'); // 2
```

### Stays on compat (decision, #1823)

These are the mathjs dependency-injection container, not part of the native
module graph. They stay on `@danielsimonjr/mathts-compat`, and the native
entries will not re-export them.

| mathjs feature                                           | Native equivalent                                                                  | Where the mathjs shape lives |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------- |
| `all` and `create(all, config)`                          | Import functions by name from the native packages.                                 | compat                       |
| Instance `import()` with `override`, `wrap` and `silent` | Only `importFactory` (`@danielsimonjr/mathts-functions`).                          | compat instance              |
| `on` / `off` / `once` / `emit` config events             | None. The native packages export functions, not an emitter.                        | compat instance              |
| `expression.mathWithTransform` as one object             | The individual `create*Transform` factories of `@danielsimonjr/mathts-expression`. | compat instance              |
| The 258 `create*` factories not listed under #1821       | The constructed function under its short name (`add`, `simplify`, …).              | compat                       |
| All 371 `*Dependencies` bundles                          | None. Native packages are explicit ESM imports.                                    | compat                       |

Do not confuse this decision with the promotions above. The 63 `create*` names of
#1821 are real factories on native. `MatrixIndex` (#1818) and `epsilon`
(#1819) were promoted to native. Everything in this table was not.

### Intentional differences (decision, #1824)

| Topic                         | mathjs 15.3.0                                                                                                                                                                                                                                          | Native MathTS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Underscored constant aliases  | Exports `_false`, `_true`, `_null`, `_NaN`, `_Infinity`.                                                                                                                                                                                               | Not exported. Use the JavaScript values. compat re-exports the aliases.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `version`                     | `version` is `"15.3.0"`.                                                                                                                                                                                                                               | core `VERSION` is the MathTS version of `@danielsimonjr/mathts-core`. The emulated mathjs version is on the compat instance.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Index base                    | 0-based in programmatic `subset` / `index`, 1-based inside the expression language.                                                                                                                                                                    | The same split, and it is kept: `subset(m, index(0, 1))` is 0-based, `evaluate('m[1, 2]')` is 1-based.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Expression sandbox            | `evaluate` and `parser.evaluate` allow assignment, function definitions and any function in scope.                                                                                                                                                     | A security invariant. All property and method access goes through the helpers of `expression/src/sandbox/customs.ts`. By default, native `evaluate`, `compileExpr` and `parser().evaluate` reject assignment and function definitions, refuse a call to `import`, `createUnit`, `evaluate`, `parse`, `compile`, `typed`, `simplify`, `derivative`, `help` or `chain`, and do not resolve the names of `EXPRESSION_SCOPE_OMIT` (`expression/src/evaluator/default-math-scope.ts`: the ten above plus `parser`, `resolve`, `compileExpr`, `importFactory`, `createInstanceEvaluator`, `runWithConfig` and the compat instance members). `reviver` is not in the expression scope either. So `parser().evaluate('x = 1')` throws, by design, and the default will not change to match mathjs. Trusted input opts out with `{ unsafe: true }`: per call for `evaluate` and `compileExpr`, and per parser for a parser (`parser({ unsafe: true })` or `new Parser({ unsafe: true })`); `parser().evaluate` takes no options. `parser()` returns an instance of the native `Parser` class (`getAll`, `getAllAsMap`, `toJSON`, `Parser.fromJSON`, #1860); its JSON does not carry the opt-out, so a revived parser is sandboxed, and each serialized function must be one definition whose body passes the sandbox. |
| Unit names in expressions     | `coulomb` is the Coulomb constant; `5 min` and `1 sec` throw, because the name is a function.                                                                                                                                                          | A unit name wins over a constant, and over a function where the name is an operand of `*`, `/`, `^` or `to`: `1 coulomb`, `5 min`, `60 km/min` (#1711). The Coulomb constant is `coulombConstant`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `BigNumber`                   | decimal.js `Decimal`.                                                                                                                                                                                                                                  | MathTS's own decimal type in `@danielsimonjr/mathts-core`, not decimal.js. `config.precision` sets its precision.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| CLI / REPL                    | Ships the `mathjs` command-line REPL.                                                                                                                                                                                                                  | No mathjs CLI or REPL. The native CLI is `mtsw` from `@danielsimonjr/mathts-workbook`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Module formats                | ESM, CommonJS, a UMD bundle and the `mathjs/number` entry.                                                                                                                                                                                             | ESM only. There is no CJS build, no UMD bundle and no number-only bundle.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| TypeScript types              | One hand-written `types/` bundle.                                                                                                                                                                                                                      | Each package emits its `.d.ts` tree from its TypeScript source with `tsc`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `typed`                       | Each `create()` instance gets its own `typed` through dependency injection.                                                                                                                                                                            | `typed` is the shared typed-function instance (`mathTyped`); `createMathTSTyped()` builds a separate one. There is no per-instance `typed`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| The name `create`             | `create(factories, config)` builds a math instance.                                                                                                                                                                                                    | Root `create()` (core and `@danielsimonjr/mathts-typed-function`) builds a typed-function instance. `create(factories, scope)` of `@danielsimonjr/mathts-core/internal` only sorts and invokes factories. mathjs `create(all)` is compat.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `gcd` / `lcm` scalar dispatch | No bigint signature: a bigint converts to a number first (`gcd(12n, 8n)` is `4`, `lcm(4n, 6n)` is `12`, and a bigint outside the safe-integer range is a `TypeError`). Fraction never mixes with BigNumber (`TypeError`), also in `xgcd` and `invmod`. | The exact type is kept: `gcd(12n, 8n)` is `4n`, `lcm(4n, 6n)` is `12n`, with no safe-integer limit, and `gcd(fraction(12), bignumber(8))` is the BigNumber `4`. compat `gcd`, `lcm`, `xgcd` and `invmod` follow mathjs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

### Errors and messages (#1799)

`@danielsimonjr/mathts-core` exports one error hierarchy, and every package takes
its classes from there, so `instanceof` gives the same answer in all of them
(`functions.ArgumentsError === core.ArgumentsError`).

| Class                    | Extends          | `code`                                                                                        | Data fields                                               |
| ------------------------ | ---------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `MathError`              | `Error`          | `MATH_ERROR`, or the `code` option (core uses `FACTORY_MISSING_DEPENDENCIES`)                 | `details`, `cause`                                        |
| `ArgumentsError`         | `Error`          | `ARGUMENTS_COUNT`                                                                             | `fn`, `count`, `min`, `max`                               |
| `DimensionError`         | `RangeError`     | `DIMENSION_MISMATCH`                                                                          | `actual`, `expected`, `relation`                          |
| `IndexError`             | `RangeError`     | `INDEX_OUT_OF_RANGE`                                                                          | `index`, `min`, `max`                                     |
| `DomainError`            | `MathError`      | `DOMAIN_ERROR`                                                                                | `fn`, `value`, `domain`, `cause`                          |
| `NumericError`           | `MathError`      | `SINGULAR_MATRIX`, `NO_CONVERGENCE`, `NUMERIC_OVERFLOW`, `PRECISION_LOSS`, or `NUMERIC_ERROR` | `reason`, `fn`, `iterations`, `cause`                     |
| `ParseError`             | `SyntaxError`    | `PARSE_ERROR`                                                                                 | `offset`, `char`, `line`, `column`, `expression`, `cause` |
| `UnitParseError`         | `Error`          | `UNIT_PARSE`                                                                                  |                                                           |
| `DimensionMismatchError` | `Error`          | `UNIT_DIMENSION_MISMATCH`                                                                     |                                                           |
| `AmbiguousUnitError`     | `UnitParseError` | `UNIT_AMBIGUOUS`                                                                              | `token`, `readings`                                       |

```typescript
import { IndexError, isMathError, formatErrorMessage } from '@danielsimonjr/mathts-core';

try {
  throw new IndexError(5, 3);
} catch (error) {
  if (isMathError(error) && error.code === 'INDEX_OUT_OF_RANGE') {
    error.message; // 'Index out of range (5 > 2)'
  }
}
formatErrorMessage('ARGUMENTS_COUNT', { fn: 'add', count: 1, min: 2 });
// 'Wrong number of arguments in function add (1 provided, 2 expected)'
```

- **Codes.** `ErrorCode` is the union of the codes above, `ERROR_CODES` lists them, and
  `formatErrorMessage(code, params)` builds the message of a code from typed parameters.
- **The test for "an error of MathTS" is `isMathError(error)`, not `instanceof MathError`.**
  `ArgumentsError`, `DimensionError`, `IndexError` and `ParseError` keep the prototype chain
  of their mathjs counterpart, so they do not extend `MathError`. On those classes and on
  the unit errors, `code` and `isMathError` are prototype accessors: the own properties,
  `Object.keys` and `JSON.stringify` of an instance are the same as before.
- **The message text is frozen.** The messages of `ArgumentsError`, `DimensionError` and
  `IndexError` equal the mathjs 15.3.0 text byte for byte, and
  `core/tests/error/error-framework.test.ts` compares them with the mathjs classes. The
  constructors, the `name` values and the data fields did not change either. Read `code`
  and the data fields in a program; do not match on the message.
- **`ArgumentsError` moved to core.** `@danielsimonjr/mathts-functions` still exports it,
  as a re-export of the core class.
- **The native packages throw `ParseError`, `NumericError` and `DomainError` (breaking).**
  The message text of every site is the same as before; the class, the `name` and the own
  properties changed.

  | Failure                          | Before                 | Now                                           | Thrown by                                                                                                                                                                                                                    |
  | -------------------------------- | ---------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Syntax error in an expression    | `SyntaxError` + `char` | `ParseError` (`PARSE_ERROR`), a `SyntaxError` | `parse`, `evaluate`, `compileExpr`, `parser().evaluate`, and the functions that take an expression string (`simplify`, `derivative`, `rationalize`, `resolve`, ...)                                                          |
  | Singular matrix                  | `Error`                | `NumericError` (`SINGULAR_MATRIX`)            | `inv`, `lsolve`, `usolve`, `lusolve`, `slu`, `linsolve`, `matrixPower`, `ols`, `ldl`, `katzCentrality`, `lfilterZi`, `fsolve` (singular Jacobian), and `lu` of `@danielsimonjr/mathts-matrix`                                |
  | Iteration that does not converge | `Error`                | `NumericError` (`NO_CONVERGENCE`)             | `sqrtm`, `eigs`, `gamma` (BigNumber), `remez`, `ellip`, `fsolve`, `newton`, `secant`, `ridders`, `fixedPoint`, the symmetric tridiagonal eigen solvers; `GL4ConvergenceError` is now a `NumericError` subclass (same `name`) |
  | Internal overflow                | `Error`                | `NumericError` (`NUMERIC_OVERFLOW`)           | `matrixLogm`                                                                                                                                                                                                                 |
  | Argument outside the domain      | `Error`                | `DomainError` (`DOMAIN_ERROR`)                | `factorial` of a negative value; the parameter checks of the distribution objects (`normalDist`, `betaDist`, ...), of the noncentral CDFs and `vonMisesPDF`, and of `lerchPhi`, `coulombF`, `coulombG`, `jacobiElliptic`     |

  ```typescript
  import { isMathError, NumericError, ParseError } from '@danielsimonjr/mathts-core';
  import { evaluate, inv } from '@danielsimonjr/mathts-functions';

  try {
    inv([
      [1, 2],
      [2, 4],
    ]);
  } catch (error) {
    if (isMathError(error) && error.code === 'SINGULAR_MATRIX') {
      error.message; // 'Cannot calculate inverse, determinant is zero' (unchanged)
      (error as NumericError).fn; // 'inv'
    }
  }
  try {
    evaluate('x = 1\ny = (2');
  } catch (error) {
    if (error instanceof ParseError) {
      error.char; // 13, as before
      [error.line, error.column]; // [2, 7]
    }
  }
  ```

  What to change in a caller:
  - `error instanceof SyntaxError` and `error.char` still hold for a syntax error.
    `error.name === 'SyntaxError'`, `error.constructor === SyntaxError` and
    `Object.keys(error)` do not: the name is `'ParseError'` and the error has `offset`,
    `line`, `column` and `expression` as well.
  - `error instanceof Error` still holds for the numeric and the domain errors.
    `error.constructor === Error` and `error.name === 'Error'` do not. Test
    `isMathError(error) && error.code === '...'`.
  - A site that threw a `RangeError` or a `TypeError` keeps that class (for example the
    `RangeError` of `eigs` for a non-finite entry, and of the signal and statistics
    parameter checks). They have no code yet.
  - `new NumericError({ reason, fn, message })` and `new DomainError({ fn, value, domain,
message })` take an optional `message`: the error keeps that text and still carries the
    structured fields and the code.

- **`@danielsimonjr/mathts-compat` still throws the mathjs errors.** Its module
  `error-mapping.ts` turns a `ParseError` into a plain `SyntaxError` with `char`, and a
  `NumericError`, a `DomainError` or a `MathError` into a plain `Error`, with the same
  message and no other own property. It does so in `evaluate`, `compile`, `parse`,
  `parser`, the chain, and the functions that can reach one of the native sites above
  (`MATHJS_ERROR_BOUNDARY_NAMES`). So `error.name`, `error.constructor` and
  `Object.keys(error)` of an error from compat are those of mathjs 15.3.0, also when the
  same process uses the native packages. `compat.ArgumentsError`, `compat.DimensionError`
  and `compat.IndexError` are the core classes (behind a guard that throws when the
  constructor is called without `new`, as mathjs does).
- **`MathjsError` is removed.** The base class is `MathError`
  (`core/src/error/MathError.ts`), on the package root and on
  `@danielsimonjr/mathts-core/internal`. No alias remains (#1800): import `MathError`. The
  error `name` is `MathError`, and `isMathError` replaces the `isMathjsError` property.

---

## Renamed in the #1800 release: no `mathjs` in MathTS-owned names

MathTS-owned identifiers that were named after mathjs have MathTS names. These
are breaking renames with no deprecated alias. Names of
`@danielsimonjr/mathts-compat` (`MathJSConfig`, `MathjsFraction`, ...) are
unchanged: they describe the mathjs API that compat emulates.

| Package                                            | Old                                                                                                                       | New                                                                     |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `functions`                                        | `factory_mathjsCompat`                                                                                                    | `factory_compatBridge`                                                  |
| `functions`                                        | `MathJSDenseMatrix`, `MathJSSparseMatrix` (classes, and their `constructor.name`)                                         | `BridgeDenseMatrix`, `BridgeSparseMatrix`                               |
| `functions`                                        | `MathJsInstance`                                                                                                          | `MathTSInstance`                                                        |
| `functions` (`types/index.d.ts`)                   | `MathJsFactory`, `MathJsChain`, `MathJsFunctionName`, `MathJsInterface`                                                   | `MathTSFactory`, `MathTSChain`, `MathTSFunctionName`, `MathTSInterface` |
| `functions` (`types/index.d.ts`)                   | `MathJsStatic` (deprecated alias)                                                                                         | removed; use `MathTSInstance`                                           |
| `functions` (`types/index.d.ts`)                   | `MathJSON`                                                                                                                | `UnitJSON`                                                              |
| `core/internal`                                    | `MathJsConfig` (alias)                                                                                                    | removed; use `ConfigOptions`                                            |
| `core/internal`                                    | `createMathjsUnitClass`                                                                                                   | `createCompatUnitClass`                                                 |
| `expression`, `parser`, `ast`, `evaluator`         | `EvaluatePolicy` value `'mathjs'`, `{ policy: 'mathjs' }`                                                                 | `'compat'`, `{ policy: 'compat' }`                                      |
| `expression`                                       | `createParse` option `mathjsSyntax`                                                                                       | `compatSyntax`                                                          |
| `functions` (internal factory, not a root export)  | `createMathjsSum`                                                                                                         | `createCompatBridgeSum`                                                 |
| `functions` (internal factories, not root exports) | `createMathjs<Name>` / `createMathJS<Name>` for Subtract, MapSlices, Mode, Prod, Resize, Sqrt, UnaryMinus, Lgamma, ToBest | `createCompat<Name>`                                                    |
| `functions` (internal factories, not root exports) | `MathjsMapSlicesDependencies`, `registerMathjsFactoryTypes`                                                               | `CompatMapSlicesDependencies`, `registerCompatFactoryTypes`             |
| `functions` (internal factories, not root exports) | the 51 `mathjsCreate*` physical-constant factories                                                                        | `compatCreate*`                                                         |

**The JSON type key is `mathts`.** Native `toJSON()` (Complex, Fraction,
BigNumber, Unit, Range, the matrices, Index, ResultSet, Chain, Help, Parser,
every expression node) and the `replacer` of `functions` write the type under
the key `mathts`:

```ts
import { complex, reviver } from '@danielsimonjr/mathts-functions';

JSON.stringify(complex(1, 2)); // '{"mathts":"Complex","re":1,"im":2}' (was "mathjs")
JSON.parse('{"mathts":"Complex","re":1,"im":2}', reviver); // Complex 1 + 2i
JSON.parse('{"mathjs":"Complex","re":1,"im":2}', reviver); // Complex 1 + 2i: the mathjs key still reads
```

- **Reading:** every native `reviver` and `fromJSON` accepts both keys, so JSON
  written by mathjs or by an earlier MathTS still revives. Code of your own that
  tests `'mathjs' in value` must also accept `mathts`.
- **compat:** `@danielsimonjr/mathts-compat` keeps writing `mathjs`, so its
  output equals that of mathjs, and its `reviver` reads both keys.
- **One key per process:** compat shares the native classes, so the write key is
  a process-wide setting. Loading compat selects `mathjs` for every `toJSON()`,
  including values built through the native packages in the same process.

---

## Breaking changes from mathjs v15

The following changes affect code that bypasses the compat shim and calls
MathTS packages directly.

### Functions that are async

`parallelIFFT` is `async` in MathTS (it was synchronous in mathjs). Await it, or it
returns a `Promise` rather than a value.

`characteristicPolynomial`, `matrixPower`, `matrixLog`, `polarDecomposition`,
`jordanForm`, `spectrogram` and `fft2d` were async in earlier MathTS releases. These functions are
synchronous again, as in mathjs. Code that awaits these functions still works. `.then` on
the return value does not work.

### New typed overloads for scalar types

`bigint` is a first-class dispatch type for arithmetic and bitwise ops. Code
that passes `BigInt` values and expects them to be coerced to `number` will now
get a `bigint` result instead.

### Matrix constructor signature

`DenseMatrix` takes `(rows, cols, data?)` — not a single data argument.
If your code calls `new DenseMatrix(data)` it will throw "Matrix dimensions
must match". Use `DenseMatrix.fromArray(array)` for the convenience constructor.

### `m.get([row, col])` vs `m.get(row, col)`

mathjs uses `m.get([row, col])` (array index). MathTS `DenseMatrix` uses
`m.get(row, col)` (positional args). The compat shim normalizes this via
`BridgeDenseMatrix`.

### `math.bignumber` vs `BigNumber.parse`

```ts
// mathjs
const bn = math.bignumber('123.456');

// MathTS typed-function path
import { BigNumber } from '@danielsimonjr/mathts-core';
const bn = BigNumber.parse('123.456');

// MathTS compat path
const bn = math.bignumber('123.456'); // still works via compat shim
```

### `bn.toNumber()` alias

`BigNumber.prototype.toNumber()` is now available as an alias of `.valueOf()`.
Earlier MathTS versions only had `.valueOf()`.

### WebGPU operations are opt-in, f32 only

`gpuMatmul`, `gpuAdd`, `gpuTranspose`, `gpuScale` are new async exports in
`@danielsimonjr/mathts-functions`. They are not invoked by the regular
`multiply`/`add` dispatch path. If you need GPU acceleration, call them
explicitly. Be aware they compute in 32-bit float (WGSL has no f64).

---

## Not yet ported

Everything mathjs v15 exposes now has a typed-function equivalent on
`@danielsimonjr/mathts-functions`, including the two categories that were
compat-only in earlier releases:

- **Units** — `unit`, `to`, `toBest`, `createUnit`, `splitUnit` are typed exports
  (`import { unit, to } from '@danielsimonjr/mathts-functions'`); the `Unit` class
  lives in `@danielsimonjr/mathts-core` (also re-exported by `@danielsimonjr/mathts-units`).
- **Chaining API** — `chain(3).add(4).done()` is a typed export (`chain`). For a function exported only by the native functions package, pass the import to `pipe`. For example, importing `chain` and `ptp` gives `chain([2, 4, 8]).pipe(ptp).done() === 6`. Extra arguments follow the function and each call returns a new chain.

The compat shim still covers both through `math.unit` / `math.chain`.

Symbolic differentiation is on the typed surface: `import { derivative } from
'@danielsimonjr/mathts-functions'` (`derivative('x^2', 'x').toString()` →
`'2 * x'`). Same for `integrate`, `simplify`, and the rest of the CAS exports.

If a function you need is missing from the typed layer, the compat shim should
cover it. If neither covers it, please file an issue.

---

## Performance migration path

### When to use the parallel/WASM tier

The typed `Float64Array` overloads run on the calling thread. They do not use the worker
pool by themselves. To use workers, call `ComputePool` directly. For `computePool.matmul`,
the `matmul` entry of `thresholdByOp` (default 4,096 elements, 64x64) sets the size at which
the call goes to the workers. The `erfc`, `besselJ`, `spectrogram`, `fft2d`, `normalCDF`,
`matrixPower` and `characteristicPolynomial` entries remain in the type for compatibility,
but no function reads them. They are `@deprecated`.

A 2026-05-23 CI run found the `matmul` break-even at 64x64. A 2026-11-09 run on a
developer machine under load found no break-even up to 512x512. In that run,
`computePool.matmul` was 0.49-1.06x the speed of the synchronous `matmul`. The two were
about equal near 96x96 to 128x128 (3 runs).
Run `bun run bench:parallel` on your target hardware to get representative
numbers, then override via `thresholdByOp`:

```ts
import { ComputePool } from '@danielsimonjr/mathts-parallel';

const pool = new ComputePool({
  thresholdElements: 50_000,
  thresholdByOp: {
    matmul: 1_024, // smaller threshold if you have faster workers
    erfc: 'never', // disable parallel erfc for this instance
  },
});
```

### Bitwise WASM threshold

`WASM_BITWISE_THRESHOLD` exists in `functions/src/wasm/bitwise/wasm-bridge.ts`, but
`wasmPolicyAllows` has no bitwise entries, so those kernels never run on WASM today.
Worker-pool bitwise ops (`bitAnd`, `bitOr`, …) are `'never'` in `DEFAULT_THRESHOLD_BY_OP`.
Treat `Int32Array` bitwise calls as in-process JS. `overrideWasmPolicy` exists in
`policy.ts` for tests but is not a public `functions` export; changing production
dispatch requires editing policy after re-measuring with
`tools/benchmark/wasm/opt-in.bench.ts`.

---

## Type-checking

If your existing code does:

```ts
import * as math from 'mathjs';
math.add(1, 2); // typed as any
```

switching to the typed-function path gives you precise IntelliSense and
compile-time overload resolution:

```ts
import { add } from '@danielsimonjr/mathts-functions';
// add(number, number): number
// add(Complex, Complex): Complex
// add(BigNumber, BigNumber): BigNumber
// add(Float64Array, Float64Array): Float64Array
```

The compat shim (`@danielsimonjr/mathts-compat`) uses a broader `any`-heavy
surface for the `math.*` namespace because it must mirror mathjs's dynamic
factory system. For full IntelliSense, prefer the typed-function imports.

---

## Workbook and expression evaluation

`@danielsimonjr/mathts-expression` provides:

- `parse(expr)` — returns an AST (16 node types)
- `compileExpr(expr)` — returns a reusable compiled expression
- `evaluate(expr, scope?)` — parse + evaluate in one call
- `parser(options?)` — stateful parser (an instance of `Parser`) that retains scope across calls

`@danielsimonjr/mathts-workbook` provides a YAML-based reactive notebook
runtime (`.mtsw` files) with a CLI (`mtsw run <file>`). Cells evaluate via
`evaluate()` from `mathts-functions` with expression-sandbox access controls.

If you used `math.parse` / `math.compile` / `math.evaluate` directly, these
packages are the MathTS equivalents. Their own READMEs (when written) will
document the full API.

### Displaying decomposition results

Use the native `format` function to display the factors and permutations returned
by an expression. For example:

```ts
import { evaluate, format } from '@danielsimonjr/mathts-functions';

const factors = evaluate('lup([[2, 1], [1, 4]])');
format(factors);
// {"L": [[1, 0], [0.5, 1]], "U": [[2, 1], [0, 3.5]], "p": [0, 1]}
```

The same call displays the `Q` and `R` of a QR decomposition and the sparse
factors and permutations of `slu`. Safe evaluation returns a record of the
fields. JavaScript's default string conversion of that record is `[object Object]`.

### Breaking: exact bigint quotients and type-stable bigint powers (#1872)

- `divide(bigint, bigint)` returns the exact Fraction for every pair: `divide(3n, 2n)` is 3/2
  (mathjs 15.3.0 and native before: `1n`, the truncated quotient). The `/` operator of the native
  expression parser follows. Integer division is the new `floorDivide` (number, bigint, Fraction,
  BigNumber), with `a = floorDivide(a, b) * b + mod(a, b)`. `divideScalar` and `dotDivide` keep
  the truncating bigint row: compat re-exports them and mathjs pins `1n`.
- `pow(bigint, bigint)` with a negative exponent is a `RangeError` that names
  `pow(fraction(a), b)` (before: a Fraction, so the result type depended on the sign of the
  exponent). A bigint with a number in `subtract`, `divide` and `pow` gives a number, as in `add`.
- `modPow` of three numbers returns a number (before: a bigint); `digitSum` of a bigint returns a
  bigint; `chineseRemainder` of numbers throws a `RangeError` when the solution is above 2^53 − 1.

### Breaking: a matrix literal follows `config.matrix` (#1860)

The literal `[...]` in an expression of the native packages used to be a plain Array in
`evaluate`, `compileExpr` and `parser().evaluate` (only `parse(expr).evaluate()` gave a
matrix). It now follows `config.matrix` in every entry point, as in mathjs: a dense matrix
under the default `'Matrix'`, an Array under `'Array'`, for the process-wide `config` and for
a `runWithConfig` overlay. Everything built on these entry points follows: the workbook
cells, `ResultSet` entries, function definitions and `map`/`filter` callbacks that return a
literal.

| Expression                    | Before (native)          | Now, `matrix: 'Matrix'` (default)           | Now, `matrix: 'Array'` |
| ----------------------------- | ------------------------ | ------------------------------------------- | ---------------------- |
| `[1, 2, 3]`                   | `[1, 2, 3]` (Array)      | dense matrix, `toArray()` is `[1, 2, 3]`    | `[1, 2, 3]`            |
| `[1, 2; 3, 4]'`               | `[[1, 3], [2, 4]]`       | 2 x 2 dense matrix                          | Array                  |
| `[1, 2, 3] + [4, 5, 6]`       | `[5, 7, 9]`              | dense matrix                                | Array                  |
| `[[1, 2], [3]]`               | `[[1, 2], [3]]` (ragged) | `DimensionError`                            | ragged Array           |
| `[]`                          | `[]`                     | empty dense matrix of size `[0]`            | `[]`                   |
| `String(evaluate('[1, 2]'))`  | `'1,2'`                  | `'[1, 2]'`                                  | `'1,2'`                |
| `JSON.stringify(...)`         | `[1,2]`                  | `{"mathts":"DenseMatrix","data":[1,2],...}` | `[1,2]`                |
| `sum([1, 2, 3])`, `[1, 2][2]` | a number                 | the same number                             | the same number        |

A function with a Matrix signature receives the matrix, so the result is that of the
programmatic call with `matrix(...)` input. A function without one (a signal, point,
coefficient or adjacency list: `dct`, `distance2D`, `polyFit`, `convolve`, ...) receives the
Array form of a matrix argument and returns what it returns for an Array. The constructors
(`matrix`, `sparse`), the type guards and the converters that return a matrix for a matrix
(`bignumber`, `complex`, `eigs`, ...) still receive the matrix.

To keep Arrays, set `config({ matrix: 'Array' })`, or run the call in
`runWithConfig({ matrix: 'Array' }, () => evaluate(expr))`. A compiled expression keeps the
kind of the config it was compiled under.

---

## See also

- [`CHANGELOG.md`](../CHANGELOG.md) — detailed record of all changes
- [`docs/Architecture/OVERVIEW.md`](./Architecture/OVERVIEW.md) — full package
  and metrics overview
- [`docs/reference/functions.md`](./reference/functions.md) — complete
  typed-function export reference with acceleration column
- [`docs/migration/api-diff.md`](./migration/api-diff.md) — API-level diff
  table (mathjs name vs MathTS equivalent)
- [Function reference site](https://danielsimonjr.com/MathTS/) — searchable per-function pages generated from `docs/reference/functions.md`
