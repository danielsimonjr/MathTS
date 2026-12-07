# @danielsimonjr/mathts-functions API Reference

Mathematical functions with automatic type dispatch. The domain tables below are a
**curated highlight** of commonly-used functions with signatures and examples; for the
**complete, always-current list of every export**, see the generated
[Complete export index](#complete-export-index) at the end of this document (kept in
sync by `npm run docs:functions`).

## Installation

```bash
npm install @danielsimonjr/mathts-functions
```

## Overview

All functions use typed-function for automatic type dispatch:

```typescript
import { add } from '@danielsimonjr/mathts-functions';

// Works with numbers
add(1, 2); // 3

// Works with Complex
add(new Complex(1, 2), new Complex(3, 4)); // Complex(4, 6)

// Works with Fraction
add(new Fraction(1, 2), new Fraction(1, 3)); // Fraction(5, 6)

// Works with BigNumber
add(BigNumber.parse('0.1'), BigNumber.parse('0.2')); // BigNumber(0.3)
```

### Runtime configuration

`config()` reads or merges the process-wide `DEFAULT_CONFIG` (mathjs-compatible). Use
`runWithConfig(partial, fn)` for a synchronous overlay while `fn` runs. Missing overlay
keys fall back to `DEFAULT_CONFIG`. Nested calls replace the overlay (they do not
stack-merge with the parent); the stack is popped in `finally` (including on throw).
If `fn` returns a Promise, config reads in a `.then` / `await` continuation see the
base config — the overlay is already gone.

```typescript
import { config, runWithConfig, evaluate } from '@danielsimonjr/mathts-functions';
import { Fraction } from '@danielsimonjr/mathts-core';

const half = runWithConfig({ number: 'Fraction' }, () => evaluate('1/2'));
// half is a Fraction; config().number is still 'number'
```

`@danielsimonjr/mathts-compat` `create(all, …)` uses the same overlay mechanism per
instance; see `docs/api/compat.md`.

---

## Arithmetic Functions

### Basic Operations

| Function     | Signature          | Description    |
| ------------ | ------------------ | -------------- |
| `add`        | `(a, b) => result` | Addition       |
| `subtract`   | `(a, b) => result` | Subtraction    |
| `multiply`   | `(a, b) => result` | Multiplication |
| `divide`     | `(a, b) => result` | Division       |
| `mod`        | `(a, b) => result` | Modulo         |
| `unaryMinus` | `(x) => result`    | Negation       |
| `unaryPlus`  | `(x) => result`    | Identity       |

### Power & Roots

| Function  | Signature               | Description |
| --------- | ----------------------- | ----------- |
| `pow`     | `(base, exp) => result` | Power       |
| `sqrt`    | `(x) => result`         | Square root |
| `cbrt`    | `(x) => result`         | Cube root   |
| `nthRoot` | `(x, n) => result`      | Nth root    |
| `square`  | `(x) => result`         | x²          |
| `cube`    | `(x) => result`         | x³          |

### Exponential & Logarithm

| Function | Signature       | Description               |
| -------- | --------------- | ------------------------- |
| `exp`    | `(x) => result` | e^x                       |
| `expm1`  | `(x) => result` | e^x − 1 (accurate near 0) |
| `log`    | `(x) => result` | Natural log               |
| `log10`  | `(x) => result` | Base-10 log               |
| `log2`   | `(x) => result` | Base-2 log                |
| `log1p`  | `(x) => result` | ln(1+x) (accurate near 0) |

### Absolute, Sign & Rounding

| Function | Signature                  | Description           |
| -------- | -------------------------- | --------------------- |
| `abs`    | `(x) => result`            | Absolute value        |
| `sign`   | `(x) => result`            | Sign (-1, 0, 1)       |
| `round`  | `(x, decimals?) => result` | Round to nearest      |
| `floor`  | `(x) => result`            | Round down            |
| `ceil`   | `(x) => result`            | Round up              |
| `fix`    | `(x) => result`            | Truncate towards zero |

### Number Theory

| Function | Signature           | Description             |
| -------- | ------------------- | ----------------------- |
| `gcd`    | `(a, b) => result`  | Greatest common divisor |
| `lcm`    | `(a, b) => result`  | Least common multiple   |
| `xgcd`   | `(a, b) => result`  | Extended GCD            |
| `norm`   | `(x, p?) => number` | p-norm                  |

### Example

```typescript
import { add, subtract, multiply, divide, pow, sqrt, abs } from '@danielsimonjr/mathts-functions';

add(1, 2); // 3
subtract(5, 3); // 2
multiply(3, 4); // 12
divide(10, 2); // 5
pow(2, 8); // 256
sqrt(16); // 4
abs(-5); // 5
```

---

## Trigonometric Functions

### Basic Trig

| Function | Signature       | Description |
| -------- | --------------- | ----------- |
| `sin`    | `(x) => result` | Sine        |
| `cos`    | `(x) => result` | Cosine      |
| `tan`    | `(x) => result` | Tangent     |
| `cot`    | `(x) => result` | Cotangent   |
| `sec`    | `(x) => result` | Secant      |
| `csc`    | `(x) => result` | Cosecant    |

### Inverse Trig

| Function | Signature          | Description              |
| -------- | ------------------ | ------------------------ |
| `asin`   | `(x) => result`    | Arc sine                 |
| `acos`   | `(x) => result`    | Arc cosine               |
| `atan`   | `(x) => result`    | Arc tangent              |
| `atan2`  | `(y, x) => result` | Two-argument arc tangent |
| `acsc`   | `(x) => result`    | Arc cosecant             |
| `asec`   | `(x) => result`    | Arc secant               |
| `acot`   | `(x) => result`    | Arc cotangent            |

### Hyperbolic

| Function | Signature       | Description                |
| -------- | --------------- | -------------------------- |
| `sinh`   | `(x) => result` | Hyperbolic sine            |
| `cosh`   | `(x) => result` | Hyperbolic cosine          |
| `tanh`   | `(x) => result` | Hyperbolic tangent         |
| `asinh`  | `(x) => result` | Inverse hyperbolic sine    |
| `acosh`  | `(x) => result` | Inverse hyperbolic cosine  |
| `atanh`  | `(x) => result` | Inverse hyperbolic tangent |

### Utilities

| Function    | Signature             | Description        |
| ----------- | --------------------- | ------------------ |
| `toRadians` | `(deg) => number`     | Degrees to radians |
| `toDegrees` | `(rad) => number`     | Radians to degrees |
| `hypot`     | `(...args) => number` | Hypotenuse         |

### Example

```typescript
import { sin, cos, tan, atan2 } from '@danielsimonjr/mathts-functions';

sin(0); // 0
cos(0); // 1
tan(Math.PI / 4); // ~1
atan2(1, 1); // Math.PI / 4

// Works with Complex
sin(new Complex(0, 1)); // i * sinh(1)
```

---

## Statistical Functions

### Basic Statistics

| Function | Signature           | Description     |
| -------- | ------------------- | --------------- |
| `sum`    | `(arr) => number`   | Sum of array    |
| `mean`   | `(arr) => number`   | Arithmetic mean |
| `median` | `(arr) => number`   | Median value    |
| `mode`   | `(arr) => number[]` | Mode(s)         |
| `min`    | `(arr) => number`   | Minimum         |
| `max`    | `(arr) => number`   | Maximum         |

### Variance & Deviation

| Function   | Signature                         | Description               |
| ---------- | --------------------------------- | ------------------------- |
| `variance` | `(arr, normalization?) => number` | Variance                  |
| `std`      | `(arr, normalization?) => number` | Standard deviation        |
| `mad`      | `(arr) => number`                 | Median absolute deviation |

`mad([1, 2, 3, 4, 5])` is **1** (median of |xᵢ − median|). `parallelStatMAD` /
`parallelStatMeanAD` are the **mean** absolute deviation from the mean (**1.2** on the same
array, returned as a `Promise`); they are not interchangeable with factory `mad`.

