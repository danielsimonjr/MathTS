# percentileFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/generic-rank.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/generic-rank.ts)

**Surfaces:** functions export

**Usage**

```ts
percentileFilter(input: NDImage, percentile: number, options: NeighborhoodOptions): NDImage
```

**See Also:** [`genericFilter`](../g/genericFilter.md) · [`quantfilt`](quantfilt.md) · [`rankFilter`](../r/rankFilter.md) · [`vectorizedFilter`](../s-v/vectorizedFilter.md)
<!-- END GENERATED -->

Selects a percentile of each window without interpolation (`scipy.ndimage.percentile_filter` parity).

## Details

- `percentileFilter(input, percentile, options)` picks the element of rank `floor(count * p / 100)` from each sorted window, and the maximum for `p = 100`; a negative `percentile` means `100 + p`.
- Values outside `[-100, 100]` throw; window and boundary options match [`rankFilter`](../r/rankFilter.md).

## Examples

### Basic Examples

The 50th percentile of a 3-window (the median).

```ts
percentileFilter([1, 5, 2], 50, { size: 3 }); // => [1,2,2]
```

## See Also

[`rankFilter`](../r/rankFilter.md) takes the rank directly, and [`quantfilt`](quantfilt.md) interpolates between order statistics.
