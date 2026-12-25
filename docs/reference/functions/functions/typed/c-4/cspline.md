# cspline

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/interpolation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cspline<X extends SampleVector, Y extends SampleVector>(xs: X, ys: Y, bcType?: CubicSplineBC): InterpolantOf<X, Y>
```

**See Also:** [`bezierCurve`](../b-1/bezierCurve.md) · [`bspline`](../b-2/bspline.md) · [`griddata`](../g/griddata.md) · [`interpolate`](../i-1/interpolate.md) · [`loess`](../l-3/loess.md) · [`pchip`](../p-1/pchip.md) · [`rbfInterpolate`](../r-1/rbfInterpolate.md)
<!-- END GENERATED -->

Cubic spline evaluation callable over the samples.

## Details

- `xs`, `ys` — Sample abscissae and values.
- The call returns a function of `x`.

## Examples

### Basic Examples

```ts
cspline([0, 1, 2, 3], [0, 1, 4, 9])(1); // => 1
```

## See Also

[`cubicSpline`](cubicSpline.md).
