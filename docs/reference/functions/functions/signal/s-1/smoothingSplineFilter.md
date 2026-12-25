# smoothingSplineFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spline-filters/bspline-coefficients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spline-filters/bspline-coefficients.ts)

**Surfaces:** functions export

**Usage**

```ts
smoothingSplineFilter(signal: SplineImage, lamb = 5): number[][]
```

**See Also:** [`cspline1d`](../c-2/cspline1d.md) · [`cspline1dEval`](../c-2/cspline1dEval.md) · [`cspline2d`](../c-2/cspline2d.md) · [`gaussSpline`](../g-h/gaussSpline.md) · [`qspline1d`](../q/qspline1d.md) · [`qspline1dEval`](../q/qspline1dEval.md) · [`qspline2d`](../q/qspline2d.md)
<!-- END GENERATED -->

Image smoothing-spline filter.

## Details

- `smoothingSplineFilter(signal, lamb?)` whitens the image with a tensor-product smoothing spline of weight `lamb` (default 5), matching SciPy's smoothingSplineFilter family.

## Examples

### Basic Examples

```ts
smoothingSplineFilter([
  [0, 1, 0],
  [0, 1, 0],
  [0, 1, 0],
]).length; // => 3
```

## See Also

[`cspline2d`](../c-2/cspline2d.md) builds the cubic coefficients of the same tensor product.