### Advanced

| Function      | Signature                         | Description                                                                            |
| ------------- | --------------------------------- | -------------------------------------------------------------------------------------- |
| `prod`        | `(arr) => number`                 | Product of array                                                                       |
| `quantileSeq` | `(arr, q) => number`              | Quantile (0–1)                                                                         |
| `histogram`   | `(arr, bins?) => {counts, edges}` | Histogram bin counts and edges (default 10 bins)                                       |
| `cumsum`      | `(arr) => number[]`               | Cumulative sum                                                                         |
| `corr`        | `(a, b) => number`                | Pearson correlation                                                                    |
| `distance`    | `(a, b, c?) => number`            | Geometric distance: point-point (2-D/3-D/N-D arrays) or point-line (mathjs `distance`) |

Every function in the tables above is synchronous for both `number[]` and `Float64Array` input. The
async, pool-backed variants are the separate `parallelStat*` exports (`parallelStatSum`,
`parallelStatMean`, `parallelStatMedian`, `parallelStatStd`, …); they always return a `Promise`, even
for a plain array, and whether they use workers depends on per-op thresholds in `ComputePool` (the
reductions are `'never'` by default, so they run inline).

### Example

```typescript
import { sum, mean, std, min, max } from '@danielsimonjr/mathts-functions';

const data = [1, 2, 3, 4, 5];

sum(data); // 15
mean(data); // 3
std(data); // ~1.58
min(data); // 1
max(data); // 5
```

---

## Signal Processing

### FFT

| Function               | Signature                             | Description                                                                        |
| ---------------------- | ------------------------------------- | ---------------------------------------------------------------------------------- |
| `parallelFFT`          | `(x) => Promise<{real, imag, …}>`     | Fast Fourier Transform                                                             |
| `parallelIFFT`         | `(X) => Promise<{real, imag, …}>`     | Inverse FFT                                                                        |
| `parallelFFTMagnitude` | `(spectrum) => Promise<Float64Array>` | FFT magnitude spectrum of a `parallelFFT` result (or `(real, imag)` Float64Arrays) |
| `parallelFFTPower`     | `(spectrum) => Promise<Float64Array>` | FFT power spectrum (\|X\|²) of a `parallelFFT` result (or `(real, imag)`)          |

### Convolution & Correlation

| Function           | Signature                         | Description                                    |
| ------------------ | --------------------------------- | ---------------------------------------------- |
| `parallelConv`     | `(a, b) => Promise<Float64Array>` | FFT convolution                                |
| `parallelXCorr`    | `(a, b) => Promise<Float64Array>` | Cross-correlation (async, reversed kernel)     |
| `parallelAutoCorr` | `(a) => Promise<Float64Array>`    | Auto-correlation                               |
| `crossCorrelation` | `(a, b) => number[]`              | Sync sliding dot product (not `parallelXCorr`) |
| `autoCorrelation`  | `(a) => number[]`                 | Sync autocorrelation (not `parallelAutoCorr`)  |

### Analysis

| Function      | Signature                  | Description                  |
| ------------- | -------------------------- | ---------------------------- |
| `groupDelay`  | `(b, a, w?) => {w, delay}` | Group delay of filter b/a    |
| `unwrapPhase` | `(phase) => number[]`      | Unwrap phase discontinuities |

