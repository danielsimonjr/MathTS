# prepareSurfaceData

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/data-screening.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/data-screening.ts)

**Surfaces:** functions export

**Usage**

```ts
prepareSurfaceData(xin: ScreeningData, yin: ScreeningData, zin: ScreeningData): { x: number[]; y: number[]; z: number[] }
prepareSurfaceData(xin: ScreeningData, yin: ScreeningData, zin: ScreeningData, win: ScreeningData): { x: number[]; y: number[]; z: number[]; w: number[] }
prepareSurfaceData(xin: ScreeningData, yin: ScreeningData, zin: ScreeningData, win?: ScreeningData): { x: number[]; y: number[]; z: number[]; w?: number[] }
```

**See Also:** [`Grubbs`](../g-h/Grubbs.md) · [`GrubbsClassic`](../g-h/GrubbsClassic.md) · [`ThreeSigma`](../t-w/ThreeSigma.md) · [`excludedata`](../e/excludedata.md) · [`filterNaN`](../f-1/filterNaN.md) · [`localmax`](../l-1/localmax.md) · [`localmin`](../l-1/localmin.md) · [`markNaN`](../m/markNaN.md)
<!-- END GENERATED -->

Normalize surface-fit inputs (MATLAB `prepareSurfaceData`).

## Details

- `prepareSurfaceData(x, y, z)` validates the surface data and flattens it to the point lists the fit functions take; `z` may be a value vector matching the point count or a matrix carried with the grid axes.
- The result exposes the flattened `x`, `y`, `z` columns.

## Examples

### Basic Examples

A 2-by-2 grid flattens row-major:

```ts
prepareSurfaceData(
  [0, 1],
  [0, 1],
  [
    [1, 2],
    [3, 4],
  ]
).y; // => [0, 1, 0, 1]
```

## See Also

[`prepareCurveData`](prepareCurveData.md) is the 1-D form, and [`fitSurface`](../f-1/fitSurface.md) consumes the points.
