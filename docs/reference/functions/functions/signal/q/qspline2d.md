# qspline2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spline-filters/bspline-coefficients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spline-filters/bspline-coefficients.ts)

**Surfaces:** functions export

**Usage**

```ts
qspline2d(signal: SplineImage, lamb = 0, precision = -1): number[][]
```

**See Also:** [`cspline1d`](../c-2/cspline1d.md) · [`cspline1dEval`](../c-2/cspline1dEval.md) · [`cspline2d`](../c-2/cspline2d.md) · [`gaussSpline`](../g-h/gaussSpline.md) · [`qspline1d`](qspline1d.md) · [`qspline1dEval`](qspline1dEval.md) · [`smoothingSplineFilter`](../s-1/smoothingSplineFilter.md)
<!-- END GENERATED -->

Quadratic B-spline coefficients of an image.

## Details

- `qspline2d(signal, lamb?, precision?)` separates the 2-D quadratic spline into one recursion per dimension, matching `scipy.signal.qspline2d`.

## Examples

### Basic Examples

```ts
qspline2d([
  [0, 1, 0],
  [0, 1, 0],
  [0, 1, 0],
]).length; // => 3
```

## See Also

[`cspline2d`](../c-2/cspline2d.md) is the cubic version.