The barrel also exports factory-layer and scipy-style helpers (`fft`, `rfft`, `firwin`, `butter`,
`welchPSD`, …) — see the [complete export index](#complete-export-index).

### Example

```typescript
import { parallelFFT, parallelIFFT, parallelConv } from '@danielsimonjr/mathts-functions';

const signal = [1, 2, 3, 4];
const spectrum = await parallelFFT(signal);
const recovered = await parallelIFFT(spectrum);

const kernel = [1, 0, -1];
const filtered = await parallelConv(signal, kernel);
```

---

## Special Functions

| Function   | Signature          | Description                                                                                                                            |
| ---------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `lgamma`   | `(x) => number`    | Natural log of \|Γ(x)\|; negative non-integers are finite; the mathjs factory `lgammaNumber` returns `NaN` for every negative argument |
| `erfc`     | `(x) => number`    | Complementary error function                                                                                                           |
| `beta`     | `(a, b) => number` | Beta function B(a,b)                                                                                                                   |
| `gammainc` | `(a, x) => number` | Regularized lower incomplete gamma P(a, x)                                                                                             |
| `digamma`  | `(x) => number`    | Digamma function ψ(x)                                                                                                                  |
| `besselJ0` | `(x) => number`    | Bessel J₀(x)                                                                                                                           |
| `besselJ1` | `(x) => number`    | Bessel J₁(x)                                                                                                                           |
| `besselY0` | `(x) => number`    | Bessel Y₀(x)                                                                                                                           |
| `besselY1` | `(x) => number`    | Bessel Y₁(x)                                                                                                                           |

```typescript
import { erfc, beta, besselJ0 } from '@danielsimonjr/mathts-functions';

erfc(1.0); // 0.1573...
beta(2, 3); // 0.0833...
besselJ0(0); // 1.0
```

---

## Probability Distributions

| Function         | Signature                    | Description               |
| ---------------- | ---------------------------- | ------------------------- |
| `normalPDF`      | `(x, mu?, sigma?) => number` | Normal PDF                |
| `normalCDF`      | `(x, mu?, sigma?) => number` | Normal CDF                |
| `exponentialPDF` | `(x, lambda) => number`      | Exponential PDF           |
| `exponentialCDF` | `(x, lambda) => number`      | Exponential CDF           |
| `poissonPMF`     | `(k, lambda) => number`      | Poisson PMF               |
| `binomialPMF`    | `(k, n, p) => number`        | Binomial PMF              |
| `geometricPMF`   | `(k, p) => number`           | Geometric PMF             |
| `bernoulliPMF`   | `(k, p) => number`           | Bernoulli PMF             |
| `entropy`        | `(probs) => number`          | Shannon entropy           |
| `jsDivergence`   | `(p, q) => number`           | Jensen-Shannon divergence |

```typescript
import { normalPDF, normalCDF, poissonPMF } from '@danielsimonjr/mathts-functions';

normalPDF(0); // 0.3989... (standard normal)
normalCDF(1.96); // ~0.975
poissonPMF(3, 2); // P(X=3) where lambda=2
```

---

## Geometry

| Function                | Signature                              | Description                                |
| ----------------------- | -------------------------------------- | ------------------------------------------ |
| `distance2D`            | `(p1, p2) => number`                   | 2D Euclidean distance                      |
| `distance3D`            | `(p1, p2) => number`                   | 3D Euclidean distance                      |
| `distanceND`            | `(p1, p2) => number`                   | N-dimensional distance                     |
| `angle2D`               | `(v1, v2) => number`                   | Angle between 2D vectors                   |
| `angle3D`               | `(v1, v2) => number`                   | Angle between 3D vectors                   |
| `cross3D`               | `(a, b) => number[]`                   | 3D cross product                           |
| `dot3D`                 | `(a, b) => number`                     | 3D dot product                             |
| `triangleArea`          | `(p1, p2, p3) => number`               | Triangle area                              |
| `polygonArea`           | `(pts) => number`                      | Polygon area (shoelace)                    |
| `convexHull`            | `(pts) => ConvexHullResult`            | Convex hull (2-D/3-D)                      |
| `pointInPolygon`        | `(pt, poly) => boolean`                | Point-in-polygon test                      |
| `rotateVector2D`        | `(v, angle) => number[]`               | Rotate 2D vector                           |
| `rotateVector3D`        | `(v, axis, angle) => number[]`         | Rotate 3D vector                           |
| `reflectVector`         | `(v, normal) => number[]`              | Reflect vector                             |
| `projectVector`         | `(v, onto) => number[]`                | Project vector                             |
| `distancePointToLine2D` | `(pt, l1, l2) => number`               | Point to line distance                     |
| `intersectLines2D`      | `(p1, d1, p2, d2) => number[] \| null` | Line intersection (point + direction each) |
| `intersectSegments2D`   | `(a1, a2, b1, b2) => number[] \| null` | Segment intersection (endpoints of each)   |

```typescript
import { distance2D, convexHull, triangleArea } from '@danielsimonjr/mathts-functions';

distance2D([0, 0], [3, 4]); // 5
triangleArea([0, 0], [4, 0], [0, 3]); // 6
```

### Computational geometry structures

Structured results pinned against the corresponding `scipy.spatial` routines.

| Function                | Signature                                                    | Description                             |
| ----------------------- | ------------------------------------------------------------ | --------------------------------------- |
| `convexHull`            | `(pts) => ConvexHullResult`                                  | Hull vertices/simplices + area & volume |
| `delaunay`              | `(pts) => DelaunayResult`                                    | Delaunay triangulation (2-D/3-D)        |
| `voronoi`               | `(pts) => VoronoiResult`                                     | Voronoi diagram (hull dual)             |
| `sphericalVoronoi`      | `(pts, radius?, center?) => SphericalVoronoiResult`          | Voronoi on a sphere                     |
| `alphaShape`            | `(pts, alpha) => AlphaShapeResult`                           | α-shape (concave hull)                  |
| `halfspaceIntersection` | `(halfspaces, interiorPoint) => HalfspaceIntersectionResult` | Vertex enumeration of `A·x + b ≤ 0`     |

`halfspaceIntersection` uses SciPy's convention: each halfspace is a row
`[a_1, …, a_d, b]` denoting `a·x + b ≤ 0` (to express `a·x ≤ c`, pass `[a…, −c]`).
It requires a **strictly interior** point and a **bounded** polytope, and is
implemented for 2-D and 3-D.

```typescript
import { convexHull, halfspaceIntersection } from '@danielsimonjr/mathts-functions';

convexHull([
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
  [0.5, 0.5],
]).vertices; // [0, 1, 2, 3] — the interior point is excluded

// Unit square [0,1]² recovered from its four edge halfspaces.
halfspaceIntersection(
  [
    [-1, 0, 0],
    [1, 0, -1],
    [0, -1, 0],
    [0, 1, -1],
  ],
  [0.5, 0.5]
).vertices; // the four corners, counter-clockwise
```

---

## Interpolation

| Function         | Signature                    | Description                     |
| ---------------- | ---------------------------- | ------------------------------- |
| `linearInterp`   | `(xs, ys, x) => number`      | Linear interpolation            |
| `lagrangeInterp` | `(xs, ys, x) => number`      | Lagrange polynomial             |
| `cubicSpline`    | `(xs, ys) => (x) => number`  | Natural cubic spline evaluator  |
| `hermiteInterp`  | `(xs, ys, dys, x) => number` | Hermite interpolation           |
| `pchipInterp`    | `(xs, ys, x) => number`      | Piecewise cubic Hermite (PCHIP) |
| `polyFit`        | `(xs, ys, deg) => number[]`  | Polynomial regression           |

```typescript
import { cubicSpline, polyFit, lagrangeInterp } from '@danielsimonjr/mathts-functions';

const xs = [0, 1, 2, 3];
const ys = [0, 1, 4, 9];
cubicSpline(xs, ys)(1.5); // 2.2
lagrangeInterp(xs, ys, 2.5); // 6.25
polyFit(xs, ys, 2); // [0, 0, 1]  (low-degree-first; y ≈ x²)
```

---

## Numerical Integration

| Function    | Signature                   | Description                                         |
| ----------- | --------------------------- | --------------------------------------------------- |
| `trapz`     | `(ys, xs?) => number`       | Trapezoidal rule                                    |
| `simpson`   | `(f, a, b, n?) => number`   | Simpson's rule (odd `n` is rounded up; default 100) |
| `gaussQuad` | `(f, a, b, n?) => number`   | Gaussian quadrature                                 |
| `romberg`   | `(f, a, b, tol?) => number` | Romberg integration                                 |

```typescript
import { trapz, gaussQuad } from '@danielsimonjr/mathts-functions';

const ys = [0, 0.25, 1, 2.25, 4];
trapz(ys); // 5.5 (unit spacing h = 1 when x is omitted)
gaussQuad((x) => x * x, 0, 2); // ~2.6667 (exact)
```

---

## Nonlinear least squares

`levenbergMarquardt` minimizes \(\|r(x)\|_2\) for a vector residual. Options (`LMOptions`) include `maxIter`, `tol`, and an optional analytic `jacobian`; when `jacobian` is omitted the solver uses `numericJacobian` with `scheme: 'forward'` and `h = 1e-7` (unchanged default). `curvefit` is a thin wrapper that builds residuals `y_i - f(x_i, p)` and calls the same solver. Stiff `solveODE`, `solveDAE`, and `solveBVP` (shooting) take their forward finite-difference Jacobians from the same `numericJacobian` helper (`step: { rel: 1e-7, floor: 1e-8 }` and optional `f0` on ODE/DAE; `h = 1e-7` on BVP). Forward differences on a linear map are exact for any step, up to floating-point rounding (about 1e-8 at `h = 1e-7`):

```ts
import { numericJacobian } from '@danielsimonjr/mathts-functions';
const A = [
  [1, 2],
  [3, 4],
];
const f = (v) => [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
numericJacobian(f, [1, 2], { scheme: 'forward', h: 1e-7 });
// => ≈ [[1, 2], [3, 4]] (each entry within ~1e-8)
```

`fitScalarParameters` fits free constants in a `ScalarNode` to columnar data using `compileScalarGradient` for residuals and (for `l2`) standard errors. Example (slope `a·x` on `(1,2),(2,4),(3,6)` → `a ≈ 2`, `restarts: 0`):

```ts
import { fitScalarParameters, scalar } from '@danielsimonjr/mathts-functions';
const node = scalar.op('*', [scalar.symbol('a'), scalar.symbol('x')]);
const x = new Float64Array([1, 2, 3]);
const y = new Float64Array([2, 4, 6]);
const { parameters } = fitScalarParameters(node, [x], y, ['x'], {
  parameters: ['a'],
  restarts: 0,
});
parameters[0]; // 2
```

`minimize` is the absolute-step / absolute-tolerance wrapper over `nelderMead`
(defaults `step` 0.1, `maxIter` 1000; returns the point `x`). `nelderMead` keeps
relative step and relative stop (defaults `step` 0.05, `maxIter` 2000) so
`fitScalarParameters` is unchanged. Typed options are `NelderMeadOptions.stepRule`
and `tolRule` (`'relative' | 'absolute'`), not boolean flags.

```ts
import { minimize, nelderMead } from '@danielsimonjr/mathts-functions';

minimize((x) => (x[0] - 1) ** 2 + (x[1] - 2) ** 2, [0, 0]); // ~[1, 2]
nelderMead((x) => (x[0] - 1) ** 2, [2]).x; // ~[1]; relative step 0.05 by default
```

---

## Combinatorics

| Function           | Signature          | Description           |
| ------------------ | ------------------ | --------------------- |
| `fibonacci`        | `(n) => number`    | Fibonacci number F(n) |
| `lucas`            | `(n) => number`    | Lucas number L(n)     |
| `doubleFactorial`  | `(n) => number`    | n!! double factorial  |
| `risingFactorial`  | `(x, n) => number` | Pochhammer symbol     |
| `fallingFactorial` | `(x, n) => number` | Falling factorial     |
| `subfactorial`     | `(n) => number`    | Derangements D(n)     |

```typescript
import { fibonacci, subfactorial } from '@danielsimonjr/mathts-functions';

fibonacci(10); // 55
subfactorial(4); // 9 (derangements of 4 items)
```

---

## Comparison Functions

| Function    | Signature                | Description           |
| ----------- | ------------------------ | --------------------- |
| `equal`     | `(a, b) => boolean`      | Equality              |
| `smaller`   | `(a, b) => boolean`      | Less than             |
| `larger`    | `(a, b) => boolean`      | Greater than          |
| `smallerEq` | `(a, b) => boolean`      | Less than or equal    |
| `largerEq`  | `(a, b) => boolean`      | Greater than or equal |
| `compare`   | `(a, b) => -1 \| 0 \| 1` | Three-way comparison  |

---

## Scalar evaluation & Pareto selection

Helpers over `ScalarNode` trees from `@danielsimonjr/mathts-expression`.

| Function / type             | Signature / role                                                             | Description                                       |
| --------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------- |
| `evaluateScalar`            | `(node, scope?) => number`                                                   | Interpret one scalar tree row                     |
| `scalarToNode`              | `(node: ScalarNode) => MathNode`                                             | Wired expression AST (no string parse)            |
| `nodeToScalar`              | `(node: MathNode) => ScalarNode`                                             | Inverse; throws `ScalarBuildError` outside subset |
| `simplifyScalar`            | `(node, options?: SimplifyOptions) => ScalarNode`                            | `simplify` on `scalarToNode`, then `nodeToScalar` |
| `scalarToTex`               | `(node, options?: StringOptions) => string`                                  | `scalarToNode(node).toTex(options)`               |
| `compileScalar`             | `(node, options: CompileScalarOptions) => CompiledScalar`                    | Batch tape over `Float64Array` columns            |
| `compileScalarGradient`     | `(node, options) => CompiledScalarGradient`                                  | Same tape plus exact parameter gradients per row  |
| `CompiledScalarGradient`    | `.evaluate(columns, params, out?)` → values, valid, `grad`                   | `grad[r*nParams+p]` is ∂f/∂param_p at row r       |
| `paretoFront`               | `(candidates: FrontCandidate[]) => FrontCandidate[]`                         | Hall of fame (one row per complexity)             |
| `scoreFront`                | `(front, options?: { lossScale?: 'log' \| 'linear' }) => ScoredCandidate[]`  | Log-loss scores on the log scale                  |
| `selectFrontModel`          | `(scored, mode?: 'accuracy' \| 'score' \| 'best', opts?) => ScoredCandidate` | Pick a champion row                               |
| `ParetoFrontError`          | `class`                                                                      | Bad mode / empty front / mixed scores             |
| `CompileScalarOptions`      | `{ variables, parameters?, constants? }`                                     | Column order and bindings                         |
| `CompiledScalar`            | `.evaluate(columns, params?, out?) => ScalarBatchResult`                     | Per-row validity mask                             |
| `ScalarBatchResult`         | `{ values, valid, allValid }`                                                | Batch output                                      |
| `FrontCandidate`            | `{ loss, complexity, item }`                                                 | One Pareto row                                    |
| `ScoredCandidate`           | `FrontCandidate & { score: number \| null }`                                 | Row plus log-scale score                          |
| `numericallyEquivalent`     | `(a, b, options) => NumericEquivalence`                                      | Random-sample compare (evidence, not proof)       |
| `NumericEquivalenceError`   | `class`                                                                      | Invalid options / domain                          |
| `NumericEquivalenceOptions` | `{ domain, rng, samples?, relTol?, absTol?, upToConstant?, logUniform? }`    | Sampling boxes and tolerances                     |
| `NumericEquivalence`        | `'consistent' \| 'counterexample' \| 'inconclusive'`                         | Three-way verdict                                 |

**Numerical agreement alone never proves symbolic equivalence.** A `consistent` verdict is evidence, not proof.

```typescript
import { createSeededRng } from '@danielsimonjr/mathts-core';
import {
  compileScalar,
  compileScalarGradient,
  nodeToScalar,
  numericallyEquivalent,
  paretoFront,
  scoreFront,
  scalarToNode,
  selectFrontModel,
  scalar,
  simplifyScalar,
  scalarToTex,
} from '@danielsimonjr/mathts-functions';

const node = scalar.op('*', [scalar.symbol('x'), scalar.symbol('x')]);
const linear = scalar.op('+', [
  scalar.op('*', [scalar.symbol('a'), scalar.symbol('x')]),
  scalar.symbol('b'),
]);
const gradCompiled = compileScalarGradient(linear, { variables: ['x'], parameters: ['a', 'b'] });
const { values, grad } = gradCompiled.evaluate([new Float64Array([3])], [2, -1]);
values[0]; // 5
[...grad]; // 3, 1
const quotient = scalar.op('/', [
  scalar.symbol('a'),
  scalar.op('/', [scalar.symbol('b'), scalar.symbol('c')]),
]);
scalarToTex(simplifyScalar(quotient)); // \frac{ a\cdot\mathrm{c}}{\mathrm{b}}
nodeToScalar(scalarToNode(node)); // round-trip scalar tree

const compiled = compileScalar(node, { variables: ['x'] });
compiled.evaluate([new Float64Array([2, 3])]).values; // Float64Array [4, 9]

const front = paretoFront([
  { loss: 0.5, complexity: 1, item: 'x' },
  { loss: 0.1, complexity: 3, item: 'x^3' },
]);
selectFrontModel(scoreFront(front), 'best').item; // 'x^3'

const rng = createSeededRng(1);
const pythag = scalar.op('+', [
  scalar.op('^', [scalar.call('sin', scalar.symbol('x')), scalar.number(2)]),
  scalar.op('^', [scalar.call('cos', scalar.symbol('x')), scalar.number(2)]),
]);
numericallyEquivalent(pythag, scalar.number(1), { domain: { x: [0, 1] }, rng }).verdict; // 'consistent'
```

---

## Rounding Functions

| Function | Signature                  | Description           |
| -------- | -------------------------- | --------------------- |
| `round`  | `(x, decimals?) => number` | Round to nearest      |
| `floor`  | `(x) => number`            | Round down            |
| `ceil`   | `(x) => number`            | Round up              |
| `fix`    | `(x) => number`            | Truncate towards zero |

### Example

```typescript
import { round, floor, ceil } from '@danielsimonjr/mathts-functions';

round(2.5); // 3
round(2.567, 2); // 2.57
floor(2.9); // 2
ceil(2.1); // 3
```

### `simplify` and `exactFractions`

With `exactFractions: true` (default), decimal literals that are exact rationals are
rewritten when both numerator and denominator are below `fractionsLimit` (default
`Infinity`):

```typescript
import { simplify } from '@danielsimonjr/mathts-functions';

simplify('0.4 * x', {}, { exactFractions: true }).toString(); // e.g. 'x * 2 / 5'
simplify('0.4 * x', {}, { exactFractions: false }).toString(); // '0.4 * x'
```

## Complete export index

<!-- BEGIN GENERATED EXPORT INDEX (tools/generate-functions-reference.mjs) -->

> **Generated** — do not edit by hand. Run `npm run docs:functions` after
> adding or removing a public export. Complete index of every public name in
> `@danielsimonjr/mathts-functions` (1504 exports).

### Functions by category

**Numerical accuracy — what we guarantee** (7):
`fsum`
`mean`
`norm`
`sqrt`
`std`
`sum`
`variance`

**Arithmetic** (43):
`abs`
`add`
`addScalar`
`cbrt`
`ceil`
`clamp`
`cube`
`divide`
`divideScalar`
`dot`
`dotDivide`
`dotMultiply`
`dotPow`
`exp`
`expm1`
`fix`
`floor`
`gcd`
`invmod`
`lcm`
`log`
`log10`
`log1p`
`log2`
`matmul`
`matrixPower`
`matvec`
`mod`
`multiply`
`multiplyScalar`
`nthRoot`
`nthRoots`
`outer`
`pow`
`round`
`sigmoid`
`sign`
`square`
`subtract`
`subtractScalar`
`unaryMinus`
`unaryPlus`
`xgcd`

**Relational & Comparison** (13):
`compare`
`compareNatural`
`compareText`
`compareUnits`
`deepEqual`
`equal`
`equalScalar`
`equalText`
`larger`
`largerEq`
`smaller`
`smallerEq`
`unequal`

**Trigonometry** (29):
`acos`
`acosh`
`acot`
`acoth`
`acsc`
`acsch`
`asec`
`asech`
`asin`
`asinh`
`atan`
`atan2`
`atanh`
`cos`
`cosh`
`cot`
`coth`
`csc`
`csch`
`hypot`
`number`
`sec`
`sech`
`sin`
`sinh`
`tan`
`tanh`
`toDegrees`
`toRadians`

**Logical & Bitwise** (14):
`and`
`bigint`
`bitAnd`
`bitNot`
`bitOr`
`bitXor`
`leftShift`
`not`
`nullish`
`or`
`re`
`rightArithShift`
`rightLogShift`
`xor`

**Special Functions** (100):
`airyAi`
`airyBi`
`barnesG`
`bernoulliPolynomial`
`besselI`
`besselJ`
`besselJ0`
`besselJ1`
`besselJZeros`
`besselK`
`besselY`
`besselY0`
`besselY1`
`beta`
`betainc`
`carlsonRC`
`carlsonRD`
`carlsonRF`
`carlsonRJ`
`chebyshevT`
`clebschGordan`
`coshIntegral`
`cosIntegral`
`coulombF`
`coulombFG`
`coulombG`
`dawson`
`digamma`
`dirichletEta`
`ellipticE`
`ellipticEIncomplete`
`ellipticF`
`ellipticK`
`ellipticPi`
`erf`
`erfc`
`erfcinv`
`erfcScalar`
`erfcx`
`erfi`
`erfinv`
`eulerPolynomial`
`expIntegralE1`
`expIntegralEi`
`expn`
`ferrersP`
`fresnelC`
`fresnelS`
`gamma`
`gammainc`
`gammaincp`
`gegenbauerC`
`hankelH1`
`hankelH2`
`hermiteH`
`hurwitzZeta`
`hyp0f1`
`hyp1f1`
`hyp2f1`
`jacobiCN`
`jacobiDN`
`jacobiP`
`jacobiSN`
`kelvinBei`
`kelvinBer`
`laguerreL`
`lambertW`
`legendreP`
`lerchPhi`
`lgamma`
`loadWasm`
`logIntegral`
`mathieuA`
`mathieuB`
`mathieuCe`
`mathieuSe`
`parabolicCylinderD`
`pFq`
`polygamma`
`polylog`
`riemannSiegelZ`
`siegelZ`
`sinhIntegral`
`sinIntegral`
`sphericalBesselI`
`sphericalBesselJ`
`sphericalBesselK`
`sphericalBesselY`
`sphericalHarmonic`
`spheroidalAngular`
`spheroidalCharacteristic`
`spheroidalLambda`
`spheroidalRadial`
`struveH`
`struveL`
`trigamma`
`wigner3j`
`wigner6j`
`workerKernel`
`zeta`

**Combinatorics & Number Theory** (83):
`bellNumbers`
`bernoulli`
`bigOmega`
`binomialMod`
`carmichaelLambda`
`catalan`
`chineseRemainder`
`collatzSteps`
`combinations`
`combinationsGen`
`combinationsWithRep`
`composition`
`compositionsGen`
`continuedFraction`
`delannoy`
`digitalRoot`
`digitSum`
`discreteLog`
`divisors`
`divisorSigma`
`doubleFactorial`
`egyptianFraction`
`eulerianNumber`
`eulerNumbers`
`eulerPhi`
`factorial`
`fallingFactorial`
`fareySequence`
`fibonacci`
`frobeniusNumber`
`grayCode`
`harmonicNumber`
`hermiteNormalForm`
`integerDigits`
`integerNthRoot`
`integerPartitionsGen`
`integerSqrt`
`isCarmichael`
`isPerfect`
`isPerfectPower`
`isPrimePower`
`isSquarefree`
`jacobiSymbol`
`kroneckerSymbol`
`lahNumber`
`legendreSymbol`
`linearDiophantine`
`liouvilleLambda`
`lll`
`lucas`
`lucasL`
`mertens`
`modPow`
`moebiusMu`
`motzkin`
`multinomial`
`multiplicativeOrder`
`narayana`
`nextPrime`
`partitions`
`pell`
`pellSolve`
`permutations`
`permutationsGen`
`prevPrime`
`prime`
`primeFactors`
`primePi`
`primitiveRoot`
`primorial`
`radical`
`risingFactorial`
`schroder`
`smallOmega`
`smithNormalForm`
`sqrtMod`
`stirlingS1`
`stirlingS2`
`subfactorial`
`sumOfTwoSquares`
`tribonacci`
`vonMangoldt`
`zeckendorf`

**Statistics** (110):
`acf`
`adfuller`
`bootstrapCI`
`cohensD`
`corr`
`corrcoef`
`cov`
`cummax`
`cummin`
`cumprod`
`cumsum`
`cumtrapz`
`dbscan`
`describe`
`detrend`
`durbinWatson`
`ecdf`
`elasticNet`
`energyDistance`
`etaSquared`
`ewma`
`fitDistribution`
`gaussianProcessRegression`
`glassDelta`
`glm`
`gmean`
`gpRegression`
`gstd`
`gzscore`
`hedgesG`
`histogram`
`hmean`
`iqr`
`jackknife`
`kendalltau`
`kendallTau`
`kmeans`
`knnClassify`
`knnRegress`
`kurtosis`
`lasso`
`linearRegression`
`linregress`
`ljungBox`
`logisticRegression`
`logsumexp`
`mad`
`mahalanobis`
`max`
`maxSelect`
`meanCI`
`median`
`medianSelect`
`min`
`minSelect`
`mode`
`moment`
`movingAverage`
`mutualInformation`
`mvnPdf`
`mvnSample`
`ols`
`pacf`
`parallelStatCorr`
`parallelStatCumsum`
`parallelStatDistance`
`parallelStatHistogram`
`parallelStatMAD`
`parallelStatMax`
`parallelStatMean`
`parallelStatMeanAD`
`parallelStatMedian`
`parallelStatMin`
`parallelStatMinMax`
`parallelStatMode`
`parallelStatNorm`
`parallelStatPercentile`
`parallelStatProd`
`parallelStatQuantile`
`parallelStatStd`
`parallelStatSum`
`parallelStatVariance`
`partialCorrelation`
`pearsonr`
`pmean`
`prod`
`proportionCI`
`ptp`
`quantileSeq`
`quickSelect`
`rankBiserial`
`rankdata`
`ridge`
`sem`
`siegelSlopes`
`skewness`
`softmax`
`spearman`
`spearmanr`
`spectralClustering`
`theilSen`
`trimmedMean`
`tTestPower`
`variation`
`wassersteinDistance`
`weightedMean`
`weightedMedian`
`weightedQuantile`
`weightedVariance`
`zscore`

**Probability Distributions** (91):
`bernoulliPMF`
`betaCDF`
`betaDist`
`betaPDF`
`betaQuantile`
`binomialDist`
`binomialPMF`
`cauchyCDF`
`cauchyPDF`
`cauchyQuantile`
`chiSquaredCDF`
`chiSquaredDist`
`chiSquaredQuantile`
`chiSquaredSF`
`circmean`
`circstd`
`circvar`
`dirichletPdf`
`dirichletSample`
`discreteUniformDist`
`entropy`
`exponentialCDF`
`exponentialDist`
`exponentialPDF`
`fCDF`
`fDist`
`fQuantile`
`fSF`
`gammaCDF`
`gammaDist`
`gammaPDF`
`gammaQuantile`
`gaussianKDE`
`geometricPMF`
`gevCDF`
`gevPDF`
`gumbelDist`
`hypergeometricDist`
`inverseGammaCDF`
`inverseGammaPDF`
`invGaussDist`
`jsDivergence`
`kldivergence`
`laplaceCDF`
`laplacePDF`
`laplaceQuantile`
`logisticCDF`
`logisticPDF`
`logisticQuantile`
`logNormalDist`
`multivariateNormal`
`nakagamiPDF`
`negativeBinomialDist`
`noncentralChi2CDF`
`noncentralChi2PDF`
`noncentralFCDF`
`noncentralTCDF`
`normalCDF`
`normalDist`
`normalPDF`
`normalQuantile`
`owensT`
`paretoDist`
`pickRandom`
`poissonDist`
`poissonPMF`
`random`
`randomInt`
`rayleighDist`
`ricePDF`
`seedProbabilityRng`
`skellamPMF`
`skewNormalCDF`
`skewNormalPDF`
`string`
`studentizedRangeCDF`
`studentizedRangeQuantile`
`studentTCDF`
`studentTPDF`
`studentTQuantile`
`studentTTwoSidedP`
`tDist`
`triangularDist`
`truncatedNormalCDF`
`truncatedNormalMean`
`truncatedNormalPDF`
`uniformDist`
`vonMisesPDF`
`weibullDist`
`wishartSample`
`zipfPMF`

**Linear Algebra** (123):
`bicgstab`
`blockDiag`
`care`
`cg`
`characteristicPolynomial`
`cholesky`
`choleskyDowndate`
`choleskyUpdate`
`circulant`
`companion`
`cond`
`condest`
`cosm`
`cross`
`csAmd`
`csChol`
`csCounts`
`csLu`
`csSpsolve`
`csSqr`
`csSymperm`
`ctranspose`
`dare`
`det`
`dftMatrix`
`diag`
`disableGpu`
`dlyap`
`eigs`
`eigsh`
`eigvals`
`elementwiseChainGpuDispatch`
`elementwiseChainReduceGpuDispatch`
`enableGpu`
`expm`
`fftGpuDispatch`
`fiedlerMatrix`
`fractionalMatrixPower`
`funm`
`fuseUnaryChainAsync`
`fuseUnaryChainReduceAsync`
`generalizedEig`
`gmres`
`gpuAdd`
`gpuMatmul`
`gpuScale`
`gpuTranspose`
`hadamardMatrix`
`hankelMatrix`
`helmertMatrix`
`hessenbergForm`
`hilbertMatrix`
`incompleteCholesky`
`incompleteLU`
`inv`
`invHilbertMatrix`
`isGpuEnabled`
`jordanForm`
`khatriRao`
`kron`
`laplacianMatrix`
`ldl`
`leslieMatrix`
`linsolve`
`logdet`
`lowRankApprox`
`lq`
`lsolve`
`lsolveAll`
`lstsq`
`lup`
`lusolve`
`lyap`
`matrixExpm`
`matrixLog`
`matrixLogm`
`matrixPinv`
`matrixRank`
`matrixSqrtm`
`minres`
`norm2`
`normFro`
`orth`
`parallelFFT`
`parallelIFFT`
`pascalMatrix`
`pinv`
`polarDecomposition`
`powerIteration`
`ql`
`qr`
`qrPivoted`
`qz`
`rank`
`rationalNullspace`
`reduce`
`resetGpuElementwise`
`resetGpuFft`
`rotate`
`rotationMatrix`
`rowReduce`
`rq`
`schur`
`signm`
`singularValues`
`sinm`
`slu`
`solveBanded`
`sqrtm`
`subspaceAngles`
`svd`
`svds`
`sylvester`
`thomasSolve`
`toeplitz`
`toeplitzSolve`
`trace`
`transpose`
`tril`
`triu`
`usolve`
`usolveAll`
`vander`

**Matrix Construction & Manipulation** (28):
`apply`
`column`
`concat`
`count`
`diff`
`filter`
`flatten`
`forEach`
`getMatrixDataType`
`identity`
`index`
`indexFn`
`map`
`mapSlices`
`matrixFromColumns`
`matrixFromFunction`
`matrixFromRows`
`ones`
`partitionSelect`
`range`
`reshape`
`resize`
`row`
`size`
`sort`
`squeeze`
`subset`
`zeros`

**Algebra** (50):
`apart`
`cancel`
`coefficientList`
`collect`
`combine`
`complexExpand`
`degree`
`derivative`
`descartesSignChanges`
`differences`
`discriminant`
`element`
`eliminate`
`expand`
`expToTrig`
`factor`
`fullSimplify`
`functionExpand`
`isolateRealRoots`
`leafCount`
`normalForm`
`parse`
`polyadd`
`polyder`
`polymul`
`polynomialGCD`
`polynomialLCM`
`polynomialQuotient`
`polynomialRemainder`
`polynomialRoot`
`polyval`
`powerExpand`
`rationalize`
`realRoots`
`resolve`
`resultant`
`simplify`
`simplifyConstant`
`simplifyCore`
`sturmRootCount`
`sturmSequence`
`substitute`
`symbolicEqual`
`symbolicPartialDerivative`
`tangentLine`
`together`
`trigExpand`
`trigReduce`
`trigToExp`
`variables`

**Computer Algebra System (CAS)** (39):
`assume`
`asymptotic`
`casDerivative`
`casExpand`
`casFactor`
`casSimplify`
`clearAssumptions`
`curl`
`directionalDerivative`
`divergence`
`fourierSeries`
`getAssumptions`
`gradientSymbolic`
`groebnerBasis`
`implicitDiff`
`integrate`
`inverseLaplace`
`inverseLaplaceTransform`
`jacobian`
`laplace`
`laplacian`
`limit`
`minimalPolynomial`
`multivariateTaylor`
`odeGeneral`
`partialDerivative`
`piecewise`
`PolynomialDegreeError`
`PolynomialSizeError`
`series`
`seriesCoefficient`
`solve`
`solveExact`
`summation`
`symbolicIntegral`
`symbolicProduct`
`taylor`
`toRadicals`
`zTransform`

**Numerical Integration** (24):
`clenshawCurtis`
`dblquad`
`gaussHermiteIntegrate`
`gaussLaguerreIntegrate`
`gaussQuad`
`monteCarloIntegrate`
`nintegrate`
`parallelGaussQuad`
`parallelRomberg`
`quad`
`romberg`
`rootsChebyshevT`
`rootsChebyshevU`
`rootsHermite`
`rootsJacobi`
`rootsLaguerre`
`rootsLegendre`
`simpson`
`simpsonF64`
`simpsons`
`tanhSinh`
`tplquad`
`trapz`
`trapzF64`

**Interpolation & Curve Fitting** (26):
`bezierCurve`
`bspline`
`bsplineEval`
`bsplineFit`
`chebyshevApprox`
`chebyshevFit`
`cspline`
`cubicSpline`
`curvefit`
`expfit`
`griddata`
`hermiteInterp`
`interpn`
`interpolate`
`lagrangeInterp`
`legendreFit`
`linearInterp`
`loess`
`logfit`
`newtonInterp`
`padeApproximant`
`pchip`
`pchipInterp`
`polyFit`
`powerfit`
`rbfInterpolate`

**Numerical Methods** (47):
`bfgs`
`derivativeAt`
`differentialEvolution`
`eventDetection`
`findRoot`
`finiteDifferenceCoefficients`
`fixedPoint`
`fsolve`
`gaussLegendre4`
`GL4ConvergenceError`
`globalMinimize`
`gradient`
`gradientAt`
`gradientDescent`
`halley`
`hessian`
`interval`
`leastSquares`
`levenbergMarquardt`
`linprog`
`lsqBounded`
`maximize`
`minimize`
`minimizeConstrained`
`minimizeScalar`
`nelderMead`
`newton`
`nnls`
`nullspace`
`numericJacobian`
`odeAdaptiveStep`
`propagateUncertainty`
`quadprog`
`residue`
`ridders`
`root`
`secant`
`simulatedAnnealing`
`solveBVP`
`solveDAE`
`solveDDE`
`solveODE`
`solveODESystem`
`solveParabolicPDE`
`solvePDE`
`stiffODESolver`
`valueAndDerivativeAt`

**Signal Processing** (103):
`autoCorrelation`
`bandpassFilter`
`bartlettPSD`
`bilinear`
`blackmanHarrisWindow`
`bohmanWindow`
`butter`
`buttord`
`cheby1`
`cheby2`
`chirp`
`chirpZTransform`
`coherence`
`cont2discrete`
`conv2`
`convolve`
`correlate`
`cosineWindow`
`crossCorrelation`
`csd`
`cwt`
`dct`
`decimate`
`deconvolve`
`dst`
`dtw`
`dwt`
`ellip`
`exponentialWindow`
`fft`
`fft2d`
`fftfreq`
`fftn`
`fftshift`
`filtfilt`
`findPeaks`
`firls`
`firwin`
`firwinBandpass`
`flattopWindow`
`fourier`
`freqz`
`gaussianWindow`
`gaussPulse`
`getWindow`
`goertzel`
`groupDelay`
`highpassFilter`
`hilbertTransform`
`idct`
`idst`
`idwt`
`ifft`
`ifftshift`
`iirNotch`
`iirPeak`
`impulseResponse`
`invFourier`
`irfft`
`istft`
`kaiserWindow`
`lfilter`
`lfilterZi`
`lombScargle`
`lowpassFilter`
`medfilt`
`multiTaperPSD`
`nuttallWindow`
`parallelAutoCorr`
`parallelConv`
`parallelFFTMagnitude`
`parallelFFTPower`
`parallelXCorr`
`parzenWindow`
`peakWidths`
`periodogram`
`remez`
`resample`
`rfft`
`rfftfreq`
`savgol`
`sawtooth`
`sinc`
`sos2tf`
`sosfilt`
`spectrogram`
`squareWave`
`ss2tf`
`stepResponse`
`stft`
`sweepPoly`
`tf2ss`
`tf2zpk`
`tukeyWindow`
`unitImpulse`
`unwrapPhase`
`wavedec`
`waverec`
`welchPSD`
`wiener`
`windowFunction`
`zpk2sos`
`zpk2tf`

**Geometry** (83):
`alphaShape`
`angle2D`
`angle3D`
`arcLength`
`area`
`barycentricCoordinates`
`boundingBox`
`catmullRom`
`centroid`
`chebyshevDistance`
`closestPair`
`conj`
`convexHull`
`convexHull2D`
`convexHull3D`
`coordinateTransform`
`cross3D`
`curvature`
`delaunay`
`delaunayTriangulation`
`distance`
`distance2D`
`distance3D`
`distanceMatrix`
`distanceND`
`distancePointToLine2D`
`dot3D`
`douglasPeucker`
`earClipping`
`frechetDistance`
`halfspaceIntersection`
`hausdorffDistance`
`haversine`
`inCircle`
`intersect`
`intersectLines2D`
`intersectSegments2D`
`kdTree`
`kdTreeKNN`
`kdTreeNearest`
`kdTreeRadius`
`manhattanDistance`
`massProperties`
`minimumEnclosingCircle`
`minkowskiDistance`
`minkowskiSum`
`nearestNeighbor`
`orient2D`
`orient3D`
`pointInPolygon`
`pointInTriangle`
`polygonArea`
`polygonClip`
`polygonIsConvex`
`polygonPerimeter`
`procrustes`
`projectVector`
`quaternionConjugate`
`quaternionExp`
`quaternionFromAxisAngle`
`quaternionFromEuler`
`quaternionFromRotationMatrix`
`quaternionInverse`
`quaternionLog`
`quaternionMultiply`
`quaternionNormalize`
`quaternionPow`
`quaternionRotate`
`quaternionSlerp`
`quaternionToAxisAngle`
`quaternionToEuler`
`quaternionToRotationMatrix`
`rayPlaneIntersect`
`rayTriangleIntersect`
`reflectVector`
`rotateVector2D`
`rotateVector3D`
`segmentSegmentClosest`
`slerp`
`sphericalVoronoi`
`triangleArea`
`voronoi`
`voronoiDiagram`

**Graph Theory** (26):
`adjacencyMatrix`
`astar`
`bellmanFord`
`betweennessCentrality`
`bfs`
`closenessCentrality`
`connectedComponents`
`dfs`
`eigenvectorCentrality`
`floydWarshall`
`graphColoring`
`graphDistance`
`harmonicCentrality`
`hungarian`
`isConnected`
`isIsomorphic`
`katzCentrality`
`louvainCommunities`
`maxClique`
`maxFlow`
`minCut`
`minimumSpanningTree`
`pageRank`
`shortestPath`
`stronglyConnectedComponents`
`topologicalSort`

**Hypothesis Tests** (39):
`andersonDarlingTest`
`anova`
`anova2`
`bartlettTest`
`binomialTest`
`chi2Contingency`
`chiSquareTest`
`cochranQ`
`cohensKappa`
`dagostinoTest`
`fisherExact`
`friedmanTest`
`fTest`
`gTest`
`hotellingT2`
`jarqueBera`
`kendallTauTest`
`kolmogorovSmirnov2Test`
`kolmogorovSmirnovTest`
`kruskalWallis`
`leveneTest`
`mannWhitneyTest`
`mcnemar`
`moodMedianTest`
`multipleComparison`
`multipleTest`
`newcombePairedInterval`
`permutationTest`
`powerDivergence`
`principalComponentAnalysis`
`proportionZTest`
`runsTest`
`shapiroWilkTest`
`signTest`
`studentTTest`
`studentTTestPaired`
`tukeyHSD`
`wilcoxon`
`wilsonInterval`

**Set Operations** (13):
`setCartesian`
`setDifference`
`setDisjoint`
`setDistinct`
`setEqual`
`setIntersect`
`setIsSubset`
`setIsSuperset`
`setMultiplicity`
`setPowerset`
`setSize`
`setSymDifference`
`setUnion`

**Units** (6):
`createUnit`
`splitUnit`
`to`
`toBest`
`unit`
`unitToRationalDimension`

**Complex Number Utilities** (4):
`arg`
`complexCos`
`complexSin`
`im`

**Type Conversion** (8):
`bignumber`
`boolean`
`complex`
`fraction`
`matrix`
`numeric`
`parseNumberWithConfig`
`sparse`

**Type Checking & Utilities** (23):
`bin`
`chain`
`clone`
`config`
`format`
`fuseUnaryChain`
`hasNumericValue`
`help`
`hex`
`isBounded`
`isFinite`
`isInteger`
`isNaN`
`isNegative`
`isNumeric`
`isPositive`
`isPrime`
`isZero`
`oct`
`print`
`runWithConfig`
`typeOf`
`validateClosureSource`

**Expression Evaluation** (40):
`addNode`
`compileExpr`
`compileScalar`
`compileScalarGradient`
`crossoverSubtrees`
`deleteNode`
`evaluate`
`evaluateScalar`
`fitScalarParameters`
`frontToJson`
`frontToLatexTable`
`identityMutation`
`inferScalarDimension`
`insertNode`
`mutateConstant`
`mutateFeature`
`mutateOperator`
`nodeToScalar`
`numericallyEquivalent`
`NumericEquivalenceError`
`paretoFront`
`ParetoFrontError`
`parser`
`physicsScope`
`randomizeTree`
`replacer`
`reviver`
`rotateTree`
`runScalarSearch`
`ScalarEvalError`
`scalarToNode`
`scalarToTex`
`scoreFront`
`searchScalars`
`selectFrontModel`
`simplifyConstants`
`simplifyScalar`
`solveParameterDimensions`
`swapOperands`
`weightedMutation`

**Parallel Execution Model** (10):
`getComputePool`
`initializePool`
`initializeSignal`
`initializeStatistics`
`isGpuChainSupported`
`isWasmLoaded`
`shouldParallelize`
`terminatePool`
`terminateSignal`
`terminateStatistics`

**Other exports (uncategorized)** (159):
`codataUncertainty`
`compile`
`createAbs`
`createAcos`
`createAcosh`
`createAcot`
`createAcsc`
`createAsec`
`createAsin`
`createAsinh`
`createAtan`
`createAtan2`
`createAtanh`
`createCbrt`
`createCeil`
`createCompare`
`createCos`
`createCosh`
`createCot`
`createCreateUnit`
`createCsc`
`createCtranspose`
`createCube`
`createDivide`
`createDot`
`createEqual`
`createExp`
`createExpm1`
`createFix`
`createFloor`
`createGcd`
`createHypot`
`createInstanceEvaluator`
`createLarger`
`createLargerEq`
`createLcm`
`createLog`
`createLog10`
`createLog1p`
`createLog2`
`createMax`
`createMean`
`createMin`
`createMod`
`createNorm`
`createNthRoot`
`createPow`
`createRound`
`createSec`
`createSign`
`createSin`
`createSinh`
`createSmaller`
`createSmallerEq`
`createSqrt`
`createSquare`
`createStd`
`createSubtract`
`createSum`
`createTan`
`createTanh`
`createTranspose`
`createUnaryMinus`
`createUnaryPlus`
`createVariance`
`createXgcd`
`den`
`eigSym3`
`floorDivide`
`frustumContainsPoint`
`frustumFromMatrix`
`frustumIntersectsAabb`
`frustumIntersectsSphere`
`importFactory`
`isAccessorNode`
`isArray`
`isArrayNode`
`isAssignmentNode`
`isBigInt`
`isBigNumber`
`isBlockNode`
`isBoolean`
`isChain`
`isCollection`
`isComplex`
`isConditionalNode`
`isConstantNode`
`isDate`
`isDenseMatrix`
`isFraction`
`isFunction`
`isFunctionAssignmentNode`
`isFunctionNode`
`isHelp`
`isIndex`
`isIndexNode`
`isMap`
`isMatrix`
`isNode`
`isNull`
`isNumber`
`isObject`
`isObjectNode`
`isObjectWrappingMap`
`isOperatorNode`
`isParenthesisNode`
`isPartitionedMap`
`isRange`
`isRangeNode`
`isRegExp`
`isRelationalNode`
`isResultSet`
`isSparseMatrix`
`isString`
`isSymbolNode`
`isUndefined`
`isUnit`
`mat3Inverse`
`mat3Multiply`
`mat3MulVec`
`mat3ToQuat`
`mat3Transpose`
`mat4Compose`
`mat4Decompose`
`mat4Determinant`
`mat4Invert`
`mat4LookAt`
`mat4Multiply`
`mat4Orthographic`
`mat4Perspective`
`nanmean`
`nanmedian`
`nanstd`
`nanvariance`
`NoClosedFormError`
`num`
`parallelAxis`
`quatConjugate`
`quatIntegrate`
`quatMultiply`
`quatNormalize`
`quatRotate`
`rotateTensor`
`solveBoxLcp`
`vec2Add`
`vec2Dot`
`vec2Length`
`vec2Normalize`
`vec2Scale`
`vec2ScaleAndAdd`
`vec2Sub`
`vec3Add`
`vec3Cross`
`vec3Dot`
`vec3Length`
`vec3Normalize`
`vec3Scale`
`vec3ScaleAndAdd`
`vec3Sub`

### Constants & values (73)

`ARRAY_WORKER_THRESHOLD`
`atomicMass`
`avogadro`
`bohrMagneton`
`bohrRadius`
`boltzmann`
`CAS_BATCH_THRESHOLD`
`CENTRALITY_WORKER_THRESHOLD`
`classicalElectronRadius`
`conductanceQuantum`
`coulomb`
`coulombConstant`
`DEFAULT_MUTATION_WEIGHTS`
`deuteronMass`
`DIST_WORKER_THRESHOLD`
`EARTH_RADIUS_KM`
`efimovFactor`
`electricConstant`
`electronMass`
`elementaryCharge`
`EVALUATE_SCOPE_OMIT`
`faraday`
`fermiCoupling`
`fineStructure`
`firstRadiation`
`gasConstant`
`GAUSS_WORKER_THRESHOLD`
`GL4_A`
`GL4_B`
`GL4_C`
`GPU_ELEMENTWISE_OPS`
`GPU_MIN_ELEMENTS`
`GPU_REDUCE_OPS`
`gravitationConstant`
`gravity`
`hartreeEnergy`
`inverseConductanceQuantum`
`josephson`
`klitzing`
`loschmidt`
`magneticConstant`
`magneticFluxQuantum`
`MASS_PROPERTY_SHAPES`
`molarMass`
`molarMassC12`
`molarPlanckConstant`
`molarVolume`
`MUTATE_CONSTANT_NEGATE_PROBABILITY`
`neutronMass`
`nodeOperations`
`nuclearMagneton`
`planckCharge`
`planckConstant`
`planckLength`
`planckMass`
`planckTemperature`
`planckTime`
`protonMass`
`quantumOfCirculation`
`reducedPlanckConstant`
`rydberg`
`sackurTetrode`
`scalar`
`secondRadiation`
`simplifyUtil`
`spectralRadiance`
`speedOfLight`
`stefanBoltzmann`
`thomsonCrossSection`
`vacuumImpedance`
`WASM_INTERP_THRESHOLD`
`weakMixingAngle`
`wienDisplacement`

### Classes & types (9)

`ArgumentsError`
`Chain`
`FibonacciHeap`
`Help`
`ImmutableDenseMatrix`
`Interval`
`MatrixIndex`
`Parser`
`Spa`

### Factory-shadowed (`factory_*`, 65)

These duplicate a typed export under a `factory_` prefix.

`factory_abs`
`factory_acos`
`factory_acosh`
`factory_acot`
`factory_acsc`
`factory_asec`
`factory_asin`
`factory_asinh`
`factory_atan`
`factory_atan2`
`factory_atanh`
`factory_cbrt`
`factory_ceil`
`factory_compare`
`factory_compatBridge`
`factory_cos`
`factory_cosh`
`factory_cot`
`factory_createUnit`
`factory_csc`
`factory_ctranspose`
`factory_cube`
`factory_cumsum`
`factory_divide`
`factory_dot`
`factory_equal`
`factory_exp`
`factory_expm1`
`factory_fix`
`factory_floor`
`factory_gcd`
`factory_hypot`
`factory_larger`
`factory_largerEq`
`factory_lcm`
`factory_log`
`factory_log10`
`factory_log1p`
`factory_log2`
`factory_max`
`factory_mean`
`factory_min`
`factory_mod`
`factory_norm`
`factory_nthRoot`
`factory_pow`
`factory_round`
`factory_sec`
`factory_sign`
`factory_sin`
`factory_sinh`
`factory_smaller`
`factory_smallerEq`
`factory_sqrt`
`factory_square`
`factory_std`
`factory_subtract`
`factory_sum`
`factory_tan`
`factory_tanh`
`factory_transpose`
`factory_unaryMinus`
`factory_unaryPlus`
`factory_variance`
`factory_xgcd`

### Namespace aggregates (16)

Per-category objects bundling the functions above.

`typedAlgebra`
`typedArithmetic`
`typedBitwise`
`typedComplex`
`typedDistributions`
`typedFunctions`
`typedLogical`
`typedProbability`
`typedRelational`
`typedSet`
`typedSignal`
`typedSpecial`
`typedStatistics`
`typedString`
`typedTrigonometry`
`typedUnit`

<!-- END GENERATED EXPORT INDEX -->
