# pchip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/interpolation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
pchip(xData: ScientificVector, yData: ScientificVector, x: f64): f64
pchip(xData: NumericOrUnitVector, yData: NumericOrUnitVector, x: NumericOrUnit): NumericOrUnit
```

**See Also:** [`bezierCurve`](../b-1/bezierCurve.md) · [`bspline`](../b-2/bspline.md) · [`cspline`](../c-4/cspline.md) · [`griddata`](../g/griddata.md) · [`interpolate`](../i-1/interpolate.md) · [`loess`](../l-3/loess.md) · [`rbfInterpolate`](../r-1/rbfInterpolate.md)
<!-- END GENERATED -->

Shape-preserving piecewise cubic Hermite evaluation (PCHIP).

## Details

- `xs`, `ys` — Sample abscissae and values.
- `x` — Evaluation point; the interpolant does not overshoot between samples.

## Examples

### Basic Examples

```ts
pchip([0, 1, 2, 3], [0, 1, 4, 9], 1.5); // => 2.21875
```

## See Also

[`pchipInterp`](pchipInterp.md) is an alias surface of the same method.
