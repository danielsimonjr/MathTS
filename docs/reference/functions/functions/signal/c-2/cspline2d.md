# cspline2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/spline-filters/bspline-coefficients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/spline-filters/bspline-coefficients.ts)

**Surfaces:** functions export

**Usage**

```ts
cspline2d(signal: SplineImage, lamb?: number, precision?: number): number[][]
```

**See Also:** [`cspline1d`](cspline1d.md) · [`cspline1dEval`](cspline1dEval.md) · [`gaussSpline`](../g-h/gaussSpline.md) · [`qspline1d`](../q/qspline1d.md) · [`qspline1dEval`](../q/qspline1dEval.md) · [`qspline2d`](../q/qspline2d.md) · [`smoothingSplineFilter`](../s-1/smoothingSplineFilter.md)
<!-- END GENERATED -->

Cubic B-spline coefficients of an image.

## Details

- `cspline2d(signal, lamb?, precision?)` separates the 2-D cubic spline into one recursion per dimension, matching `scipy.signal.cspline2d`.
- The precision of the boundary solution truncates the iterations (`-1` is the default).

## Examples

### Basic Examples

```ts
cspline2d([
  [0, 1, 0],
  [0, 1, 0],
  [0, 1, 0],
]).length; // => 3
```

## See Also

[`cspline1d`](cspline1d.md) is the one-dimensional form.
