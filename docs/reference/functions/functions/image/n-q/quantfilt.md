# quantfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/generic-rank.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/generic-rank.ts)

**Surfaces:** functions export

**Usage**

```ts
quantfilt(image: Image2D, width: number, q: number): Image2D
```

**See Also:** [`genericFilter`](../g/genericFilter.md) · [`percentileFilter`](percentileFilter.md) · [`rankFilter`](../r/rankFilter.md) · [`vectorizedFilter`](../s-v/vectorizedFilter.md)
<!-- END GENERATED -->

Quantile filter over a square window (PTC Mathcad `quantfilt`).

## Details

- `quantfilt(image, width, q)` writes the `q`-quantile of the odd `width x width` neighbourhood, linearly interpolated between order statistics (`q = 0.5` is the median, `q = 1` the maximum).
- `width` must be odd, `q` lies in `[0, 1]`, and the border extends with the `'nearest'` pixel.
- A window containing `NaN` yields `NaN`; the image must be 2-D.

## Examples

### Basic Examples

The per-window median and maximum of a small image.

```ts
quantfilt(
  [
    [1, 9, 2],
    [8, 3, 7],
  ],
  3,
  0.5
); // => [[3,3,3],[8,7,7]]
quantfilt(
  [
    [1, 9, 2],
    [8, 3, 7],
  ],
  3,
  1
); // => [[9,9,9],[9,9,9]]
```

## See Also

[`percentileFilter`](percentileFilter.md) is the SciPy form without interpolation.
