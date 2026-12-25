# dStabilityConditions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/dynamical-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/dynamical-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
dStabilityConditions(f: ((x: number) => number) | ((x: number[]) => number[]), fixedPoint: number | readonly number[], options: { tol?: number; jacobian?: (x: number[]) => number[][] } = {}): DiscreteStabilityResult
```

**See Also:** [`dFixedPoints`](dFixedPoints.md) · [`fixedPointList`](../f-1/fixedPointList.md) · [`juliaSetBoettcher`](../j-k/juliaSetBoettcher.md) · [`juliaSetIterationCount`](../j-k/juliaSetIterationCount.md) · [`juliaSetPoints`](../j-k/juliaSetPoints.md) · [`mandelbrotSetBoettcher`](../m/mandelbrotSetBoettcher.md) · [`mandelbrotSetDistance`](../m/mandelbrotSetDistance.md) · [`mandelbrotSetIterationCount`](../m/mandelbrotSetIterationCount.md)
<!-- END GENERATED -->

Linear stability of fixed points of a discrete map (Mathematica `DStabilityConditions`).

## Details

- `dStabilityConditions(f, x*)` builds the Jacobian `J = Df(x*)` — Ridders' differentiation in 1-D, central differences in d-D — and reads its eigenvalues.
- The result `{ point, residualNorm, jacobian, eigenvalues, spectralRadius, stable, classification, maxLyapunovExponent }` classifies the point: `'asymptotically-stable'` when the spectral radius `rho < 1`, `'unstable'` when `rho > 1`, `'non-hyperbolic'` when `|rho - 1| <= tol`, and the largest Lyapunov exponent is `log(rho)`.
- `options.tol` tunes the `'non-hyperbolic'` band, and `options.jacobian` substitutes an analytic Jacobian.

## Examples

### Basic Examples

A contraction `f(x) = x/2` has a stable fixed point:

```ts
dStabilityConditions((x) => x / 2, 0).classification; // => 'asymptotically-stable'
```

The larger fixed point of `f(x) = 1 - x^2` has radius above 1:

```ts
dStabilityConditions((x) => 1 - x * x, 0.6180339887498948).spectralRadius; // => 1.2360679774995285
```

## See Also

[`dFixedPoints`](dFixedPoints.md) finds the points this classifies.
