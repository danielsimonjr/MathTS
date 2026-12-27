# loess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/interpolation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
loess(xs: number[], ys: number[], x: f64, bandwidth?: f64): f64
loess(xs: number[], ys: number[], x: readonly f64[], bandwidth?: f64): f64[]
loess(xs: PredictorInput, ys: SplineVectorInput, x: LoessOptions): LoessModel
loess(xs: PredictorInput, ys: SplineVectorInput, x: f64 | readonly f64[] | LoessOptions, bandwidth: f64 = 0.3): f64 | f64[] | LoessModel
```

**See Also:** [`bezierCurve`](../b-1/bezierCurve.md) · [`bspline`](../b-2/bspline.md) · [`cspline`](../c-4/cspline.md) · [`griddata`](../g/griddata.md) · [`interpolate`](../i-1/interpolate.md) · [`pchip`](../p-1/pchip.md) · [`rbfInterpolate`](../r-1/rbfInterpolate.md)
<!-- END GENERATED -->

Locally weighted (LOESS) smoothing evaluated at a point.

## Details

- `xs`, `ys` — Sample abscissae and values.
- `x` — Evaluation point.

## Examples

### Basic Examples

```ts
loess([0, 1, 2], [0, 1, 4], 1); // => 1
```

## See Also

[`polyFit`](../p-2/polyFit.md) fits gloablly instead.
