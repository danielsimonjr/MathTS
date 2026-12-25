# gaussSpline

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spline-filters/bspline-coefficients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spline-filters/bspline-coefficients.ts)

**Surfaces:** functions export

**Usage**

```ts
gaussSpline(x: number, n: number): number
gaussSpline(x: SignalInput, n: number): number[]
gaussSpline(x: number | SignalInput, n: number): number | number[]
```

**See Also:** [`cspline1d`](../c-2/cspline1d.md) · [`cspline1dEval`](../c-2/cspline1dEval.md) · [`cspline2d`](../c-2/cspline2d.md) · [`qspline1d`](../q/qspline1d.md) · [`qspline1dEval`](../q/qspline1dEval.md) · [`qspline2d`](../q/qspline2d.md) · [`smoothingSplineFilter`](../s-1/smoothingSplineFilter.md)
<!-- END GENERATED -->

Gaussian approximation of the B-spline basis.

## Details

- `gaussSpline(x, n)` approximates the order-`n` B-spline basis function with the Gaussian `exp(-x²) / sqrt(2 (n + 1) π)` at each point, matching `scipy.signal.gauss_spline`.
- A number or a vector of points works.

## Examples

### Basic Examples

```ts
gaussSpline(0, 4); // => 0.6180387232371034
```

## See Also

[`cspline1d`](../c-2/cspline1d.md) computes the cubic spline coefficients exactly.
