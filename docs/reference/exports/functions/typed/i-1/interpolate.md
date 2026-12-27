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

Build a 1-D interpolant over samples with a named method, returned as an evaluation function.

## Details

- `xs`, `ys` — Sample abscissae and values (Units supported).
- `method` — Method name (`'linear'`, splines, and the other registered interpolants).
- The result is callable at any point; options carry method controls.

## Examples

### Basic Examples

```ts
const f = interpolate([1, 3], [7, 9], 'linear');
f(2); // => 8
```

## See Also

[`linearInterp`](../l-3/linearInterp.md) is the single-point linear form.
