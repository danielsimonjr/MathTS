# griddata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/interpolation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
griddata(points: number[][], values: number[], xi: number[], yi: number[], method?: Griddata2DMethod): number[][]
griddata(points: NativeMatrixInput<number[][]>, values: ScientificVector, xi: ScientificVector, yi: ScientificVector, method?: Griddata2DMethod): number[][] | OutputMatrix
```

**See Also:** [`bezierCurve`](../b-1/bezierCurve.md) · [`bspline`](../b-2/bspline.md) · [`cspline`](../c-4/cspline.md) · [`interpolate`](../i-1/interpolate.md) · [`loess`](../l-3/loess.md) · [`pchip`](../p-1/pchip.md) · [`rbfInterpolate`](../r-1/rbfInterpolate.md)
<!-- END GENERATED -->

Scattered-data interpolation over tessellated points.

## Details

- `points` — Sample coordinate rows.
- `values` — Sample values.
- `query` — Query coordinate rows.
- `k` — Interpolation degree or neighborhood size selector.

## Examples

### Basic Examples

```ts
griddata(
  [
    [0, 1],
    [1, 0],
    [2, 1],
  ],
  [10, 20, 30],
  [0.5],
  [1]
); // => [[13.220338983050846]]
```

## See Also

[`rbfInterpolate`](../r-1/rbfInterpolate.md) is the radial alternative.
