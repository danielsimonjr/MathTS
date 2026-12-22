# @danielsimonjr/mathts-functions API Reference

Mathematical functions with automatic type dispatch. The domain tables below are a
**curated highlight** of commonly-used functions with signatures and examples; for the
**complete, always-current list of every export**, see the generated
[Complete export index](#complete-export-index) at the end of this document (kept in
sync by `bun run docs:functions`).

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

The barrel also exports signal processing helpers (`fft`, `rfft`, `firwin`, `butter`,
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

> **Generated** — do not edit by hand. Run `bun run docs:functions` after
> adding or removing a public export. Complete index of every public name in
> `@danielsimonjr/mathts-functions` (3970 exports).

### Functions by category

**Numerical accuracy — what we guarantee** (1):
`fsum` (typed)

**Arithmetic** (44):
`abs` (typed)
`add` (typed)
`addScalar` (factories)
`cbrt` (typed)
`ceil` (typed)
`clamp` (numeric)
`cube` (typed)
`divide` (typed)
`divideScalar` (factories)
`dot` (typed)
`dotDivide` (factories)
`dotMultiply` (factories)
`dotPow` (factories)
`exp` (typed)
`expm1` (typed)
`fix` (typed)
`floor` (typed)
`invmod` (typed)
`lcm` (typed)
`log` (typed)
`log10` (typed)
`log1p` (typed)
`log2` (typed)
`matmul` (typed)
`matvec` (typed)
`mod` (typed)
`multiply` (typed)
`multiplyScalar` (factories)
`norm` (typed)
`nthRoot` (typed)
`nthRoots` (factories)
`outer` (typed)
`pow` (typed)
`quotient` (typed)
`round` (typed)
`sigmoid` (numeric)
`sign` (typed)
`sqrt` (typed)
`square` (typed)
`subtract` (typed)
`subtractScalar` (factories)
`unaryMinus` (typed)
`unaryPlus` (typed)
`xgcd` (typed)

**Relational & Comparison** (26):
`all` (cas)
`any` (cas)
`compare` (typed)
`compareNatural` (typed)
`compareText` (typed)
`compareUnits` (typed)
`deepEqual` (typed)
`eq` (cas)
`equal` (typed)
`equalScalar` (typed)
`equalText` (typed)
`ge` (cas)
`gt` (cas)
`isequaln` (cas)
`isfinite` (cas)
`isinf` (cas)
`isnan` (cas)
`larger` (typed)
`largerEq` (typed)
`le` (cas)
`logical` (cas)
`lt` (cas)
`ne` (cas)
`smaller` (typed)
`smallerEq` (typed)
`unequal` (typed)

**Trigonometry** (28):
`acos` (typed)
`acosh` (typed)
`acot` (typed)
`acoth` (factories)
`acsc` (typed)
`acsch` (factories)
`asec` (typed)
`asech` (factories)
`asin` (typed)
`asinh` (typed)
`atan` (typed)
`atan2` (typed)
`atanh` (typed)
`cos` (typed)
`cosh` (typed)
`cot` (typed)
`coth` (factories)
`csc` (typed)
`csch` (factories)
`hypot` (typed)
`sec` (typed)
`sech` (factories)
`sin` (typed)
`sinh` (typed)
`tan` (typed)
`tanh` (typed)
`toDegrees` (typed)
`toRadians` (typed)

**Logical & Bitwise** (12):
`and` (typed)
`bitAnd` (typed)
`bitNot` (typed)
`bitOr` (typed)
`bitXor` (typed)
`leftShift` (typed)
`not` (typed)
`nullish` (typed)
`or` (typed)
`rightArithShift` (typed)
`rightLogShift` (typed)
`xor` (typed)

**Special Functions** (135):
`airy` (typed)
`airyAi` (typed)
`airyAiPrime` (typed)
`airyBi` (typed)
`airyBiPrime` (typed)
`airye` (typed)
`assocLegendreP` (typed)
`barnesG` (special)
`bernoulliPolynomial` (special)
`bernstein` (typed)
`bernsteinMatrix` (typed)
`besselI` (typed)
`besselIe` (typed)
`besselJ` (typed)
`besselJ0` (typed)
`besselJ1` (typed)
`besselJe` (typed)
`besselJZeros` (special)
`besselK` (typed)
`besselKe` (typed)
`besselY` (typed)
`besselY0` (typed)
`besselY1` (typed)
`besselYe` (typed)
`beta` (typed)
`betainc` (typed)
`betaincc` (typed)
`carlsonRC` (typed)
`carlsonRD` (typed)
`carlsonRF` (typed)
`carlsonRJ` (typed)
`chebyshevT` (typed)
`chebyshevU` (typed)
`clebschGordan` (special)
`coshIntegral` (special)
`cosIntegral` (typed)
`coulombF` (special)
`coulombFG` (special)
`coulombG` (special)
`dawson` (special)
`digamma` (typed)
`dirichletEta` (special)
`ellipticE` (typed)
`ellipticEIncomplete` (typed)
`ellipticF` (typed)
`ellipticK` (typed)
`ellipticPi` (typed)
`entr` (statistics)
`erf` (factories)
`erfc` (typed)
`erfcinv` (special)
`erfcScalar` (typed)
`erfcx` (special)
`erfi` (typed)
`erfinv` (special)
`eulerPolynomial` (special)
`expIntegralE1` (special)
`expIntegralEi` (typed)
`expn` (special)
`ferrersP` (special)
`fresnelC` (typed)
`fresnelS` (typed)
`gamma` (factories)
`gammainc` (typed)
`gammaincp` (typed)
`gammaUpper` (typed)
`gegenbauerC` (special)
`hankelH1` (special)
`hankelH2` (special)
`hermiteH` (typed)
`hurwitzZeta` (special)
`hyp0f1` (special)
`hyp1f1` (special)
`hyp2f1` (special)
`igamma` (typed)
`jacobiCN` (special)
`jacobiDN` (special)
`jacobiP` (special)
`jacobiSN` (special)
`kelvin` (special)
`kelvinBei` (special)
`kelvinBeip` (special)
`kelvinBer` (special)
`kelvinBerp` (special)
`kelvinKei` (special)
`kelvinKeip` (special)
`kelvinKer` (special)
`kelvinKerp` (special)
`klDiv` (statistics)
`laguerreL` (typed)
`lambertW` (typed)
`legendre` (typed)
`legendreP` (typed)
`lerchPhi` (special)
`lgamma` (typed)
`loggamma` (typed)
`logIntegral` (typed)
`mathieuA` (special)
`mathieuB` (special)
`mathieuCe` (special)
`mathieuCem` (special)
`mathieuCePrime` (special)
`mathieuSe` (special)
`mathieuSem` (special)
`mathieuSePrime` (special)
`parabolicCylinderD` (special)
`parabolicCylinderDPrime` (special)
`pbdv` (special)
`pFq` (special)
`polygamma` (special)
`polylog` (special)
`proRad1` (special)
`riemannSiegelZ` (special)
`siegelZ` (special)
`sincUnnormalized` (typed)
`sinhIntegral` (special)
`sinIntegral` (typed)
`sphericalBesselI` (special)
`sphericalBesselJ` (special)
`sphericalBesselK` (special)
`sphericalBesselY` (special)
`sphericalHarmonic` (special)
`spheroidalAngular` (special)
`spheroidalCharacteristic` (special)
`spheroidalLambda` (special)
`spheroidalRadial` (special)
`spheroidalRadialPrime` (special)
`struveH` (special)
`struveL` (special)
`trigamma` (special)
`wigner3j` (special)
`wigner6j` (special)
`wofz` (typed)
`workerKernel` (typed)
`zeta` (factories)

**Combinatorics & Number Theory** (85):
`bellNumbers` (typed)
`bernoulli` (typed)
`bernoulliNumbers` (typed)
`bigOmega` (numbertheory)
`binomialMod` (numbertheory)
`carmichaelLambda` (typed)
`catalan` (typed)
`chineseRemainder` (typed)
`collatzSteps` (numbertheory)
`combinations` (typed)
`combinationsGen` (numbertheory)
`combinationsWithRep` (typed)
`composition` (typed)
`compositionsGen` (numbertheory)
`continuedFraction` (numbertheory)
`delannoy` (numbertheory)
`digitalRoot` (numbertheory)
`digitSum` (numbertheory)
`discreteLog` (numbertheory)
`divisors` (typed)
`divisorSigma` (typed)
`doubleFactorial` (typed)
`egyptianFraction` (numbertheory)
`eulerianNumber` (numbertheory)
`eulerNumbers` (numbertheory)
`eulerPhi` (typed)
`factorial` (typed)
`fallingFactorial` (typed)
`fareySequence` (numbertheory)
`fibonacci` (typed)
`frobeniusNumber` (numbertheory)
`gcd` (typed)
`grayCode` (numbertheory)
`harmonicNumber` (typed)
`hermiteNormalForm` (numbertheory)
`integerDigits` (typed)
`integerNthRoot` (numbertheory)
`integerPartitionsGen` (numbertheory)
`integerSqrt` (numbertheory)
`isCarmichael` (numbertheory)
`isPerfect` (numbertheory)
`isPerfectPower` (numbertheory)
`isPrimePower` (numbertheory)
`isSquarefree` (numbertheory)
`jacobiSymbol` (typed)
`kroneckerSymbol` (numbertheory)
`lahNumber` (numbertheory)
`legendreSymbol` (numbertheory)
`linearDiophantine` (numbertheory)
`liouvilleLambda` (numbertheory)
`lll` (numbertheory)
`lucas` (typed)
`lucasL` (typed)
`mertens` (numbertheory)
`modPow` (numbertheory)
`moebiusMu` (typed)
`motzkin` (numbertheory)
`multinomial` (typed)
`multiplicativeOrder` (numbertheory)
`narayana` (numbertheory)
`nextPrime` (typed)
`partitions` (typed)
`pell` (numbertheory)
`pellSolve` (numbertheory)
`permutations` (typed)
`permutationsGen` (numbertheory)
`prevPrime` (numbertheory)
`prime` (typed)
`primeFactors` (typed)
`primePi` (typed)
`primitiveRoot` (numbertheory)
`primorial` (numbertheory)
`radical` (numbertheory)
`risingFactorial` (typed)
`schroder` (numbertheory)
`smallOmega` (numbertheory)
`smithNormalForm` (numbertheory)
`sqrtMod` (numbertheory)
`stirlingS1` (numbertheory)
`stirlingS2` (typed)
`subfactorial` (typed)
`sumOfTwoSquares` (numbertheory)
`tribonacci` (numbertheory)
`vonMangoldt` (numbertheory)
`zeckendorf` (numbertheory)

**Statistics** (172):
`accumarray` (statistics)
`acf` (statistics)
`adfuller` (statistics)
`allbetween` (statistics)
`anymissing` (statistics)
`bootstrapCI` (typed)
`canoncorr` (statistics)
`canonvars` (statistics)
`cohensD` (statistics)
`contingencyAssociation` (statistics)
`contingencyMargins` (statistics)
`corr` (factories)
`corrcoef` (statistics)
`cov` (statistics)
`crosstab` (statistics)
`cummax` (typed)
`cummin` (typed)
`cumprod` (typed)
`cumsum` (factories)
`cumtrapz` (typed)
`dbscan` (ml)
`describe` (statistics)
`detrend` (statistics)
`discretize` (statistics)
`dummyvar` (statistics)
`durbinWatson` (statistics)
`ecdf` (statistics)
`elasticNet` (ml)
`energyDistance` (statistics)
`etaSquared` (statistics)
`ewma` (statistics)
`expectedFreq` (statistics)
`fillmissing` (statistics)
`fillmissing2` (statistics)
`filloutliers` (statistics)
`findgroups` (statistics)
`fitDistribution` (statistics)
`gaussianProcessRegression` (statistics)
`glassDelta` (statistics)
`glm` (ml)
`gmean` (statistics)
`gpRegression` (statistics)
`groupcounts` (statistics)
`groupfilter` (statistics)
`groupmeans` (statistics)
`groupsummary` (statistics)
`grouptransform` (statistics)
`gstd` (statistics)
`gzscore` (statistics)
`hamming` (statistics)
`hedgesG` (statistics)
`histcounts` (statistics)
`histcounts2` (statistics)
`histogram` (statistics)
`hmean` (statistics)
`inconsistent` (statistics)
`iqr` (statistics)
`isbetween` (statistics)
`ischange` (statistics)
`islocalmax` (statistics)
`islocalmax2` (statistics)
`islocalmin` (statistics)
`islocalmin2` (statistics)
`ismissing` (statistics)
`isoutlier` (statistics)
`jackknife` (statistics)
`kendalltau` (statistics)
`kendallTau` (statistics)
`kmeans` (ml)
`knnClassify` (ml)
`knnRegress` (ml)
`kurtosis` (statistics)
`lasso` (ml)
`linearRegression` (statistics)
`linregress` (statistics)
`ljungBox` (statistics)
`logisticRegression` (ml)
`logsumexp` (typed)
`mad` (factories)
`mahalanobis` (typed)
`margmean` (statistics)
`max` (typed)
`maxSelect` (typed)
`mean` (typed)
`meanCI` (typed)
`median` (factories)
`medianSelect` (typed)
`min` (typed)
`minSelect` (typed)
`mode` (factories)
`moment` (statistics)
`movfun` (statistics)
`movingAverage` (statistics)
`movmad` (statistics)
`movmax` (statistics)
`movmean` (statistics)
`movmedian` (statistics)
`movmin` (statistics)
`movprod` (statistics)
`movstd` (statistics)
`movsum` (statistics)
`movvar` (statistics)
`mutualInformation` (statistics)
`mvnPdf` (statistics)
`mvnSample` (statistics)
`normalize` (statistics)
`oddsRatio` (statistics)
`ols` (ml)
`pacf` (statistics)
`parallelStatCorr` (typed)
`parallelStatCumsum` (typed)
`parallelStatDistance` (typed)
`parallelStatHistogram` (typed)
`parallelStatMAD` (typed)
`parallelStatMax` (typed)
`parallelStatMean` (typed)
`parallelStatMeanAD` (typed)
`parallelStatMedian` (typed)
`parallelStatMin` (typed)
`parallelStatMinMax` (typed)
`parallelStatMode` (typed)
`parallelStatNorm` (typed)
`parallelStatPercentile` (typed)
`parallelStatProd` (typed)
`parallelStatQuantile` (typed)
`parallelStatStd` (typed)
`parallelStatSum` (typed)
`parallelStatVariance` (typed)
`partialCorrelation` (statistics)
`pearsonr` (statistics)
`pmean` (statistics)
`prod` (factories)
`proportionCI` (typed)
`ptp` (statistics)
`quantileSeq` (factories)
`quickSelect` (typed)
`rankBiserial` (statistics)
`rankdata` (statistics)
`relativeRisk` (statistics)
`rescale` (typed)
`ridge` (ml)
`rmmissing` (statistics)
`rmoutliers` (statistics)
`rms` (statistics)
`sem` (statistics)
`siegelSlopes` (statistics)
`skewness` (statistics)
`smoothdata` (statistics)
`smoothdata2` (statistics)
`softmax` (typed)
`sorted` (numeric)
`spearman` (statistics)
`spearmanr` (statistics)
`spectralClustering` (ml)
`splitapply` (statistics)
`standardizeMissing` (statistics)
`std` (typed)
`sum` (typed)
`summary` (statistics)
`theilSen` (statistics)
`trenddecomp` (statistics)
`trimmedMean` (statistics)
`tTestPower` (statistics)
`variance` (typed)
`varianceComponent` (statistics)
`variation` (statistics)
`wassersteinDistance` (statistics)
`weightedMean` (statistics)
`weightedMedian` (statistics)
`weightedQuantile` (statistics)
`weightedVariance` (statistics)
`zscore` (statistics)

**Probability Distributions** (106):
`bdtr` (statistics)
`bernoulliPMF` (typed)
`betaCDF` (statistics)
`betaDist` (typed)
`betaincinv` (statistics)
`betaPDF` (typed)
`betaQuantile` (statistics)
`binomialDist` (typed)
`binomialPMF` (typed)
`cauchyCDF` (statistics)
`cauchyPDF` (statistics)
`cauchyQuantile` (statistics)
`cdf` (typed)
`chdtri` (statistics)
`chiSquaredCDF` (statistics)
`chiSquaredDist` (typed)
`chiSquaredQuantile` (statistics)
`chiSquaredSF` (statistics)
`circmean` (statistics)
`circstd` (statistics)
`circvar` (statistics)
`dirichletPdf` (statistics)
`dirichletSample` (statistics)
`discrepancy` (statistics)
`discreteUniformDist` (typed)
`entropy` (typed)
`exponentialCDF` (typed)
`exponentialDist` (typed)
`exponentialPDF` (typed)
`fCDF` (statistics)
`fDist` (typed)
`fQuantile` (statistics)
`fSF` (statistics)
`gammaCDF` (statistics)
`gammaDist` (typed)
`gammainccinv` (statistics)
`gammaincinv` (statistics)
`gammaPDF` (typed)
`gammaQuantile` (statistics)
`gaussianKDE` (ml)
`gdtr` (statistics)
`gdtrix` (statistics)
`geometricDiscrepancy` (statistics)
`geometricPMF` (typed)
`gevCDF` (statistics)
`gevPDF` (statistics)
`gumbelDist` (typed)
`hypergeometricDist` (typed)
`inverseGammaCDF` (statistics)
`inverseGammaPDF` (statistics)
`invGaussDist` (typed)
`jsDivergence` (typed)
`kldivergence` (factories)
`laplaceCDF` (statistics)
`laplacePDF` (statistics)
`laplaceQuantile` (statistics)
`logisticCDF` (statistics)
`logisticPDF` (statistics)
`logisticQuantile` (statistics)
`logNormalDist` (typed)
`multivariateNormal` (typed)
`nakagamiPDF` (statistics)
`nbdtr` (statistics)
`negativeBinomialDist` (typed)
`noncentralChi2CDF` (statistics)
`noncentralChi2PDF` (typed)
`noncentralFCDF` (statistics)
`noncentralTCDF` (statistics)
`normalCDF` (typed)
`normalDist` (typed)
`normalPDF` (typed)
`normalQuantile` (statistics)
`owensT` (statistics)
`paretoDist` (typed)
`pdf` (typed)
`pdtr` (statistics)
`pickRandom` (typed)
`poissonDist` (typed)
`poissonPMF` (typed)
`random` (typed)
`randomInt` (typed)
`rayleighDist` (typed)
`ricePDF` (statistics)
`rng` (statistics)
`scale` (statistics)
`seedProbabilityRng` (typed)
`skellamPMF` (statistics)
`skewNormalCDF` (statistics)
`skewNormalPDF` (statistics)
`studentizedRangeCDF` (statistics)
`studentizedRangeQuantile` (statistics)
`studentTCDF` (statistics)
`studentTPDF` (typed)
`studentTQuantile` (statistics)
`studentTTwoSidedP` (statistics)
`tDist` (typed)
`triangularDist` (typed)
`truncatedNormalCDF` (statistics)
`truncatedNormalMean` (statistics)
`truncatedNormalPDF` (statistics)
`uniformDist` (typed)
`updateDiscrepancy` (statistics)
`vonMisesPDF` (statistics)
`weibullDist` (typed)
`wishartSample` (statistics)
`zipfPMF` (statistics)

**Linear Algebra** (121):
`adjoint` (cas)
`bicgstab` (numeric)
`blockDiag` (composite)
`care` (numeric)
`cg` (numeric)
`characteristicPolynomial` (typed)
`chol` (cas)
`cholesky` (typed)
`choleskyDowndate` (composite)
`choleskyUpdate` (composite)
`circulant` (numeric)
`colspace` (cas)
`companion` (numeric)
`cosm` (numeric)
`cross` (factories)
`csAmd` (factories)
`csChol` (factories)
`csCounts` (factories)
`csLu` (factories)
`csSpsolve` (factories)
`csSqr` (factories)
`csSymperm` (factories)
`ctranspose` (factories)
`dare` (numeric)
`det` (factories)
`dftMatrix` (composite)
`disableGpu` (typed)
`dlyap` (numeric)
`eig` (cas)
`eigs` (factories)
`eigsh` (numeric)
`eigvals` (numeric)
`elementwiseChainGpuDispatch` (typed)
`elementwiseChainReduceGpuDispatch` (typed)
`expm` (typed)
`fftGpuDispatch` (typed)
`fiedlerMatrix` (composite)
`fractionalMatrixPower` (composite)
`funm` (numeric)
`fuseUnaryChainAsync` (typed)
`fuseUnaryChainReduceAsync` (typed)
`generalizedEig` (numeric)
`gmres` (numeric)
`gpuAdd` (typed)
`gpuMatmul` (typed)
`gpuScale` (typed)
`gpuTranspose` (typed)
`hadamardMatrix` (composite)
`hankelMatrix` (composite)
`helmertMatrix` (composite)
`hessenbergForm` (typed)
`hilbertMatrix` (composite)
`incompleteCholesky` (numeric)
`incompleteLU` (numeric)
`inv` (factories)
`invHilbertMatrix` (composite)
`isGpuEnabled` (typed)
`jordan` (cas)
`jordanForm` (typed)
`khatriRao` (composite)
`kron` (factories)
`laplacianMatrix` (numeric)
`ldivide` (cas)
`ldl` (numeric)
`leslieMatrix` (composite)
`logdet` (numeric)
`logm` (cas)
`lowRankApprox` (typed)
`lsolve` (factories)
`lsolveAll` (factories)
`lstsq` (numeric)
`lu` (cas)
`lup` (factories)
`lusolve` (factories)
`lyap` (factories)
`matrixExpm` (typed)
`matrixLog` (typed)
`matrixLogm` (typed)
`matrixPower` (typed)
`matrixRank` (typed)
`matrixSqrtm` (typed)
`minres` (numeric)
`mldivide` (cas)
`mpower` (cas)
`mrdivide` (cas)
`mtimes` (cas)
`norm2` (typed)
`normFro` (typed)
`orth` (numeric)
`pascalMatrix` (composite)
`pinv` (typed)
`polarDecomposition` (typed)
`qr` (factories)
`qz` (numeric)
`rationalNullspace` (typed)
`resetGpuElementwise` (typed)
`resetGpuFft` (typed)
`rotate` (factories)
`rotationMatrix` (factories)
`rowReduce` (typed)
`schur` (factories)
`signm` (composite)
`singularValues` (typed)
`sinm` (numeric)
`slu` (factories)
`solveBanded` (numeric)
`sqrtm` (factories)
`subspaceAngles` (composite)
`svd` (numeric)
`svds` (numeric)
`sylvester` (factories)
`thomasSolve` (numeric)
`toeplitz` (numeric)
`toeplitzSolve` (numeric)
`trace` (factories)
`transpose` (typed)
`tril` (numeric)
`triu` (numeric)
`usolve` (factories)
`usolveAll` (factories)
`vander` (numeric)

**Matrix Construction & Manipulation** (38):
`apply` (factories)
`arrayCat` (typed)
`arrayHorzcat` (typed)
`cat` (cas)
`colon` (cas)
`column` (factories)
`concat` (factories)
`count` (factories)
`density` (numeric)
`diag` (factories)
`diff` (factories)
`filter` (factories)
`flatten` (factories)
`forEach` (factories)
`full` (typed)
`getMatrixDataType` (factories)
`horzcat` (cas)
`identity` (factories)
`index` (factories)
`indexFn` (factories)
`listFold` (typed)
`map` (factories)
`mapSlices` (factories)
`matrixFromColumns` (factories)
`matrixFromFunction` (factories)
`matrixFromRows` (factories)
`ones` (factories)
`order` (typed)
`partitionSelect` (factories)
`range` (factories)
`reshape` (factories)
`resize` (factories)
`row` (factories)
`size` (factories)
`sort` (factories)
`squeeze` (factories)
`subset` (factories)
`zeros` (factories)

**Algebra** (51):
`apart` (typed)
`cancel` (typed)
`coefficientList` (typed)
`collect` (typed)
`combine` (typed)
`complexExpand` (typed)
`degree` (typed)
`derivative` (factories)
`descartesSignChanges` (typed)
`differences` (typed)
`discriminant` (typed)
`element` (typed)
`eliminate` (typed)
`expand` (typed)
`expToTrig` (typed)
`factor` (typed)
`fullSimplify` (typed)
`functionExpand` (typed)
`isolateRealRoots` (typed)
`leafCount` (factories)
`normalForm` (typed)
`poly1d` (typed)
`polyadd` (typed)
`polyder` (typed)
`polymul` (typed)
`polynomialGCD` (typed)
`polynomialLCM` (typed)
`polynomialQuotient` (typed)
`polynomialRemainder` (typed)
`polynomialRoot` (factories)
`polyval` (typed)
`powerExpand` (typed)
`rationalize` (factories)
`realRoots` (typed)
`reduce` (typed)
`resolve` (factories)
`resultant` (typed)
`simplify` (factories)
`simplifyConstant` (factories)
`simplifyCore` (factories)
`sturmRootCount` (typed)
`sturmSequence` (typed)
`substitute` (factories)
`symbolicEqual` (factories)
`symbolicPartialDerivative` (typed)
`tangentLine` (typed)
`together` (typed)
`trigExpand` (typed)
`trigReduce` (typed)
`trigToExp` (typed)
`variables` (typed)

**Computer Algebra System (CAS)** (102):
`argnames` (cas)
`assume` (cas)
`asymptotic` (cas)
`casDerivative` (cas)
`casExpand` (cas)
`casFactor` (cas)
`casSimplify` (cas)
`clearAssumptions` (cas)
`Coefficient` (cas)
`CoefficientArrays` (cas)
`CoefficientList` (cas)
`coeffs` (cas)
`Collect` (cas)
`Convergents` (cas)
`curl` (cas)
`CylindricalDecomposition` (cas)
`Decompose` (cas)
`directionalDerivative` (cas)
`Discriminant` (cas)
`divergence` (cas)
`Eliminate` (cas)
`Exists` (cas)
`Exponent` (cas)
`extractSymbolicPolynomial` (cas)
`Factor` (cas)
`FactorList` (cas)
`FactorSquareFree` (cas)
`FindInstance` (cas)
`findSymType` (cas)
`floatDigits` (cas)
`fold` (cas)
`ForAll` (cas)
`formula` (cas)
`fourierSeries` (cas)
`getAssumptionBounds` (cas)
`getAssumptions` (cas)
`gradientSymbolic` (cas)
`groebnerBasis` (cas)
`GroebnerBasis` (cas)
`has` (cas)
`hasAssumption` (cas)
`hasSymType` (cas)
`implicitDiff` (cas)
`inDomain` (cas)
`integral` (numeric)
`integrate` (cas)
`inverseLaplace` (cas)
`inverseLaplaceTransform` (cas)
`isAlways` (cas)
`isSymType` (cas)
`jacobian` (cas)
`laplace` (cas)
`laplacian` (cas)
`limit` (cas)
`LogicalExpand` (cas)
`mapSymType` (cas)
`minimalPolynomial` (cas)
`multivariateTaylor` (cas)
`NSolveValues` (cas)
`odeGeneral` (cas)
`partialDerivative` (cas)
`piecewise` (cas)
`PolynomialDegreeError` (cas)
`PolynomialGCD` (cas)
`PolynomialSizeError` (cas)
`Resultant` (cas)
`series` (cas)
`seriesCoefficient` (cas)
`solve` (cas)
`Solve` (cas)
`solveExact` (cas)
`SolveValues` (cas)
`summation` (cas)
`sym` (cas)
`symbolicIntegral` (cas)
`symbolicProd` (cas)
`symbolicProduct` (cas)
`symbolicSum` (cas)
`symCat` (cas)
`symChol` (cas)
`symColspace` (cas)
`symCond` (cas)
`symCtranspose` (cas)
`symDet` (cas)
`symDiag` (cas)
`symEig` (cas)
`symExpm` (cas)
`symFunm` (cas)
`symIn` (cas)
`symInv` (cas)
`symJordan` (cas)
`symLogm` (cas)
`symLu` (cas)
`symMatrix` (cas)
`symMax` (cas)
`symMin` (cas)
`symRank` (cas)
`syms` (cas)
`taylor` (cas)
`toRadicals` (cas)
`vpa` (cas)
`zTransform` (cas)

**Numerical Integration** (24):
`clenshawCurtis` (numeric)
`dblquad` (numeric)
`gaussHermiteIntegrate` (numeric)
`gaussLaguerreIntegrate` (numeric)
`gaussQuad` (typed)
`monteCarloIntegrate` (numeric)
`nintegrate` (typed)
`parallelGaussQuad` (typed)
`parallelRomberg` (typed)
`quad` (numeric)
`romberg` (typed)
`rootsChebyshevT` (numeric)
`rootsChebyshevU` (numeric)
`rootsHermite` (numeric)
`rootsJacobi` (numeric)
`rootsLaguerre` (numeric)
`rootsLegendre` (numeric)
`simpson` (typed)
`simpsonF64` (typed)
`simpsons` (typed)
`tanhSinh` (numeric)
`tplquad` (numeric)
`trapz` (typed)
`trapzF64` (typed)

**Interpolation & Curve Fitting** (26):
`bezierCurve` (typed)
`bspline` (typed)
`bsplineEval` (numeric)
`bsplineFit` (numeric)
`chebyshevApprox` (typed)
`chebyshevFit` (typed)
`cspline` (typed)
`cubicSpline` (typed)
`curvefit` (typed)
`expfit` (typed)
`griddata` (typed)
`hermiteInterp` (typed)
`interpn` (numeric)
`interpolate` (typed)
`lagrangeInterp` (typed)
`legendreFit` (typed)
`linearInterp` (typed)
`loess` (typed)
`logfit` (typed)
`newtonInterp` (typed)
`padeApproximant` (typed)
`pchip` (typed)
`pchipInterp` (typed)
`polyFit` (typed)
`powerfit` (typed)
`rbfInterpolate` (typed)

**Numerical Methods** (51):
`addGeometryVertex` (pde)
`bfgs` (numeric)
`cond` (typed)
`derivativeAt` (scalar)
`differentialEvolution` (numeric)
`eventDetection` (typed)
`findRoot` (typed)
`finiteDifferenceCoefficients` (numeric)
`fixedPoint` (numeric)
`fsolve` (numeric)
`gaussLegendre4` (typed)
`GL4ConvergenceError` (typed)
`globalMinimize` (typed)
`gradient` (typed)
`gradientAt` (scalar)
`gradientDescent` (numeric)
`halley` (numeric)
`hessian` (typed)
`interval` (numeric)
`leastSquares` (typed)
`levenbergMarquardt` (numeric)
`linprog` (typed)
`linsolve` (typed)
`lsqBounded` (numeric)
`maximize` (typed)
`minimize` (typed)
`minimizeConstrained` (numeric)
`minimizeScalar` (numeric)
`nelderMead` (numeric)
`newton` (numeric)
`nnls` (numeric)
`nullspace` (typed)
`numericJacobian` (typed)
`odeAdaptiveStep` (typed)
`propagateUncertainty` (cas)
`quadprog` (typed)
`rank` (typed)
`residue` (typed)
`ridders` (numeric)
`root` (numeric)
`secant` (numeric)
`simulatedAnnealing` (numeric)
`solveBVP` (typed)
`solveDAE` (typed)
`solveDDE` (typed)
`solveODE` (factories)
`solveODESystem` (typed)
`solveParabolicPDE` (typed)
`solvePDE` (typed)
`stiffODESolver` (typed)
`valueAndDerivativeAt` (scalar)

**Signal Processing** (106):
`autoCorrelation` (typed)
`bandpassFilter` (typed)
`bartlettPSD` (typed)
`bilinear` (signal)
`blackmanHarrisWindow` (signal)
`bohmanWindow` (signal)
`butter` (signal)
`buttord` (signal)
`cheby1` (signal)
`cheby2` (signal)
`chirp` (signal)
`chirpZTransform` (typed)
`coherence` (signal)
`cont2discrete` (signal)
`conv2` (signal)
`convolve` (typed)
`correlate` (typed)
`cosineWindow` (signal)
`crossCorrelation` (typed)
`csd` (signal)
`cwt` (signal)
`dct` (typed)
`decimate` (signal)
`deconvolve` (signal)
`dst` (typed)
`dtw` (signal)
`dwt` (typed)
`ellip` (signal)
`exponentialWindow` (signal)
`fft` (factories)
`fft2d` (typed)
`fftfreq` (signal)
`fftn` (signal)
`fftshift` (signal)
`filtfilt` (signal)
`findPeaks` (signal)
`firls` (signal)
`firwin` (signal)
`firwinBandpass` (signal)
`flattopWindow` (signal)
`fourier` (typed)
`frac` (typed)
`freqz` (factories)
`gaussianWindow` (signal)
`gaussPulse` (signal)
`getWindow` (signal)
`goertzel` (typed)
`groupDelay` (typed)
`highpassFilter` (typed)
`hilbertTransform` (typed)
`idct` (typed)
`idst` (typed)
`idwt` (signal)
`ifft` (factories)
`ifftshift` (signal)
`iirNotch` (signal)
`iirPeak` (signal)
`impulseResponse` (signal)
`invFourier` (typed)
`irfft` (signal)
`istft` (signal)
`kaiserWindow` (signal)
`lfilter` (signal)
`lfilterZi` (signal)
`lombScargle` (signal)
`lowpassFilter` (typed)
`medfilt` (typed)
`multiTaperPSD` (typed)
`nuttallWindow` (signal)
`parallelAutoCorr` (typed)
`parallelConv` (typed)
`parallelFFT` (typed)
`parallelFFTMagnitude` (typed)
`parallelFFTPower` (typed)
`parallelIFFT` (typed)
`parallelXCorr` (typed)
`parzenWindow` (signal)
`peakWidths` (signal)
`periodogram` (typed)
`remez` (signal)
`resample` (typed)
`rfft` (signal)
`rfftfreq` (signal)
`savgol` (signal)
`sawtooth` (signal)
`sinc` (signal)
`sos2tf` (signal)
`sosfilt` (signal)
`spectrogram` (typed)
`squareWave` (signal)
`ss2tf` (signal)
`stepResponse` (signal)
`stft` (signal)
`sweepPoly` (signal)
`tf2ss` (signal)
`tf2zpk` (signal)
`tukeyWindow` (signal)
`unitImpulse` (signal)
`unwrapPhase` (typed)
`wavedec` (signal)
`waverec` (signal)
`welchPSD` (typed)
`wiener` (signal)
`windowFunction` (typed)
`zpk2sos` (signal)
`zpk2tf` (factories)

**Geometry** (84):
`alphaShape` (geometry)
`angle2D` (typed)
`angle3D` (typed)
`arcLength` (geometry)
`area` (typed)
`barycentricCoordinates` (geometry)
`boundingBox` (geometry)
`catmullRom` (geometry)
`centroid` (typed)
`chebyshevDistance` (typed)
`closestPair` (geometry)
`convexHull` (geometry)
`convexHull2D` (typed)
`convexHull3D` (typed)
`coordinateTransform` (typed)
`cross3D` (typed)
`curvature` (geometry)
`delaunay` (geometry)
`delaunayTriangulation` (typed)
`distance` (factories)
`distance2D` (typed)
`distance3D` (typed)
`distanceMatrix` (typed)
`distanceND` (typed)
`distancePointToLine2D` (typed)
`dot3D` (typed)
`douglasPeucker` (geometry)
`earClipping` (geometry)
`frechetDistance` (geometry)
`halfspaceIntersection` (geometry)
`hausdorffDistance` (geometry)
`haversine` (geometry)
`inCircle` (geometry)
`intersect` (factories)
`intersectLines2D` (typed)
`intersectSegments2D` (typed)
`kdTree` (typed)
`kdTreeKNN` (geometry)
`kdTreeNearest` (typed)
`kdTreeRadius` (geometry)
`manhattanDistance` (typed)
`massProperties` (geometry)
`minimumEnclosingCircle` (geometry)
`minkowskiDistance` (typed)
`minkowskiSum` (geometry)
`nearestNeighbor` (typed)
`orient2D` (geometry)
`orient3D` (geometry)
`pointInPolygon` (typed)
`pointInTriangle` (geometry)
`polygonArea` (typed)
`polygonClip` (geometry)
`polygonIsConvex` (geometry)
`polygonPerimeter` (typed)
`procrustes` (geometry)
`projectVector` (typed)
`quaternionConjugate` (geometry)
`quaternionExp` (geometry)
`quaternionFromAxisAngle` (geometry)
`quaternionFromEuler` (geometry)
`quaternionFromRotationMatrix` (geometry)
`quaternionInverse` (geometry)
`quaternionLog` (geometry)
`quaternionMultiply` (geometry)
`quaternionNormalize` (geometry)
`quaternionPow` (geometry)
`quaternionRotate` (geometry)
`quaternionSlerp` (geometry)
`quaternionToAxisAngle` (geometry)
`quaternionToEuler` (geometry)
`quaternionToRotationMatrix` (geometry)
`rayPlaneIntersect` (geometry)
`rayTriangleIntersect` (geometry)
`reflectVector` (typed)
`regions` (geometry)
`rotateVector2D` (typed)
`rotateVector3D` (typed)
`segmentSegmentClosest` (geometry)
`slerp` (geometry)
`sphericalVoronoi` (geometry)
`triangleArea` (typed)
`volume` (geometry)
`voronoi` (geometry)
`voronoiDiagram` (typed)

**Graph Theory** (28):
`addGraphVertex` (graph)
`adjacencyMatrix` (typed)
`astar` (graph)
`bellmanFord` (graph)
`betweennessCentrality` (typed)
`bfs` (graph)
`closenessCentrality` (graph)
`connectedComponents` (typed)
`dfs` (graph)
`eigenvectorCentrality` (typed)
`floydWarshall` (graph)
`graphColoring` (graph)
`graphDistance` (typed)
`harmonicCentrality` (graph)
`hungarian` (graph)
`isConnected` (typed)
`isIsomorphic` (graph)
`katzCentrality` (graph)
`louvainCommunities` (graph)
`maxClique` (graph)
`maxFlow` (graph)
`minCut` (graph)
`minimumSpanningTree` (typed)
`nearest` (graph)
`pageRank` (typed)
`shortestPath` (typed)
`stronglyConnectedComponents` (typed)
`topologicalSort` (typed)

**Hypothesis Tests** (98):
`alexandergovern` (statistics)
`andersonDarlingTest` (typed)
`andersonKsamp` (statistics)
`anova` (typed)
`anova2` (typed)
`anovan` (statistics)
`ansari` (statistics)
`baringhausHenzeTest` (statistics)
`barnardExact` (statistics)
`bartlettTest` (typed)
`binomialTest` (typed)
`blomqvistBetaTest` (statistics)
`boschlooExact` (statistics)
`brownForsytheTest` (statistics)
`brunnermunzel` (statistics)
`bwsTest` (statistics)
`chatterjeexi` (statistics)
`chi2Contingency` (statistics)
`chiSquareTest` (typed)
`cochranQ` (statistics)
`coeftest` (statistics)
`cohensKappa` (statistics)
`combinePvalues` (statistics)
`conoverTest` (statistics)
`cramerVonMises` (statistics)
`cramerVonMises2Samp` (statistics)
`dagostinoTest` (typed)
`dunnett` (statistics)
`eppsSingleton2Samp` (statistics)
`fisherExact` (statistics)
`fitrm` (statistics)
`fligner` (statistics)
`friedmanTest` (typed)
`fTest` (statistics)
`goodmanKruskalGammaTest` (statistics)
`goodnessOfFit` (statistics)
`gTest` (statistics)
`hoeffdingDTest` (statistics)
`hotellingT2` (typed)
`jarqueBera` (statistics)
`kendallTauTest` (statistics)
`kolmogorovSmirnov2Test` (typed)
`kolmogorovSmirnovTest` (typed)
`kruskalWallis` (statistics)
`kuiperTest` (statistics)
`kurtosistest` (statistics)
`leveneTest` (typed)
`logRankTest` (statistics)
`mannWhitneyTest` (typed)
`manova` (statistics)
`manova1` (statistics)
`mardiaCombinedTest` (statistics)
`mardiaKurtosisTest` (statistics)
`mardiaSkewnessTest` (statistics)
`mauchly` (statistics)
`mcnemar` (statistics)
`monteCarloTest` (statistics)
`moodMedianTest` (statistics)
`moodScaleTest` (statistics)
`multipleComparison` (typed)
`multipleTest` (statistics)
`multiscaleGraphcorr` (statistics)
`newcombePairedInterval` (statistics)
`pageTrendTest` (statistics)
`pairedZTest` (statistics)
`pearsonCorrelationTest` (statistics)
`permutationTest` (typed)
`pillaiTraceTest` (statistics)
`pointbiserialr` (statistics)
`poissonMeansTest` (statistics)
`powerDivergence` (statistics)
`principalComponentAnalysis` (typed)
`proportionZTest` (typed)
`quantileTest` (statistics)
`ranksums` (statistics)
`ranova` (statistics)
`runsTest` (statistics)
`shapiroWilkTest` (typed)
`siegelTukeyTest` (statistics)
`signedRankTest` (statistics)
`signTest` (statistics)
`skewtest` (statistics)
`somersd` (statistics)
`spearmanRankTest` (statistics)
`spearmanrho` (statistics)
`sphericityEpsilon` (statistics)
`statisticalPower` (statistics)
`studentTTest` (typed)
`studentTTestPaired` (typed)
`ttestIndFromStats` (statistics)
`tukeyHSD` (statistics)
`varianceEquivalenceTest` (statistics)
`verifyTestAssumptions` (statistics)
`watsonUSquareTest` (statistics)
`weightedtau` (statistics)
`wilcoxon` (statistics)
`wilksWTest` (statistics)
`wilsonInterval` (statistics)

**Set Operations** (13):
`setCartesian` (typed)
`setDifference` (typed)
`setDisjoint` (typed)
`setDistinct` (typed)
`setEqual` (typed)
`setIntersect` (typed)
`setIsSubset` (typed)
`setIsSuperset` (typed)
`setMultiplicity` (typed)
`setPowerset` (typed)
`setSize` (typed)
`setSymDifference` (typed)
`setUnion` (typed)

**Units** (6):
`createUnit` (factories)
`splitUnit` (factories)
`to` (typed)
`toBest` (typed)
`unit` (factories)
`unitToRationalDimension` (scalar)

**Complex Number Utilities** (7):
`angle` (typed)
`arg` (typed)
`complexCos` (numeric)
`complexSin` (numeric)
`conj` (typed)
`im` (typed)
`re` (typed)

**Type Conversion** (10):
`bigint` (factories)
`bignumber` (factories)
`boolean` (factories)
`complex` (factories)
`fraction` (factories)
`matrix` (factories)
`number` (factories)
`parseNumberWithConfig` (factories)
`sparse` (factories)
`string` (factories)

**Type Checking & Utilities** (27):
`accuracy` (typed)
`arrayLength` (typed)
`bin` (typed)
`chain` (support)
`clone` (factories)
`config` (support)
`format` (typed)
`fuseUnaryChain` (typed)
`hasNumericValue` (factories)
`help` (support)
`hex` (typed)
`isBounded` (factories)
`isFinite` (factories)
`isInteger` (factories)
`isNaN` (factories)
`isNegative` (factories)
`isNumeric` (factories)
`isPositive` (factories)
`isPrime` (typed)
`isZero` (factories)
`matlabLength` (typed)
`numeric` (factories)
`oct` (typed)
`print` (typed)
`runWithConfig` (support)
`typeOf` (factories)
`validateClosureSource` (typed)

**Expression Evaluation** (64):
`addNode` (scalar)
`compileExpr` (support)
`compileScalar` (scalar)
`compileScalarGradient` (scalar)
`crossoverSubtrees` (scalar)
`deleteNode` (scalar)
`dwdMarginLoss` (scalar)
`epsilonInsLoss` (scalar)
`evaluate` (support)
`evaluateScalar` (scalar)
`expLoss` (scalar)
`fitScalarParameters` (scalar)
`frontToJson` (support)
`frontToLatexTable` (support)
`hingeLoss` (scalar)
`huberLoss` (scalar)
`identityMutation` (scalar)
`inferScalarDimension` (scalar)
`insertNode` (scalar)
`l1DistLoss` (scalar)
`l1EpsilonInsLoss` (scalar)
`l1HingeLoss` (scalar)
`l2DistLoss` (scalar)
`l2EpsilonInsLoss` (scalar)
`l2HingeLoss` (scalar)
`l2MarginLoss` (scalar)
`logCoshLoss` (scalar)
`logitDistLoss` (scalar)
`logitMarginLoss` (scalar)
`lpDistLoss` (scalar)
`modifiedHuberLoss` (scalar)
`mutateConstant` (scalar)
`mutateFeature` (scalar)
`mutateOperator` (scalar)
`nodeToScalar` (factories)
`numericallyEquivalent` (scalar)
`NumericEquivalenceError` (scalar)
`paretoFront` (scalar)
`ParetoFrontError` (scalar)
`parse` (support)
`parser` (support)
`perceptronLoss` (scalar)
`periodicLoss` (scalar)
`physicsScope` (support)
`quantileLoss` (scalar)
`randomizeTree` (scalar)
`replacer` (support)
`reviver` (support)
`rotateTree` (scalar)
`runScalarSearch` (scalar)
`ScalarEvalError` (scalar)
`scalarToNode` (factories)
`scalarToTex` (factories)
`scoreFront` (scalar)
`searchScalars` (scalar)
`selectFrontModel` (scalar)
`sigmoidLoss` (scalar)
`simplifyConstants` (scalar)
`simplifyScalar` (factories)
`smoothedL1HingeLoss` (scalar)
`solveParameterDimensions` (scalar)
`swapOperands` (scalar)
`weightedMutation` (scalar)
`zeroOneLoss` (scalar)

**Parallel Execution Model** (12):
`enableGpu` (typed)
`getComputePool` (typed)
`initializePool` (typed)
`initializeSignal` (typed)
`initializeStatistics` (typed)
`isGpuChainSupported` (typed)
`isWasmLoaded` (support)
`loadWasm` (support)
`shouldParallelize` (typed)
`terminatePool` (typed)
`terminateSignal` (typed)
`terminateStatistics` (typed)

**Finance & Actuarial** (1):
`rate` (finance)

**Control Systems** (4):
`controlFreqs` (control)
`freqs` (signal)
`parallel` (control)
`step` (control)

**Other exports (uncategorized)** (2189):
`abcd_normalize` (control)
`abcdNormalize` (control)
`abelianGroup` (typed)
`absArg` (typed)
`accelfactor` (statistics)
`acosd` (typed)
`acotd` (typed)
`AcousticPDEComponent` (pde)
`acscd` (typed)
`Adams` (numeric)
`AdamsBDF` (numeric)
`adapthisteq` (image)
`adaptmesh` (pde)
`addboundary` (geometry)
`addCell` (pde)
`addEdge` (graph)
`addFace` (pde)
`addGeometryCell` (pde)
`addGraphNode` (graph)
`addnoise` (image)
`addReplicates` (statistics)
`addruns` (statistics)
`addSides` (cas)
`addVertex` (composite)
`addVoid` (pde)
`adjacencyGraph` (graph)
`adjacencyList` (graph)
`adjugate` (numeric)
`Adjugate` (numeric)
`AdjustTimeSeriesForecast` (statistics)
`AffineTransform` (geometry)
`agm` (special)
`Akima1DInterpolator` (numeric)
`algebraicIntegerQ` (numbertheory)
`algebraicNumber` (numbertheory)
`algebraicNumberDenominator` (numbertheory)
`algebraicNumberNorm` (numbertheory)
`algebraicNumberPolynomial` (numbertheory)
`algebraicNumberTrace` (numbertheory)
`algebraicUnitQ` (numbertheory)
`allclose` (typed)
`allCycles` (graph)
`allmargin` (control)
`allMatch` (typed)
`allPaths` (graph)
`allTrue` (typed)
`allunique` (typed)
`alphabeticSort` (typed)
`alphaChannel` (image)
`alphaSpectrum` (geometry)
`alphaTriangulation` (geometry)
`alternatingGroup` (typed)
`AnalyticGeometry` (pde)
`anderson` (numeric)
`angleBisector` (typed)
`anglePath` (typed)
`anglePath3D` (typed)
`angleVector` (typed)
`annotationValue` (graph)
`Annuity` (finance)
`AnnuityDue` (finance)
`AntihermitianMatrixQ` (numeric)
`AntisymmetricMatrixQ` (numeric)
`anyMatch` (typed)
`anyTrue` (typed)
`append` (typed)
`appendArray` (typed)
`appendTo` (typed)
`applyBoundaryCondition` (pde)
`applySides` (cas)
`aptknt` (numeric)
`arange` (typed)
`ARCHProcess` (statistics)
`argpartition` (typed)
`argsort` (typed)
`ARIMAProcess` (statistics)
`ArithmeticGeometricMean` (special)
`ARMAProcess` (statistics)
`around` (typed)
`Around` (typed)
`AroundReplace` (typed)
`ARProcess` (statistics)
`array` (typed)
`ArrayDot` (numeric)
`arrayEqual` (typed)
`arrayEquiv` (typed)
`ArrayExpand` (numeric)
`ArrayFilter` (numeric)
`ArrayResample` (numeric)
`ArrayRules` (numeric)
`Arrays` (numeric)
`ArraySimplify` (numeric)
`arraySplit` (typed)
`ArraySymbol` (numeric)
`asarray` (typed)
`asarrayChkfinite` (typed)
`ascontiguousarray` (typed)
`asecd` (typed)
`asind` (typed)
`aslinearoperator` (numeric)
`assembleFEMatrices` (pde)
`assumeAlso` (cas)
`assumeFunction` (cas)
`assumptionsOf` (cas)
`atan2d` (typed)
`atand` (typed)
`atleast1d` (typed)
`atleast2d` (typed)
`atleast3d` (typed)
`augknt` (numeric)
`aveknt` (numeric)
`average` (statistics)
`axiomaticTheory` (typed)
`babyMonsterGroupB` (typed)
`balance` (numeric)
`Ball` (geometry)
`Band` (numeric)
`bandpass` (signal)
`bandstop` (signal)
`bandwidth` (numeric)
`barycentric_interpolate` (numeric)
`barycentricToCartesian` (geometry)
`baseDecode` (numbertheory)
`baseEncode` (numbertheory)
`bayesianMaximization` (numeric)
`BayesianMaximization` (numeric)
`BayesianMaximizationObject` (numeric)
`bayesianMinimization` (numeric)
`BayesianMinimization` (numeric)
`BayesianMinimizationObject` (numeric)
`bbdesign` (statistics)
`bcTree` (graph)
`bellY` (typed)
`BernoulliProcess` (statistics)
`BernsteinBasis` (numeric)
`bessel` (signal)
`besselap` (signal)
`besself` (signal)
`BesselFilterModel` (signal)
`BesselYZero` (special)
`betaln` (typed)
`between` (cas)
`bicg` (numeric)
`bicgstabl` (numeric)
`biconnectedComponents` (graph)
`Bicubic2D` (numeric)
`BilateralFilter` (signal)
`binarize` (image)
`bindScalarParameters` (scalar)
`binom` (typed)
`BinomialPointProcess` (statistics)
`BinomialProcess` (statistics)
`Binterp` (numeric)
`birnbaumImportance` (typed)
`bisect` (numeric)
`bisplev` (numeric)
`bisplrep` (numeric)
`bitClear` (numbertheory)
`bitFlip` (numbertheory)
`bitget` (typed)
`bitGet` (numbertheory)
`bitLength` (numbertheory)
`bitrevorder` (signal)
`bitset` (typed)
`bitSet` (numbertheory)
`bitwiseCount` (typed)
`block` (typed)
`BlockLowerTriangularMatrix` (numeric)
`blockMap` (typed)
`blockRandom` (typed)
`BlockUpperTriangularMatrix` (numeric)
`bode` (control)
`boole` (typed)
`booleanConsecutiveFunction` (typed)
`booleanConvert` (typed)
`booleanCountingFunction` (typed)
`booleanFunction` (typed)
`booleanGraph` (graph)
`booleanMaxterms` (typed)
`booleanMinimize` (typed)
`booleanMinterms` (typed)
`booleanPolygonOp` (geometry)
`BooleanRegion` (geometry)
`booleanTable` (typed)
`booleanVariables` (typed)
`BootstrapMethod` (typed)
`boundary` (geometry)
`boundaryFacets` (geometry)
`boundaryshape` (geometry)
`boxbehnken` (statistics)
`BoxMatrix` (numeric)
`boxwilson` (statistics)
`bracket` (numeric)
`bracketMinimum` (numeric)
`bracketRoot` (numeric)
`braycurtis` (statistics)
`BrayCurtisDistance` (geometry)
`breadthFirstOrder` (graph)
`breadthFirstTree` (graph)
`brenth` (numeric)
`brk2knt` (numeric)
`broadcastArrays` (typed)
`broadcastShapes` (typed)
`broadcastTo` (typed)
`BrownianBridgeProcess` (statistics)
`broyden1` (numeric)
`broyden2` (numeric)
`bsxfun` (typed)
`buckyballGraph` (graph)
`Bulstoer` (numeric)
`bunchKaufman` (numeric)
`BunchKaufmanDecomposition` (numeric)
`burstinterpolant` (image)
`BusinessDayQ` (finance)
`buttap` (signal)
`butterflyGraph` (graph)
`bvalfit` (numeric)
`bvp4c` (numeric)
`bvp5c` (numeric)
`bvpinit` (numeric)
`bvpxtend` (numeric)
`bwareafilt` (image)
`bwpropfilt` (image)
`byteArray` (numbertheory)
`canberra` (statistics)
`CanberraDistance` (geometry)
`candexch` (statistics)
`candgen` (statistics)
`canonicalGraph` (graph)
`cantorStaircase` (typed)
`capability` (statistics)
`cart2pol` (typed)
`cart2sph` (typed)
`cases` (typed)
`Cashflow` (finance)
`CastColumns` (statistics)
`catenate` (typed)
`CauchyMatrix` (numeric)
`CauchyPointProcess` (statistics)
`cayleyGraph` (graph)
`ccdesign` (statistics)
`ccdf` (typed)
`cceps` (signal)
`cconv` (signal)
`cdf2rdf` (numeric)
`cdist` (statistics)
`ceilTo` (typed)
`cellEdges` (pde)
`cellFaces` (pde)
`cellIC` (pde)
`cellLoad` (pde)
`cellularAutomaton` (numbertheory)
`censoredDist` (typed)
`CenterArray` (numeric)
`centeredInterval` (numeric)
`centerOfMass` (image)
`centralMomentGeneratingFunction` (typed)
`centroidLinkage` (statistics)
`cepstrumArray` (signal)
`cfirpm` (signal)
`cgs` (numeric)
`champernowneNumber` (typed)
`characterCounts` (numbertheory)
`characteristicFunction` (typed)
`characterRange` (typed)
`characters` (typed)
`chbpnt` (numeric)
`cheb1ap` (signal)
`cheb1ord` (signal)
`cheb2ap` (signal)
`cheb2ord` (signal)
`ChebyshevU` (typed)
`checkGrad` (numeric)
`checkGradients` (numeric)
`checkUnits` (typed)
`cho_factor` (numeric)
`cho_solve` (numeric)
`cho_solve_banded` (numeric)
`choFactor` (numeric)
`cholesky_banded` (numeric)
`choleskyBanded` (numeric)
`choleskyBatched` (numeric)
`cholFlag` (numeric)
`choose` (typed)
`chop` (typed)
`choSolve` (numeric)
`choSolveBanded` (numeric)
`chromaticPolynomial` (graph)
`Circle` (geometry)
`circlePoints` (typed)
`circshift` (typed)
`circulantGraph` (graph)
`circumcenter` (geometry)
`circumcircle` (geometry)
`cKDTree` (geometry)
`clarkson_woodruff_transform` (numeric)
`clarksonWoodruffTransform` (numeric)
`clip` (typed)
`clusterdata` (statistics)
`clusteringTree` (typed)
`cnper` (finance)
`codataUncertainty` (support)
`coefci` (statistics)
`coeffsWithTerms` (cas)
`colamd` (numeric)
`colperm` (numeric)
`columnStack` (typed)
`combinationTable` (typed)
`compile` (support)
`compileScalarVariableGradient` (scalar)
`complete` (statistics)
`completeGraph` (graph)
`completeKaryTree` (graph)
`complexityFunction` (cas)
`complexOde` (numeric)
`ComponentExpand` (numeric)
`compose` (cas)
`composeList` (typed)
`compositeQ` (numbertheory)
`CompoundPoissonProcess` (statistics)
`CompoundRenewalProcess` (statistics)
`computeUncertainty` (cas)
`concatenate` (typed)
`cond1` (numeric)
`conde` (numeric)
`condeig` (numeric)
`condensation` (graph)
`condi` (numeric)
`conditioned` (typed)
`conjunction` (typed)
`connect` (control)
`connectedGraphComponents` (graph)
`ConservativeConvectionPDETerm` (pde)
`constantPrecision` (typed)
`constantUnit` (typed)
`constructDistMatrix` (graph)
`containsAll` (typed)
`containsAny` (typed)
`containsExactly` (typed)
`containsNone` (typed)
`containsOnly` (typed)
`ContinuousMarkovProcess` (statistics)
`controllabilityMatrix` (control)
`controlrules` (statistics)
`conv` (typed)
`ConvectionPDETerm` (pde)
`convert_temperature` (typed)
`convhulln` (geometry)
`convmtx` (signal)
`convmtx2` (image)
`convn` (signal)
`convolution_matrix` (numeric)
`convolutionMatrix` (numeric)
`convolveAsync` (typed)
`convolveND` (image)
`conwayGroupCo1` (typed)
`conwayGroupCo2` (typed)
`conwayGroupCo3` (typed)
`coordinateBoundingBoxArray` (typed)
`coordinateBoundsArray` (typed)
`cophenet` (statistics)
`coprimeQ` (numbertheory)
`copy` (typed)
`copyArray` (typed)
`copysign` (typed)
`copyto` (typed)
`cordexch` (statistics)
`coreNilpotentDecomposition` (numeric)
`CoreNilpotentDecomposition` (numeric)
`correlateAsync` (typed)
`correlateND` (image)
`correlation` (statistics)
`CorrelationDistance` (geometry)
`correspond` (statistics)
`corrmtx` (signal)
`cosd` (typed)
`cosine` (statistics)
`CosineDistance` (geometry)
`cospi` (typed)
`cotd` (typed)
`countMatches` (typed)
`covarianceFunction` (typed)
`CoxIngersollRossProcess` (statistics)
`coxModelFit` (typed)
`coxphfit` (statistics)
`cplxpair` (signal)
`cpt` (signal)
`crate` (finance)
`createAbs` (factories)
`createAcos` (factories)
`createAcosh` (factories)
`createAcot` (factories)
`createAcsc` (factories)
`createAsec` (factories)
`createAsin` (factories)
`createAsinh` (factories)
`createAtan` (factories)
`createAtan2` (factories)
`createAtanh` (factories)
`createBreakConnectionMutation` (scalar)
`createCbrt` (factories)
`createCeil` (factories)
`createCompare` (factories)
`createCos` (factories)
`createCosh` (factories)
`createCot` (factories)
`createCreateUnit` (factories)
`createCsc` (factories)
`createCtranspose` (factories)
`createCube` (factories)
`createDivide` (factories)
`createDot` (factories)
`createEqual` (factories)
`createExp` (factories)
`createExpm1` (factories)
`createFix` (factories)
`createFloor` (factories)
`createFormConnectionMutation` (scalar)
`createGcd` (factories)
`createHypot` (factories)
`createInstanceEvaluator` (support)
`createLarger` (factories)
`createLargerEq` (factories)
`createLcm` (factories)
`createLog` (factories)
`createLog10` (factories)
`createLog1p` (factories)
`createLog2` (factories)
`createMax` (factories)
`createMean` (factories)
`createMesh` (numeric)
`createMin` (factories)
`createMod` (factories)
`createNorm` (factories)
`createNthRoot` (factories)
`createpde` (pde)
`createPDEResults` (pde)
`createPow` (factories)
`createRound` (factories)
`createSec` (factories)
`createSign` (factories)
`createSin` (factories)
`createSinh` (factories)
`createSmaller` (factories)
`createSmallerEq` (factories)
`createSpace` (numeric)
`createSqrt` (factories)
`createSquare` (factories)
`createStd` (factories)
`createSubtract` (factories)
`createSum` (factories)
`createTan` (factories)
`createTanh` (factories)
`createTranspose` (factories)
`createUnaryMinus` (factories)
`createUnaryPlus` (factories)
`createVariance` (factories)
`createXgcd` (factories)
`criticalAlpha` (geometry)
`crossBatched` (numeric)
`CrossMatrix` (numeric)
`csape` (numeric)
`csapi` (numeric)
`csaps` (numeric)
`cscd` (typed)
`cscvn` (numeric)
`csgdel` (pde)
`csgraphBellmanFord` (graph)
`csgraphConnectedComponents` (graph)
`csgraphShortestPath` (graph)
`csort` (typed)
`ctrb` (control)
`cubature` (numeric)
`CubicSpline` (numeric)
`cumint` (finance)
`cumprn` (finance)
`cumulant` (typed)
`cumulativeSimpson` (numeric)
`CurrencyConvert` (typed)
`curveFit` (numeric)
`cutTree` (statistics)
`cycleBasis` (graph)
`cycleGraph` (graph)
`cycleIndexPolynomial` (typed)
`cycles` (typed)
`cyclicGroup` (typed)
`cyl2xyz` (typed)
`DAi` (typed)
`damp` (control)
`Databin` (statistics)
`datastats` (numeric)
`daugment` (statistics)
`DayCount` (finance)
`DBi` (typed)
`dbode` (control)
`dcgain` (control)
`dcovary` (statistics)
`dctn` (signal)
`ddensd` (numeric)
`ddesd` (numeric)
`deBruijnGraph` (graph)
`deBruijnSequence` (typed)
`decic` (numeric)
`decomposition` (numeric)
`deconv` (typed)
`deconvblind` (image)
`deconvlucy` (image)
`deconvreg` (image)
`deconvwnr` (image)
`decorrstretch` (image)
`decrypt` (numbertheory)
`decsg` (pde)
`defaultRng` (statistics)
`degreeCentrality` (graph)
`del2` (numeric)
`delaunayn` (geometry)
`deleteAdjacentDuplicates` (typed)
`deleteArrayElements` (typed)
`deleteAt` (typed)
`deleteCases` (typed)
`deleteCell` (pde)
`deleteDuplicates` (typed)
`deleteDuplicatesBy` (typed)
`deleteElements` (typed)
`den` (typed)
`dendrogram` (statistics)
`depthFirstOrder` (graph)
`depthFirstTree` (graph)
`DerivativePDETerm` (pde)
`designfilt` (signal)
`detBatched` (numeric)
`deval` (numeric)
`dFixedPoints` (numeric)
`dfreqresp` (control)
`dht` (signal)
`diagbroyden` (numeric)
`diagflat` (typed)
`diagMatrix` (typed)
`DiagonalizableMatrixQ` (numeric)
`DiagonalMatrixQ` (numeric)
`diags` (numeric)
`DiamondMatrix` (numeric)
`dice` (statistics)
`DifferenceRoot` (special)
`DifferentialRoot` (special)
`differentiate` (numeric)
`differentiateHessian` (numeric)
`differentiateJacobian` (numeric)
`DiffusionPDETerm` (pde)
`DiggleGatesPointProcess` (statistics)
`DiggleGrattonPointProcess` (statistics)
`digitalFilter` (signal)
`digitalSignature` (numbertheory)
`digitCount` (numbertheory)
`digitrevorder` (signal)
`digits` (typed)
`digraph` (graph)
`Digraph` (graph)
`dihedralAngle` (typed)
`dihedralGroup` (typed)
`dijkstra` (graph)
`dimpulse` (control)
`directedEdge` (graph)
`directedGraph` (graph)
`directedHausdorff` (statistics)
`directedInfinity` (typed)
`dirichletCharacter` (numbertheory)
`DirichletCondition` (pde)
`dirichletL` (numbertheory)
`DiscreteGeometry` (pde)
`DiscreteMarkovProcess` (statistics)
`disjointQ` (typed)
`disjunction` (typed)
`Disk` (geometry)
`DiskMatrix` (numeric)
`dissect` (numeric)
`distfcn` (statistics)
`distributed` (typed)
`distributionParameterAssumptions` (typed)
`distributionParameterQ` (typed)
`divideSides` (cas)
`divisible` (numbertheory)
`divisorSum` (numbertheory)
`divmod` (typed)
`dlqr` (control)
`dlsim` (control)
`dlti` (control)
`dmperm` (numeric)
`dmsList` (typed)
`Dodecahedron` (geometry)
`doeBlock` (statistics)
`doelabel` (statistics)
`dominatorTreeGraph` (graph)
`dominatorVertexList` (graph)
`dop853` (numeric)
`dotLeftDivide` (typed)
`dsplit` (typed)
`dStabilityConditions` (numeric)
`dstack` (typed)
`dstep` (control)
`dstn` (signal)
`dualPlanarGraph` (graph)
`duplicateFreeQ` (typed)
`eccentricityCentrality` (graph)
`edgeAdd` (graph)
`edgeAttachments` (geometry)
`edgeBC` (pde)
`edgeBetweennessCentrality` (graph)
`edgeCapacity` (graph)
`edgeConnectivity` (graph)
`edgeCount` (graph)
`edgeDetect` (image)
`edgeIC` (pde)
`edgeLoad` (pde)
`edges` (geometry)
`edgetaper` (image)
`ediff1d` (numeric)
`eff` (finance)
`EffectiveInterest` (finance)
`effects` (statistics)
`effectsgraph` (statistics)
`eigBatched` (numeric)
`eigh` (numeric)
`eigsK` (numeric)
`eigsSparse` (numeric)
`eigSym3` (geometry)
`eigvalsh` (numeric)
`ElectricCurrentPDEComponent` (pde)
`ElectrostaticPDEComponent` (pde)
`elementwise` (typed)
`ellipap` (signal)
`ellipord` (signal)
`ellipticCE` (typed)
`ellipticCK` (typed)
`ellipticCPi` (typed)
`ellipticNome` (typed)
`EllipticTheta` (special)
`emd` (signal)
`empty` (typed)
`emptyLike` (typed)
`encrypt` (numbertheory)
`entropyfilt` (image)
`eqtflength` (signal)
`equilibrate` (numeric)
`equivalent` (typed)
`ErlangB` (statistics)
`ErlangC` (statistics)
`EstimatedBackground` (numeric)
`EstimatedPointProcess` (statistics)
`EstimatedProcess` (statistics)
`etree` (numeric)
`eulerMatrix` (typed)
`eval_chebyu` (typed)
`evalDiffTreeArray` (scalar)
`evaluateCGradient` (pde)
`evaluateGradient` (pde)
`evaluateSolution` (pde)
`evaluateWithUnits` (typed)
`evaluationMonitor` (numeric)
`evenQ` (numbertheory)
`EventSeriesAccumulate` (statistics)
`EventSeriesLookup` (statistics)
`EventSeriesQ` (statistics)
`excitingmixing` (numeric)
`excludedForms` (cas)
`exp2` (typed)
`expandDenominator` (cas)
`expandDims` (typed)
`expandNumerator` (cas)
`expectation` (typed)
`expit` (typed)
`expmMultiply` (numeric)
`expmv` (numeric)
`exprHead` (typed)
`extendOperators` (scalar)
`extract` (typed)
`extractExtraMappings` (scalar)
`extrude` (pde)
`eye` (typed)
`fabs` (typed)
`faceBC` (pde)
`faceEdges` (pde)
`faceIC` (pde)
`faceLoad` (pde)
`faceNormal` (geometry)
`facesAttachedToEdges` (pde)
`factorialMomentGeneratingFunction` (typed)
`factorIntegerPower` (numbertheory)
`factorized` (numeric)
`farFieldBC` (pde)
`FARIMAProcess` (statistics)
`fcluster` (statistics)
`fclusterdata` (statistics)
`featureEdges` (geometry)
`feedback` (control)
`fegeometry` (pde)
`femodel` (pde)
`ff2n` (statistics)
`fft2` (signal)
`fft2dAsync` (typed)
`fftconvolve` (signal)
`fftfilt` (signal)
`fht` (signal)
`fhtoffset` (signal)
`fibermetric` (image)
`fiedler_companion` (numeric)
`fiedlerCompanion` (numeric)
`filter2` (signal)
`filternorm` (signal)
`filtic` (signal)
`filtord` (signal)
`FinancialBond` (finance)
`FinancialDerivative` (finance)
`find` (numeric)
`FindAstroEvent` (statistics)
`findBoundaryConditions` (pde)
`findCell` (pde)
`findCoefficients` (pde)
`findConstant` (typed)
`findEdge` (graph)
`findElements` (pde)
`findEquationalProof` (typed)
`findEulerianCycle` (graph)
`FindGeometricConjectures` (geometry)
`findHamiltonianCycle` (graph)
`FindHiddenMarkovStates` (statistics)
`findIndependentVertexSet` (graph)
`findInitialConditions` (pde)
`findList` (typed)
`findMinimum` (numeric)
`findNode` (graph)
`findNodes` (pde)
`findPermutation` (typed)
`FindPointProcessParameters` (statistics)
`FindProcessParameters` (statistics)
`findRootElementwise` (numeric)
`findShortestTour` (typed)
`findSubscripts` (typed)
`findUnits` (typed)
`findVertexCover` (graph)
`finiteAbelianGroupCount` (typed)
`finiteGroupCount` (typed)
`fir1` (signal)
`fir2` (signal)
`fircls` (signal)
`fircls1` (signal)
`firpm` (signal)
`firpmord` (signal)
`first` (typed)
`firstCase` (typed)
`firstPosition` (typed)
`firtype` (signal)
`firwin2` (signal)
`fischerGroupFi22` (typed)
`fischerGroupFi23` (typed)
`fischerGroupFi24Prime` (typed)
`fitacclife` (statistics)
`fitcox` (statistics)
`fitgmdist` (statistics)
`fitlm` (statistics)
`fitLocScale` (typed)
`fixedPointList` (numeric)
`fixedQuad` (numeric)
`flattenAt` (typed)
`flip` (typed)
`flipEdge` (graph)
`fliplr` (typed)
`flipud` (typed)
`floatPower` (typed)
`floorDivide` (typed)
`floorTo` (typed)
`FluidFlowPDEComponent` (pde)
`fmax` (typed)
`fmin` (typed)
`fminbnd` (numeric)
`fminCg` (numeric)
`fminCobyla` (numeric)
`fmincon` (numeric)
`fminLbfgsB` (numeric)
`fminNcg` (numeric)
`fminPowell` (numeric)
`fminsearch` (numeric)
`fminSlsqp` (numeric)
`fminTnc` (numeric)
`fminunc` (numeric)
`fmod` (typed)
`fn2fm` (numeric)
`fnbrk` (numeric)
`fnchg` (numeric)
`fncmb` (numeric)
`fnder` (numeric)
`fndir` (numeric)
`fnint` (numeric)
`fnjmp` (numeric)
`fnmin` (numeric)
`fnrfn` (numeric)
`fntlr` (numeric)
`fnval` (numeric)
`fnxtr` (numeric)
`fnzeros` (numeric)
`foldList` (typed)
`foldover` (statistics)
`fourierParameters` (signal)
`FoxH` (special)
`foxHReduce` (cas)
`fracfact` (statistics)
`fracfactgen` (statistics)
`fractalias` (statistics)
`fractfact` (statistics)
`FractionalBrownianMotionProcess` (statistics)
`fractionalFactorialDOE` (statistics)
`fractionalFactorialTypes` (statistics)
`FractionalGaussianNoiseProcess` (statistics)
`fractionalPart` (typed)
`fractresol` (statistics)
`fractruns` (statistics)
`franke` (numeric)
`freeBoundary` (geometry)
`freeQ` (typed)
`freqresp` (control)
`freqspace` (typed)
`freqz_sos` (signal)
`freqz2` (image)
`frexp` (typed)
`fromCharacterCode` (numbertheory)
`fromContinuedFraction` (numbertheory)
`fromDigits` (numbertheory)
`fromDMS` (typed)
`fromfunction` (typed)
`fromMlabLinkage` (statistics)
`fromPolarCoordinates` (typed)
`fromRomanNumeral` (numbertheory)
`fromSphericalCoordinates` (typed)
`frontToCsv` (scalar)
`frustumContainsPoint` (geometry)
`frustumFromMatrix` (geometry)
`frustumIntersectsAabb` (geometry)
`frustumIntersectsSphere` (geometry)
`fsamp2` (image)
`fseminf` (numeric)
`fspecial` (image)
`fspecial3` (image)
`fsst` (signal)
`ftrans2` (image)
`fullfact` (statistics)
`fullFactorialDOE` (statistics)
`fullLike` (typed)
`functionAnalytic` (cas)
`functionBijective` (cas)
`functionContinuous` (cas)
`functionConvexity` (cas)
`functionDiscontinuities` (cas)
`functionInjective` (typed)
`functionMeromorphic` (cas)
`functionSign` (typed)
`functionSingularities` (cas)
`functionSurjective` (cas)
`funmMultiplyKrylov` (numeric)
`fv` (finance)
`fvadj` (finance)
`fvc` (finance)
`fwht` (signal)
`fwind1` (image)
`fwind2` (image)
`fzero` (numeric)
`gabor` (image)
`GaborMatrix` (numeric)
`gagerr` (statistics)
`gallery` (numeric)
`GARCHProcess` (statistics)
`gather` (typed)
`gatherBy` (typed)
`gaussdesign` (signal)
`gaussianFilter` (image)
`gaussianFilter1d` (image)
`GaussianMatrix` (numeric)
`gcdExtended` (numbertheory)
`gcrotmk` (numeric)
`generateAsymmetricKeyPair` (numbertheory)
`generateConditions` (cas)
`generateMesh` (pde)
`generateSymmetricKey` (typed)
`GeometricBrownianMotionProcess` (statistics)
`GeometricScene` (geometry)
`geometryArea` (pde)
`geometryFromEdges` (pde)
`geometryFromMesh` (pde)
`geometryIntersect` (pde)
`geomspace` (typed)
`getExchangeRates` (typed)
`getRandomGeneratorState` (typed)
`getScalarBinaryOperator` (scalar)
`getScalarOperator` (scalar)
`getScalarUnaryOperator` (scalar)
`getUnitDef` (typed)
`getUnitSystem` (typed)
`getVariables` (typed)
`GibbsPointProcess` (statistics)
`globalClusteringCoefficient` (graph)
`golden` (numeric)
`GradientFilter` (signal)
`graph` (graph)
`graphAssortativity` (graph)
`graphDegree` (graph)
`graphDiameter` (graph)
`graphUnion` (graph)
`greater` (typed)
`greaterEqual` (typed)
`griddatan` (numeric)
`griddedInterpolant` (numeric)
`groupActionBase` (typed)
`groupBy` (typed)
`groupCentralizer` (typed)
`groupElementFromWord` (typed)
`groupElementPosition` (typed)
`groupElementQ` (typed)
`groupElements` (typed)
`groupElementToWord` (typed)
`groupGenerators` (typed)
`groupings` (typed)
`groupMultiplicationTable` (typed)
`groupOrbits` (typed)
`groupOrder` (typed)
`groupSetwiseStabilizer` (typed)
`groupStabilizer` (typed)
`groupStabilizerChain` (typed)
`gsvd` (numeric)
`gudermannian` (typed)
`guidedFilter` (numeric)
`GuidedFilter` (numeric)
`h2Norm` (control)
`HalfLine` (geometry)
`hammingDistance` (typed)
`haradaNortonGroupHN` (typed)
`HardcorePointProcess` (statistics)
`hasCycles` (graph)
`hasScalarBinaryOperator` (scalar)
`hasScalarUnaryOperator` (scalar)
`hasVariables` (typed)
`haversineFn` (typed)
`hazardFunction` (typed)
`hazardratio` (statistics)
`head` (typed)
`HeatTransferPDEComponent` (pde)
`heaviside` (typed)
`heldGroupHe` (typed)
`HelmholtzPDEComponent` (pde)
`HermitianMatrix` (numeric)
`HermitianMatrixQ` (numeric)
`Hexahedron` (geometry)
`hfft` (signal)
`hfft2` (signal)
`hfftn` (signal)
`hht` (signal)
`HiddenMarkovProcess` (statistics)
`highpass` (signal)
`higmanSimsGroupHS` (typed)
`hilbert` (signal)
`hinfNorm` (control)
`histeq` (image)
`hmmdecode` (statistics)
`hmmestimate` (statistics)
`hmmgenerate` (statistics)
`hmmtrain` (statistics)
`hmmviterbi` (statistics)
`hnswSearcher` (statistics)
`holes` (geometry)
`HolidayCalendar` (statistics)
`horner` (cas)
`hsplit` (typed)
`hstack` (typed)
`hull` (pde)
`HypergeometricU` (special)
`hypotElementwise` (typed)
`i0` (typed)
`iccdf` (typed)
`icceps` (signal)
`Icosahedron` (geometry)
`icpt` (signal)
`idctn` (signal)
`idht` (signal)
`idivide` (typed)
`idstn` (signal)
`ifft2` (signal)
`ifftn` (signal)
`ifht` (signal)
`ifsst` (signal)
`ifwht` (signal)
`ihfft` (signal)
`ihfft2` (signal)
`ihfftn` (signal)
`iirdesign` (signal)
`iirfilter` (signal)
`ilogccdf` (typed)
`ilogcdf` (typed)
`imabsdiff` (image)
`imadd` (image)
`imadjust` (image)
`imadjustn` (image)
`imageAdjust` (image)
`imagePeriodogram` (image)
`imageRotate` (image)
`imapplymatrix` (image)
`imbilatfilt` (image)
`imboxfilt` (image)
`imboxfilt3` (image)
`imcomplement` (image)
`imdiffuseest` (image)
`imdiffusefilt` (image)
`imdivide` (image)
`imfilter` (image)
`imflatfield` (image)
`imgaborfilt` (image)
`imgaussfilt` (image)
`imgaussfilt3` (image)
`imguidedfilter` (image)
`imhistmatch` (image)
`imhistmatchn` (image)
`imlincomb` (image)
`imlocalbrighten` (image)
`immultiply` (image)
`imnlmfilt` (image)
`imnoise` (image)
`impinvar` (signal)
`ImplicitRegion` (geometry)
`implies` (typed)
`importFactory` (support)
`importGeometry` (pde)
`impulse` (control)
`impz` (signal)
`impzlength` (signal)
`imreducehaze` (image)
`imsharpen` (image)
`imsubtract` (image)
`Inactive` (pde)
`incenter` (geometry)
`incidence` (graph)
`incidenceMatrix` (graph)
`IndefiniteMatrixQ` (numeric)
`inDegree` (graph)
`IndependentPhysicalQuantity` (typed)
`IndependentUnitDimension` (typed)
`indices` (typed)
`inEdges` (graph)
`inexactNumberQ` (typed)
`InfiniteLine` (geometry)
`InflationAdjust` (typed)
`InhomogeneousPoissonPointProcess` (statistics)
`InhomogeneousPoissonProcess` (statistics)
`initial` (control)
`initmesh` (pde)
`innerProduct` (numeric)
`inpolygon` (geometry)
`insert` (typed)
`insertArray` (typed)
`inShape` (geometry)
`integerExponent` (numbertheory)
`integerLength` (numbertheory)
`integerName` (numbertheory)
`integerPart` (typed)
`integerReverse` (numbertheory)
`integral2` (numeric)
`integral3` (numeric)
`integralBoxFilter` (image)
`integralBoxFilter3` (image)
`integralImage` (image)
`integralImage3` (image)
`integralInterpolant` (numeric)
`interp` (numeric)
`interp1` (numeric)
`interp1d` (numeric)
`interp2` (numeric)
`interp3` (numeric)
`interpft` (numeric)
`interpolateSolution` (pde)
`intersect1d` (typed)
`intersectingQ` (typed)
`intersectSet` (typed)
`intervalIntersection` (numeric)
`intervalMemberQ` (numeric)
`intervalUnion` (numeric)
`intfilt` (signal)
`intlut` (image)
`invBatched` (numeric)
`InverseBetaRegularized` (special)
`inverseCDF` (typed)
`InverseEllipticNomeQ` (typed)
`InverseGammaRegularized` (special)
`inverseGudermannian` (typed)
`inverseHaversine` (typed)
`inversePermutation` (typed)
`inverseSurvivalFunction` (typed)
`InverseWeierstrassP` (special)
`invpascal` (numeric)
`ipermute` (typed)
`ipmt` (finance)
`irfft2` (signal)
`irfftn` (signal)
`irr` (finance)
`isAccessorNode` (support)
`isAlgebraicNumber` (numbertheory)
`isallpass` (signal)
`isapprox` (typed)
`isAround` (typed)
`isArray` (support)
`isArrayNode` (support)
`isAssignmentNode` (support)
`isbanded` (numeric)
`isBigInt` (support)
`isBigNumber` (support)
`isBipartiteGraph` (graph)
`isBlockNode` (support)
`isBoolean` (support)
`isCenteredInterval` (numeric)
`isChain` (support)
`isclose` (typed)
`isClusterIsomorphic` (statistics)
`isCollection` (support)
`iscolumn` (typed)
`isCompleteGraph` (graph)
`iscomplex` (typed)
`isComplex` (support)
`iscomplexobj` (typed)
`isConditionalNode` (support)
`isConstantNode` (support)
`isCurrencyAmount` (typed)
`isDAG` (graph)
`isDate` (support)
`isDenseMatrix` (support)
`isdiag` (numeric)
`isDirectedGraph` (graph)
`isDistribution` (typed)
`isElementOf` (numbertheory)
`isempty` (typed)
`isf` (typed)
`isfir` (signal)
`isFraction` (support)
`isFunction` (support)
`isFunctionAssignmentNode` (support)
`isFunctionNode` (support)
`isGraphLike` (graph)
`isHamiltonianGraph` (graph)
`isHelp` (support)
`ishermitian` (numeric)
`ishole` (geometry)
`isin` (typed)
`isIndependentPhysicalQuantity` (typed)
`isIndependentUnitDimension` (typed)
`isIndex` (support)
`isIndexNode` (support)
`isinterior` (geometry)
`isInterior` (geometry)
`isInterval` (numeric)
`isLinearOperator` (numeric)
`islinphase` (signal)
`isLtiModel` (control)
`isMap` (support)
`isMatlabMatrix` (typed)
`ismatrix` (typed)
`isMatrix` (support)
`ismaxphase` (signal)
`ismember` (typed)
`ismembertol` (typed)
`isminphase` (signal)
`isMixedMagnitude` (typed)
`isMonotonic` (statistics)
`isMultigraph` (graph)
`isneginf` (typed)
`isNode` (support)
`isNothing` (typed)
`isNull` (support)
`isNumber` (support)
`isNumericArray` (typed)
`isObject` (support)
`isObjectNode` (support)
`isObjectWrappingMap` (support)
`isomorphism` (graph)
`isOperatorNode` (support)
`isotonicRegression` (numeric)
`isParenthesisNode` (support)
`isPartitionedMap` (support)
`isPlanarGraph` (graph)
`isposinf` (typed)
`isPrimitiveRoot` (numbertheory)
`isQuantityArray` (typed)
`isQuantityVariable` (typed)
`isRange` (support)
`isRangeNode` (support)
`isreal` (typed)
`isrealobj` (typed)
`isRegExp` (support)
`isRegionObject` (geometry)
`isRelationalNode` (support)
`isResultSet` (support)
`isrow` (typed)
`isscalar` (typed)
`issimplified` (geometry)
`issorted` (typed)
`issortedrows` (typed)
`issparse` (numeric)
`isSparseMatrix` (support)
`isSplice` (typed)
`isspmatrix` (numeric)
`isSptriangular` (numeric)
`isstable` (signal)
`isStrictInequality` (cas)
`isString` (support)
`isSymbolNode` (support)
`issymmetric` (numeric)
`isThreaded` (typed)
`istril` (numeric)
`istriu` (numeric)
`isUndefined` (support)
`isuniform` (typed)
`isUnit` (support)
`isUpTo` (typed)
`isValidDm` (statistics)
`isValidIm` (statistics)
`isValidLinkage` (statistics)
`isValidY` (statistics)
`isvector` (typed)
`isZeroExact` (typed)
`ItoProcess` (statistics)
`jaccard` (statistics)
`jacobiAM` (special)
`JacobiAmplitude` (special)
`jacobiCD` (special)
`jacobiCS` (special)
`jacobiDC` (special)
`jacobiDS` (special)
`jacobiNC` (special)
`jacobiND` (special)
`jacobiNS` (special)
`jacobiSC` (special)
`jacobiSD` (special)
`jacobiZeta` (special)
`jankoGroupJ1` (typed)
`jankoGroupJ2` (typed)
`jankoGroupJ3` (typed)
`jankoGroupJ4` (typed)
`jigglemesh` (pde)
`johnson` (graph)
`jordanDecomposition` (numeric)
`JordanDecomposition` (numeric)
`JordanMatrix` (numeric)
`juliaSetBoettcher` (numeric)
`juliaSetIterationCount` (numeric)
`juliaSetPoints` (numeric)
`kaiserord` (signal)
`kalmanEstimator` (control)
`KalmanFilter` (statistics)
`karyTree` (typed)
`kmeans2` (statistics)
`kmedoids` (statistics)
`knt2brk` (numeric)
`knt2mlt` (numeric)
`kroneckerDelta` (special)
`kummerU` (special)
`LaGuerre` (numeric)
`laguerreRoots` (numeric)
`lambda2nu` (typed)
`LaplacianFilter` (signal)
`last` (typed)
`latc2tf` (signal)
`latcfilt` (signal)
`ldexp` (typed)
`leaders` (statistics)
`leastSquaresNonlinear` (numeric)
`leavesList` (statistics)
`lebedevRule` (numeric)
`leftDivide` (typed)
`length` (typed)
`lengthWhile` (typed)
`less` (typed)
`lessEqual` (typed)
`leviCivita` (special)
`lexicographicSort` (typed)
`lexsort` (typed)
`lgmres` (numeric)
`lhs` (cas)
`lhsdesign` (statistics)
`lhsnorm` (statistics)
`likelihood` (typed)
`linearmixing` (numeric)
`lineSearch` (numeric)
`linhyptest` (statistics)
`linkage` (statistics)
`linspace` (typed)
`linterp` (numeric)
`list` (typed)
`listAppend` (typed)
`listDeleteElements` (typed)
`listInsert` (typed)
`listPartition` (typed)
`listSplit` (typed)
`ln0` (typed)
`lobpcg` (numeric)
`localcontrast` (image)
`locallapfilt` (image)
`localtonemap` (image)
`locationEquivalenceTest` (typed)
`log_ndtr` (typed)
`log_softmax` (typed)
`logaddexp` (typed)
`logaddexp2` (typed)
`logccdf` (typed)
`logcdf` (typed)
`logit` (typed)
`logLikelihood` (typed)
`logNdtr` (typed)
`LogNormal` (statistics)
`logpdf` (typed)
`logpmf` (typed)
`logpts` (typed)
`logsf` (typed)
`logSoftmax` (typed)
`logspace` (typed)
`LowerTriangularMatrix` (numeric)
`LowerTriangularMatrixQ` (numeric)
`lowpass` (signal)
`lp2bp` (signal)
`lp2bs` (signal)
`lp2hp` (signal)
`lp2lp` (signal)
`lqr` (control)
`lscov` (numeric)
`lsim` (control)
`lsiminfo` (control)
`lsmr` (numeric)
`lsoda` (numeric)
`lspline` (numeric)
`lsqcurvefit` (numeric)
`lsqlin` (numeric)
`lsqLinear` (numeric)
`lsqminnorm` (numeric)
`lsqnonlin` (numeric)
`lsqr` (numeric)
`lstsqFull` (numeric)
`lti` (control)
`ltiNorm` (control)
`lu_factor` (numeric)
`luFactor` (numeric)
`magic` (numeric)
`make_interp_spline` (numeric)
`makima` (numeric)
`mandelbrotSetBoettcher` (numeric)
`mandelbrotSetDistance` (numeric)
`mandelbrotSetIterationCount` (numeric)
`mandelbrotSetMemberQ` (numeric)
`mantissaExponent` (numbertheory)
`mapApply` (typed)
`mapAt` (typed)
`mapIndexed` (typed)
`MAProcess` (statistics)
`mapThread` (typed)
`margin` (control)
`MarkovProcessProperties` (statistics)
`mat3Inverse` (geometry)
`mat3Multiply` (geometry)
`mat3MulVec` (geometry)
`mat3ToQuat` (geometry)
`mat3Transpose` (geometry)
`mat4Compose` (geometry)
`mat4Decompose` (geometry)
`mat4Determinant` (geometry)
`mat4Invert` (geometry)
`mat4LookAt` (geometry)
`mat4Multiply` (geometry)
`mat4Orthographic` (geometry)
`mat4Perspective` (geometry)
`matchingDissimilarity` (typed)
`matchPairs` (graph)
`materialProperties` (pde)
`MaternPointProcess` (statistics)
`matmulBatched` (numeric)
`matrix_norm` (numeric)
`matrixNorm` (numeric)
`matrixTranspose` (typed)
`maxdists` (statistics)
`maxflat` (signal)
`maxhessiannorm` (image)
`maximum` (typed)
`maximumFilter` (image)
`maxinconsts` (statistics)
`maxRstat` (statistics)
`MeanAround` (typed)
`meanfailtime` (statistics)
`MeanShiftFilter` (signal)
`medfilt2` (image)
`medfilt3` (image)
`medianFilter` (image)
`medianLinkage` (statistics)
`meijerG` (special)
`MeijerG` (special)
`meijerGReduce` (cas)
`MergingFunction` (statistics)
`mersennePrimeExponent` (numbertheory)
`mersennePrimeExponentQ` (numbertheory)
`meshgrid` (typed)
`MeshRegion` (geometry)
`minerr` (numeric)
`minimizeResult` (numeric)
`minimum` (typed)
`minimumFilter` (image)
`MinimumTimeIncrement` (statistics)
`minors` (numeric)
`Minors` (numeric)
`mirr` (finance)
`mixedFractionParts` (typed)
`MixedMagnitude` (typed)
`mixedRadix` (numbertheory)
`mixtureDist` (typed)
`mixtureDOE` (statistics)
`mkpp` (numeric)
`modefilt` (image)
`modf` (typed)
`momentConvert` (typed)
`momentGeneratingFunction` (typed)
`money` (typed)
`montecarlo` (statistics)
`MonteCarloMethod` (typed)
`MortalityData` (finance)
`moveaxis` (typed)
`MovingMap` (statistics)
`mtaguchi` (statistics)
`multigrid` (numeric)
`multiplySides` (cas)
`nand` (typed)
`nanmean` (typed)
`nanmedian` (composite)
`nanstd` (typed)
`nanToNum` (typed)
`nanvariance` (typed)
`ndConvolve` (image)
`ndCorrelate` (image)
`ndgrid` (typed)
`ndims` (typed)
`nearestvertex` (geometry)
`NegativeDefiniteMatrixQ` (numeric)
`NegativeSemidefiniteMatrixQ` (numeric)
`neighbors` (graph)
`nest` (typed)
`nestList` (typed)
`NeumannValue` (pde)
`newknt` (numeric)
`newtonCotes` (numeric)
`newtonKrylov` (numeric)
`newUnitSystem` (typed)
`nExpectation` (typed)
`nextafter` (typed)
`nextFastLen` (signal)
`nextpow2` (signal)
`NeymanScottPointProcess` (statistics)
`nlfilter` (image)
`nnlf` (typed)
`nnz` (numeric)
`NoClosedFormError` (cas)
`nom` (finance)
`NondimensionalizationTransform` (typed)
`noneTrue` (typed)
`nonzero` (typed)
`nonzeros` (numeric)
`nor` (typed)
`norm1` (numeric)
`Normal` (statistics)
`NormalMatrixQ` (numeric)
`norme` (numeric)
`normest` (numeric)
`normi` (numeric)
`nper` (finance)
`nProbability` (typed)
`npv` (finance)
`nquad` (numeric)
`nsidedpoly` (geometry)
`nsum` (numeric)
`nu2lambda` (typed)
`nufft` (signal)
`nufftn` (signal)
`num` (typed)
`num2str` (typed)
`numberCompose` (numbertheory)
`numberDecompose` (numbertheory)
`numberDigit` (numbertheory)
`numberExpand` (numbertheory)
`numberFieldClassNumber` (numbertheory)
`numberFieldDiscriminant` (numbertheory)
`numberFieldFundamentalUnits` (numbertheory)
`numberFieldIntegralBasis` (numbertheory)
`numberFieldNormRepresentatives` (numbertheory)
`numberFieldRegulator` (numbertheory)
`numberFieldRootsOfUnity` (numbertheory)
`numberFieldSignature` (numbertheory)
`numboundaries` (geometry)
`numden` (cas)
`numEdges` (graph)
`numeratorDenominator` (typed)
`numericalOrder` (typed)
`numericalSort` (typed)
`numericArray` (typed)
`numNodes` (graph)
`numObsDm` (statistics)
`numObsLinkage` (statistics)
`numObsY` (statistics)
`numol` (pde)
`numRegions` (geometry)
`numsides` (geometry)
`numunique` (typed)
`oaconvolve` (signal)
`observabilityMatrix` (control)
`obsv` (control)
`oddQ` (numbertheory)
`ode` (numeric)
`ode113` (numeric)
`ode15i` (numeric)
`ode23t` (numeric)
`ode23tb` (numeric)
`ode78` (numeric)
`ode89` (numeric)
`odeDelay` (numeric)
`odeEvent` (numeric)
`odeint` (numeric)
`odeJacobian` (numeric)
`odeMassMatrix` (numeric)
`odeSensitivity` (numeric)
`odesolve` (numeric)
`odextend` (numeric)
`onenormest` (numeric)
`onesLike` (typed)
`optimalDOE` (statistics)
`optimalLeafOrdering` (statistics)
`OptimizeResult` (numeric)
`optknt` (numeric)
`ordeig` (numeric)
`ordering` (typed)
`ordfilt2` (image)
`ordqz` (numeric)
`ordschur` (numeric)
`OrnsteinUhlenbeckProcess` (statistics)
`OrthogonalMatrix` (numeric)
`OrthogonalMatrixQ` (numeric)
`otf2psf` (image)
`outDegree` (graph)
`outEdges` (graph)
`outer2d` (numeric)
`overlaps` (geometry)
`packbits` (typed)
`pad` (typed)
`padarray` (image)
`paddata` (typed)
`padecoef` (numeric)
`pagectranspose` (numeric)
`pageeig` (numeric)
`pageinv` (numeric)
`pagemldivide` (numeric)
`pagemrdivide` (numeric)
`pagenorm` (numeric)
`pagesvd` (numeric)
`pagetranspose` (numeric)
`parallelAxis` (geometry)
`parallelGlobalMinimize` (typed)
`parallelKendallTau` (typed)
`parallelTheilSen` (typed)
`parseEquationCsv` (scalar)
`partialFractionElements` (cas)
`partialFractions` (cas)
`partition` (typed)
`partitionArray` (typed)
`partitionsQ` (numbertheory)
`pcg` (numeric)
`PchipInterpolator` (numeric)
`pdeInterpolant` (pde)
`pdepe` (pde)
`pdesolve` (pde)
`pdeval` (pde)
`pdist` (statistics)
`PenttinenPointProcess` (statistics)
`perfectNumber` (numbertheory)
`PeriodicBoundaryCondition` (pde)
`permanent` (numeric)
`Permanent` (numeric)
`permutationCycles` (typed)
`PermutationMatrix` (numeric)
`PermutationMethod` (typed)
`permute` (typed)
`permuteArray` (typed)
`permuteDims` (typed)
`permuteList` (typed)
`phasedelay` (signal)
`phasez` (signal)
`piecewiseExpand` (typed)
`PivotToColumns` (statistics)
`place` (control)
`place_poles` (control)
`placePoles` (control)
`plackettburman` (statistics)
`planarAngle` (typed)
`planerot` (numeric)
`pmf` (typed)
`pmt` (finance)
`pointDensity` (typed)
`pointInRingsStatus` (geometry)
`pointLocation` (geometry)
`pointOnSegment2D` (geometry)
`PointProcessEstimator` (statistics)
`PointProcessFitTest` (statistics)
`PointProcessParameterAssumptions` (statistics)
`PointProcessParameterQ` (statistics)
`pointToSegmentDist2D` (geometry)
`PoissonPointProcess` (statistics)
`PoissonProcess` (statistics)
`pol2cart` (typed)
`pol2xy` (typed)
`pole` (control)
`poly` (typed)
`polybuffer` (geometry)
`polycompanion` (typed)
`polydiv` (typed)
`polyeig` (typed)
`polyfit` (typed)
`polyfromroots` (typed)
`Polygon` (geometry)
`polygonalNumber` (numbertheory)
`polygonAngle` (typed)
`polygrid2d` (typed)
`polygrid3d` (typed)
`Polyhedron` (geometry)
`polyhedronAngle` (typed)
`polyint` (typed)
`polyIntersect` (geometry)
`polyline` (typed)
`polymulx` (typed)
`polynomialExpressionQ` (cas)
`polypow` (typed)
`polyroots` (typed)
`polyRotate` (geometry)
`polyscale` (signal)
`polyScale` (geometry)
`polyshape` (geometry)
`polystab` (signal)
`polysub` (typed)
`polySubtract` (geometry)
`polytrim` (typed)
`polyUnion` (geometry)
`polyval2d` (typed)
`polyval3d` (typed)
`polyvalfromroots` (typed)
`polyvalm` (typed)
`polyvalnd` (typed)
`polyvander` (typed)
`polyvander2d` (typed)
`polyvander3d` (typed)
`polyXor` (geometry)
`position` (typed)
`positionIndex` (typed)
`positionLargest` (typed)
`positionSmallest` (typed)
`PositiveDefiniteMatrixQ` (numeric)
`PositiveSemidefiniteMatrixQ` (numeric)
`possibleZeroQ` (typed)
`pow2` (signal)
`powerRange` (typed)
`PowerSpectralDensity` (statistics)
`ppmak` (numeric)
`ppmt` (finance)
`ppval` (numeric)
`precision` (typed)
`predecessors` (graph)
`prepareUnitAxis` (typed)
`prepend` (typed)
`prependTo` (typed)
`prevFastLen` (signal)
`primes` (numbertheory)
`PrimeZetaP` (special)
`privateKey` (numbertheory)
`probability` (typed)
`ProcessParameterAssumptions` (statistics)
`ProcessParameterQ` (statistics)
`psf2otf` (image)
`pspectrum` (signal)
`pspline` (numeric)
`publicKey` (numbertheory)
`pv` (finance)
`pyVq` (statistics)
`qmcQuad` (numeric)
`qmr` (numeric)
`qr_delete` (numeric)
`qr_insert` (numeric)
`qr_update` (numeric)
`qrdelete` (numeric)
`qrDelete` (numeric)
`qrinsert` (numeric)
`qrInsert` (numeric)
`qrupdate` (numeric)
`qrUpdate` (numeric)
`quad2d` (numeric)
`quadgk` (numeric)
`quadVec` (numeric)
`Quantity` (typed)
`QuantityArray` (typed)
`QuantityMagnitude` (typed)
`QuantityUnit` (typed)
`QuantityVariable` (typed)
`QuantityVariableCanonicalUnit` (typed)
`QuantityVariableDimensions` (typed)
`QuantityVariableIdentifier` (typed)
`QuantityVariablePhysicalQuantity` (typed)
`quatConjugate` (geometry)
`quatIntegrate` (geometry)
`quatMultiply` (geometry)
`quatNormalize` (geometry)
`quatRotate` (geometry)
`QueueingNetworkProcess` (statistics)
`QueueingProcess` (statistics)
`QueueProperties` (statistics)
`quickscreen` (statistics)
`quotientRemainder` (numbertheory)
`ramanujanTau` (numbertheory)
`ramanujanTauL` (numbertheory)
`ramanujanTauTheta` (numbertheory)
`ramanujanTauZ` (numbertheory)
`rand` (statistics)
`randi` (statistics)
`randn` (statistics)
`randomComplex` (statistics)
`RandomFunction` (statistics)
`randomGeneratorState` (statistics)
`randomGraph` (graph)
`randomInstance` (statistics)
`randomize` (statistics)
`randomizeRunOrder` (statistics)
`randomPermutation` (statistics)
`RandomPoint` (geometry)
`RandomPointConfiguration` (geometry)
`randomPrime` (numbertheory)
`randomSeeding` (statistics)
`randomStateDraw` (typed)
`randomVariate` (statistics)
`RandomWalkProcess` (statistics)
`randomWord` (statistics)
`randperm` (statistics)
`rangefilt` (image)
`rarerProbability` (typed)
`rat` (numbertheory)
`rationalApproximation` (numbertheory)
`rationalExpressionQ` (cas)
`ratios` (typed)
`rats` (numbertheory)
`ravel` (typed)
`rceps` (signal)
`rcond` (numeric)
`rcosdesign` (signal)
`readList` (typed)
`realAbs` (typed)
`realDigits` (numbertheory)
`realExponent` (typed)
`realIfClose` (typed)
`reallog` (typed)
`realpow` (typed)
`realSign` (typed)
`realsqrt` (typed)
`realValuedNumberQ` (typed)
`reap` (typed)
`reciprocal` (typed)
`reconstructPath` (graph)
`RectBivariateSpline` (numeric)
`rectint` (geometry)
`reducePDEModel` (pde)
`refine` (cas)
`ReflectionMatrix` (numeric)
`Region` (geometry)
`RegionDifference` (geometry)
`RegionDimension` (geometry)
`regionFunction` (cas)
`RegionUnion` (geometry)
`RegularlySampledQ` (statistics)
`RegularPolygon` (geometry)
`ReIm` (typed)
`relax` (numeric)
`rem` (typed)
`removeUnit` (typed)
`removeUnitSystem` (typed)
`RenameColumns` (statistics)
`RenewalProcess` (statistics)
`reorderNodes` (graph)
`repeat` (typed)
`repelem` (typed)
`replacePart` (typed)
`repmat` (typed)
`ResamplingMethod` (statistics)
`resetExchangeRates` (typed)
`Residual` (statistics)
`residuez` (signal)
`resizeArray` (typed)
`responseSurfaceDOE` (statistics)
`reverse` (typed)
`reverseSort` (typed)
`reverseSortBy` (typed)
`rewrite` (typed)
`rfft2` (signal)
`rfftn` (signal)
`rhs` (cas)
`riddersDerivative` (numeric)
`riemannR` (numbertheory)
`riffle` (typed)
`ringCentroid` (geometry)
`ringPerimeter` (geometry)
`rint` (typed)
`ripleyK` (typed)
`rkfixed` (numeric)
`rmboundary` (geometry)
`rmEdge` (graph)
`rmholes` (geometry)
`rmNode` (graph)
`rmslivers` (geometry)
`rogerstanimoto` (statistics)
`roifilt2` (image)
`roll` (typed)
`rollaxis` (typed)
`rollPitchYawMatrix` (typed)
`romanNumeral` (numbertheory)
`romb` (numeric)
`Root` (special)
`rootOfUnityQ` (numbertheory)
`rootResult` (numeric)
`RootResults` (numeric)
`roots` (typed)
`rootScalar` (numeric)
`rosen` (numeric)
`rosenDer` (numeric)
`rosenHess` (numeric)
`rosenHessProd` (numeric)
`rosser` (numeric)
`rot90` (typed)
`rotateTensor` (geometry)
`roundOptions` (typed)
`roundSignificant` (typed)
`roundTo` (typed)
`rowexch` (statistics)
`rpmak` (numeric)
`rscvn` (numeric)
`rsf2csf` (numeric)
`rsmak` (numeric)
`RSolve` (cas)
`rsort` (typed)
`rudinShapiro` (numbertheory)
`russellrao` (statistics)
`rvContinuous` (typed)
`rvDiscrete` (typed)
`rvHistogram` (typed)
`SARIMAProcess` (statistics)
`SARMAProcess` (statistics)
`SASTriangle` (geometry)
`satisfiableQ` (typed)
`scalarToEquationString` (scalar)
`scaleFilterSections` (signal)
`ScalingMatrix` (numeric)
`ScalingTransform` (geometry)
`scan` (typed)
`scatteredInterpolant` (numeric)
`search` (typed)
`searchsorted` (typed)
`secd` (typed)
`select` (typed)
`selectFirst` (typed)
`separateUnits` (typed)
`sequenceReplace` (typed)
`sequenceSplit` (typed)
`seriesConnect` (control)
`setAccuracy` (typed)
`setAnnotationValue` (graph)
`setdiff` (typed)
`setEdgeCapacity` (graph)
`setExchangeRates` (typed)
`setInitialConditions` (pde)
`setPrecision` (typed)
`setRandomGeneratorState` (typed)
`setUnitSystem` (typed)
`setupRadiation` (pde)
`setxor` (typed)
`seuclidean` (statistics)
`sf` (typed)
`ShearingMatrix` (numeric)
`ShenCastanMatrix` (numeric)
`shiftdim` (typed)
`shiftRegisterSequence` (numbertheory)
`shortCircuitOr` (typed)
`shortestPathTree` (graph)
`signature` (typed)
`signbit` (typed)
`SignedRegionDistance` (geometry)
`signedRingArea` (geometry)
`signIm` (typed)
`Simplex` (geometry)
`simplifyFraction` (cas)
`simplifyGraph` (graph)
`simpsonSamples` (numeric)
`sind` (typed)
`single` (statistics)
`sinpi` (typed)
`smooth` (numeric)
`smoothKernelDistribution` (typed)
`sobel` (image)
`sokalsneath` (statistics)
`solidAngle` (typed)
`solveBatched` (numeric)
`solveBoxLcp` (numeric)
`solveFEModel` (pde)
`solveIvp` (numeric)
`solvepde` (pde)
`solvepdeeig` (pde)
`sortArray` (typed)
`sortboundaries` (geometry)
`sortregions` (geometry)
`sortrows` (typed)
`sos2ss` (signal)
`sos2zp` (signal)
`sosfiltfilt` (signal)
`sow` (typed)
`spacing` (typed)
`spalloc` (numeric)
`spap2` (numeric)
`spapi` (numeric)
`spaps` (numeric)
`sparseBlockDiag` (numeric)
`sparseBmat` (numeric)
`sparseConnectedComponents` (numeric)
`sparseExpm` (numeric)
`sparseEye` (numeric)
`sparseFind` (numeric)
`sparseHstack` (numeric)
`sparseInv` (numeric)
`sparseKron` (numeric)
`sparseKronsum` (numeric)
`sparseMatrixPower` (numeric)
`sparseVstack` (numeric)
`spatialRandomnessTest` (typed)
`spaugment` (numeric)
`spbandwidth` (numeric)
`spcrv` (numeric)
`spdiags` (numeric)
`specifyCoefficients` (pde)
`spence` (typed)
`spfun` (numeric)
`sph2cart` (typed)
`sph2xyz` (typed)
`spherePoints` (numeric)
`SpherePoints` (numeric)
`spilu` (numeric)
`splev` (numeric)
`splice` (typed)
`spline` (numeric)
`split` (typed)
`splitArray` (typed)
`splitBy` (typed)
`splrep` (numeric)
`splu` (numeric)
`spmak` (numeric)
`spnorm` (numeric)
`spones` (numeric)
`sprand` (numeric)
`sprandn` (numeric)
`sprandsym` (numeric)
`sprank` (numeric)
`spsolve` (numeric)
`spsolveTriangular` (numeric)
`sqeuclidean` (statistics)
`squareform` (statistics)
`SquareMatrixQ` (numeric)
`squaresR` (numbertheory)
`squeezeAxis` (typed)
`ss` (control)
`ss2sos` (signal)
`ss2zp` (signal)
`ss2zpk` (control)
`ssinint` (typed)
`stack` (typed)
`stateFeedbackGains` (control)
`stateResponse` (control)
`stdfilt` (image)
`stepinfo` (control)
`stepz` (signal)
`stftmag2sig` (signal)
`StieltjesGamma` (special)
`stmak` (numeric)
`str2num` (typed)
`str2vec` (typed)
`StratonovichProcess` (statistics)
`StraussHardcorePointProcess` (statistics)
`StraussPointProcess` (statistics)
`strConcat` (typed)
`stretchlim` (image)
`strictInequalities` (cas)
`strlen` (typed)
`strSearch` (typed)
`subdivide` (typed)
`subexpr` (cas)
`subgraph` (graph)
`subsequences` (typed)
`subsetMap` (typed)
`substitutionSystem` (typed)
`substr` (typed)
`subtractSides` (cas)
`successors` (graph)
`surfaceArea` (geometry)
`surfaceToSurfaceSettings` (pde)
`survival` (statistics)
`survivalFunction` (typed)
`survivalModelFit` (typed)
`svdappend` (numeric)
`svdBatched` (numeric)
`svdsketch` (numeric)
`svdvals` (numeric)
`swapaxes` (typed)
`swapbytes` (typed)
`symamd` (numeric)
`symbfact` (numeric)
`symbolicUnits` (typed)
`SymmetricMatrix` (numeric)
`SymmetricMatrixQ` (numeric)
`symmlq` (numeric)
`sympy2jax` (scalar)
`sympy2torch` (scalar)
`symrcm` (numeric)
`systemsModelFeedbackConnect` (control)
`systemsModelSeriesConnect` (control)
`taguchi` (statistics)
`taguchiDOE` (statistics)
`taguchiTypes` (statistics)
`tail` (typed)
`takeDrop` (typed)
`takeList` (typed)
`takeWhile` (typed)
`tand` (typed)
`TargetUnits` (typed)
`tautologyQ` (typed)
`TelegraphProcess` (statistics)
`tf` (control)
`tf2latc` (signal)
`tf2sos` (signal)
`tfqmr` (numeric)
`ThomasPointProcess` (statistics)
`thread` (typed)
`threaded` (typed)
`threshold` (image)
`thueMorse` (numbertheory)
`tile` (typed)
`timeConstraint` (cas)
`TimeObservationWindow` (statistics)
`TimeSeriesAggregate` (statistics)
`TimeSeriesEvents` (statistics)
`TimeSeriesInsert` (statistics)
`TimeSeriesInvertibility` (statistics)
`TimeValue` (finance)
`tobsr` (numeric)
`toCharacterCode` (numbertheory)
`tocoo` (numeric)
`tocsc` (numeric)
`tocsr` (numeric)
`todia` (numeric)
`todok` (numeric)
`toJaxSource` (scalar)
`toJsSource` (scalar)
`tolil` (numeric)
`toMlabLinkage` (statistics)
`toms748` (numeric)
`toOnnxGraph` (scalar)
`toPolarCoordinates` (typed)
`toSI` (typed)
`toSphericalCoordinates` (typed)
`toSympySource` (scalar)
`TotalVariationFilter` (signal)
`toTensorFlowGraph` (scalar)
`toTorchSource` (scalar)
`toTree` (statistics)
`toUnitSystem` (typed)
`tpaps` (numeric)
`traceOffset` (numeric)
`trainClassifier` (typed)
`transClosure` (graph)
`transformationFunctions` (cas)
`transformedDist` (typed)
`TransformedProcess` (statistics)
`TransformedRegion` (geometry)
`translate` (geometry)
`TranslationTransform` (geometry)
`transReduction` (graph)
`trapezoid` (numeric)
`tri` (typed)
`Triangle` (geometry)
`triangleConstruct` (typed)
`triangulation` (geometry)
`triangulationIsConnected` (geometry)
`trigFactor` (typed)
`trimdata` (typed)
`trimZeros` (typed)
`trunc` (typed)
`truncatedDist` (typed)
`truncTo` (typed)
`tsearchn` (geometry)
`turningdist` (geometry)
`Ucheb` (typed)
`Uniform` (statistics)
`uniformFilter` (image)
`union` (typed)
`union1d` (typed)
`unique` (typed)
`uniqueAll` (typed)
`uniqueCounts` (typed)
`uniqueInverse` (typed)
`uniquetol` (typed)
`uniqueValues` (typed)
`UnitaryMatrix` (typed)
`UnitaryMatrixQ` (typed)
`unitInfo` (typed)
`unitize` (typed)
`unitSystems` (typed)
`unmesh` (numeric)
`unmkpp` (numeric)
`unpackbits` (typed)
`unstack` (typed)
`UpperTriangularMatrix` (numeric)
`UpperTriangularMatrixQ` (numeric)
`upTo` (typed)
`value` (typed)
`vec2Add` (geometry)
`vec2Dot` (geometry)
`vec2Length` (geometry)
`vec2Normalize` (geometry)
`vec2Scale` (geometry)
`vec2ScaleAndAdd` (geometry)
`vec2str` (typed)
`vec2Sub` (geometry)
`vec3Add` (geometry)
`vec3Cross` (geometry)
`vec3Dot` (geometry)
`vec3Length` (geometry)
`vec3Normalize` (geometry)
`vec3Scale` (geometry)
`vec3ScaleAndAdd` (geometry)
`vec3Sub` (geometry)
`vecnorm` (numeric)
`vector_norm` (numeric)
`vectorAngle` (typed)
`vectorNorm` (numeric)
`VectorQ` (numeric)
`verifyDigitalSignature` (numbertheory)
`vertcat` (typed)
`vertexAttachments` (geometry)
`vertexBC` (pde)
`vertexDegree` (graph)
`vertexIC` (pde)
`vertexLoad` (pde)
`vertexNormal` (geometry)
`vmd` (signal)
`voronoin` (geometry)
`vq` (statistics)
`vsplit` (typed)
`vstack` (typed)
`ward` (statistics)
`Weibull` (statistics)
`WeierstrassP` (special)
`weighted` (statistics)
`where` (typed)
`whiten` (statistics)
`whittakerM` (special)
`whittakerW` (special)
`wiener2` (image)
`WienerProcess` (statistics)
`wilkinson` (numeric)
`withAssumptions` (cas)
`withLocScale` (typed)
`wolframRange` (typed)
`wrightOmega` (special)
`wvd` (signal)
`xcorr2` (signal)
`xlog1py` (typed)
`xlogy` (typed)
`xspectrogram` (signal)
`xwvd` (signal)
`xy2pol` (typed)
`xyz2cyl` (typed)
`xyz2sph` (typed)
`yule` (statistics)
`yulewalk` (signal)
`zero` (control)
`zerosLike` (typed)
`ZetaZero` (special)
`zpk` (control)
`zpk2ss` (control)

### Constants & values (172)

`$Assumptions`
`$UnitSystem`
`Algebraics`
`ARRAY_WORKER_THRESHOLD`
`atomicMass`
`atto`
`avogadro`
`barrel`
`bbl`
`blob`
`bohrMagneton`
`bohrRadius`
`boltzmann`
`Booleans`
`Btu_th`
`BUILTIN_UNIT_SYSTEMS`
`calorie_IT`
`carat`
`CAS_BATCH_THRESHOLD`
`CATALAN`
`catalanConstant`
`centi`
`CENTRALITY_WORKER_THRESHOLD`
`classicalElectronRadius`
`complexInfinity`
`conductanceQuantum`
`coulomb`
`coulombConstant`
`cryptographicEllipticCurveNames`
`CURRENCY_DIMENSION`
`CURRENCY_META`
`deci`
`DEFAULT_BINARY_OPERATORS`
`DEFAULT_MUTATION_WEIGHTS`
`DEFAULT_UNARY_OPERATORS`
`degreeRad`
`deka`
`deuteronMass`
`DIST_WORKER_THRESHOLD`
`EARTH_RADIUS_KM`
`efimovFactor`
`electricConstant`
`electronMass`
`elementaryCharge`
`eulergamma`
`eulerGamma`
`EVALUATE_SCOPE_OMIT`
`exa`
`exbi`
`faraday`
`femto`
`fermi`
`fermiCoupling`
`fineStructure`
`firstRadiation`
`fluid_ounce_imp`
`gallon_imp`
`gasConstant`
`GAUSS_WORKER_THRESHOLD`
`GaussianIntegers`
`gibi`
`giga`
`GL4_A`
`GL4_B`
`GL4_C`
`glaisher`
`goldenAngle`
`GPU_ELEMENTWISE_OPS`
`GPU_MIN_ELEMENTS`
`GPU_REDUCE_OPS`
`gravitationConstant`
`gravity`
`hartreeEnergy`
`hecto`
`indeterminate`
`Integers`
`inverseConductanceQuantum`
`josephson`
`khinchin`
`kibi`
`kilo`
`klitzing`
`loschmidt`
`mach`
`machineEpsilon`
`machinePrecision`
`magneticConstant`
`magneticFluxQuantum`
`MASS_PROPERTY_SHAPES`
`maxExtraPrecision`
`maxMachineNumber`
`maxNumber`
`maxPrecision`
`mebi`
`mega`
`micro`
`micron`
`milli`
`minMachineNumber`
`minNumber`
`minPrecision`
`mmHg`
`molarMass`
`molarMassC12`
`molarPlanckConstant`
`molarVolume`
`MUTATE_CONSTANT_NEGATE_PROBABILITY`
`nano`
`nautical_mile`
`NegativeIntegers`
`NegativeRationals`
`NegativeReals`
`neutronMass`
`nodeOperations`
`NonNegativeIntegers`
`NonNegativeRationals`
`NonNegativeReals`
`NonPositiveIntegers`
`NonPositiveRationals`
`NonPositiveReals`
`nothing`
`nuclearMagneton`
`pebi`
`peta`
`physical_constants`
`pico`
`planckCharge`
`planckConstant`
`planckLength`
`planckMass`
`planckTemperature`
`planckTime`
`PositiveIntegers`
`PositiveRationals`
`PositiveReals`
`protonMass`
`quantumOfCirculation`
`quecto`
`quetta`
`Rationals`
`reducedPlanckConstant`
`ronna`
`ronto`
`rydberg`
`sackurTetrode`
`scalar`
`scipyConstants`
`secondRadiation`
`simplifyUtil`
`slug`
`spectralRadiance`
`speedOfLight`
`stefanBoltzmann`
`survey_foot`
`survey_mile`
`tebi`
`tera`
`thomsonCrossSection`
`ton_TNT`
`troy_ounce`
`troy_pound`
`undefinedValue`
`vacuumImpedance`
`WASM_INTERP_THRESHOLD`
`weakMixingAngle`
`wienDisplacement`
`yobi`
`yocto`
`yotta`
`zebi`
`zepto`
`zetta`

### Classes & types (111)

`AAA`
`AcceleratedLifeModel`
`AlphaShape`
`ArgumentsError`
`BarycentricInterpolator`
`BezierSurface`
`BFGS`
`BitGenerator`
`BivariateSpline`
`BoundaryMeshRegion`
`BPoly`
`BroydenFirst`
`BSpline`
`BSplineSurface`
`BsrMatrix`
`CensoredData`
`CenteredInterval`
`Chain`
`ClassifierFunction`
`CloughTocher2DInterpolator`
`ClusterNode`
`ConvexHull`
`CooMatrix`
`Covariance`
`CoxModel`
`CscMatrix`
`CsrMatrix`
`Delaunay`
`DelaunayTriangulation`
`DenseOutput`
`DiaMatrix`
`DigitalFilter`
`DisjointSet`
`DokMatrix`
`EigenResults`
`ExhaustiveSearcher`
`FEMesh`
`FEModel`
`FibonacciHeap`
`Generator`
`Graph`
`Halton`
`Help`
`HermiteDenseOutput`
`HessianUpdateStrategy`
`HnswSearcher`
`ImmutableDenseMatrix`
`IntegralInterpolant`
`Interval`
`InverseJacobian`
`IvpSolution`
`KDTree`
`KrylovJacobian`
`LaplacianNd`
`LatinHypercube`
`LbfgsInvHessProduct`
`LilMatrix`
`LinearModel`
`LinearNDInterpolator`
`LinearOperator`
`MatrixDecomposition`
`MatrixIndex`
`MRG32k3a`
`MT19937`
`MultinomialQMC`
`MultitargetSymbolicRegressor`
`MultivariateNormalQMC`
`ODEResults`
`OdeSolution`
`OdeSolver`
`Parser`
`PCG64`
`PCG64DXSM`
`PDEGeometry`
`PDEInterpolant`
`PDEModel`
`Philox`
`PoissonDisk`
`Poly1d`
`PolynomialDenseOutput`
`Polyshape`
`PPoly`
`QMCEngine`
`RandStream`
`ReducedStructuralModel`
`ReducedThermalModel`
`RegularGridInterpolator`
`RepeatedMeasuresModel`
`RigidTransform`
`Rotation`
`SeedSequence`
`SFC64`
`Sobol`
`Spa`
`SR1`
`StateSpaceModel`
`StationaryResults`
`StructuredLoggerSpec`
`SuperLU`
`SymbolicMatrix`
`SymbolicRegressor`
`SymExpr`
`SymFunction`
`TensorBoardLoggerSpec`
`TimeDependentResults`
`TransferFunctionModel`
`Triangulation`
`UnivariateSpline`
`Voronoi`
`ZerosPolesGain`
`ZerosPolesGainModel`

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
