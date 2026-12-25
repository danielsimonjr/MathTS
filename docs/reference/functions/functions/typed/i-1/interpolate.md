# interpolate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/interpolation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
interpolate<X extends SampleVector, Y extends SampleVector>(xs: X, ys: Y, method?: InterpolateMethod, options?: ForSamples<X, Y, Interp1dOptions, UnitInterp1dOptions>): InterpolantOf<X, Y>
```

**See Also:** [`bezierCurve`](../b-1/bezierCurve.md) · [`bspline`](../b-2/bspline.md) · [`cspline`](../c-4/cspline.md) · [`griddata`](../g/griddata.md) · [`loess`](../l-3/loess.md) · [`pchip`](../p-1/pchip.md) · [`rbfInterpolate`](../r-1/rbfInterpolate.md)
<!-- END GENERATED -->
