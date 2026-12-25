# qspline1d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spline-filters/bspline-coefficients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spline-filters/bspline-coefficients.ts)

**Surfaces:** functions export

**Usage**

```ts
qspline1d(signal: SignalInput, lamb = 0): number[]
```

**See Also:** [`cspline1d`](../c-2/cspline1d.md) · [`cspline1dEval`](../c-2/cspline1dEval.md) · [`cspline2d`](../c-2/cspline2d.md) · [`gaussSpline`](../g-h/gaussSpline.md) · [`qspline1dEval`](qspline1dEval.md) · [`qspline2d`](qspline2d.md) · [`smoothingSplineFilter`](../s-1/smoothingSplineFilter.md)
<!-- END GENERATED -->

Quadratic B-spline coefficients of equidistant samples.

## Details

- `qspline1d(signal, lamb?)` computes the spline coefficients of the quadratic B-spline through the mirrored samples, matching `scipy.signal.qspline1d`.
- `lamb > 0` smooths the samples.

## Examples

### Basic Examples

```ts
qspline1d([1, 2, 3, 2, 1]); // => [0.8620424207195075, 1.965521795727233, 3.3448268049170826, 1.9655173747702521, 0.8620689464613919]
```

## See Also

[`cspline1d`](../c-2/cspline1d.md) is the cubic version, and [`qspline1dEval`](qspline1dEval.md) evaluates these coefficients.
