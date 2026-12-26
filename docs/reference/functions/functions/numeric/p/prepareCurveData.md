# prepareCurveData

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/data-screening.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/data-screening.ts)

**Surfaces:** functions export

**Usage**

```ts
prepareCurveData(xin: ScreeningData, yin: ScreeningData): { x: number[]; y: number[] }
prepareCurveData(xin: ScreeningData, yin: ScreeningData, win: ScreeningData): { x: number[]; y: number[]; w: number[] }
prepareCurveData(xin: ScreeningData, yin: ScreeningData, win?: ScreeningData): { x: number[]; y: number[]; w?: number[] }
```

**See Also:** [`Grubbs`](../g-h/Grubbs.md) · [`GrubbsClassic`](../g-h/GrubbsClassic.md) · [`ThreeSigma`](../t-w/ThreeSigma.md) · [`excludedata`](../e/excludedata.md) · [`filterNaN`](../f-1/filterNaN.md) · [`localmax`](../l-1/localmax.md) · [`localmin`](../l-1/localmin.md) · [`markNaN`](../m/markNaN.md)
<!-- END GENERATED -->

Normalize curve-fit inputs (MATLAB `prepareCurveData`).

## Details

- `prepareCurveData(x, y)` validates the curve data — equal lengths, all finite — and returns the `{ x, y }` pair the fit functions accept; rows of a matrix split where the model needs scattered points.

## Examples

### Basic Examples

```ts
prepareCurveData([0, 1, 2], [1, 4, 9]); // => { x: [0, 1, 2], y: [1, 4, 9] }
```

## See Also

[`prepareSurfaceData`](prepareSurfaceData.md) is the 2-D form, and [`fitCurve`](../f-1/fitCurve.md) consumes the pair.
