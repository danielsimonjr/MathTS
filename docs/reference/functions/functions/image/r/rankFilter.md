# rankFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/generic-rank.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/generic-rank.ts)

**Surfaces:** functions export

**Usage**

```ts
rankFilter(input: NDImage, rank: number, options: NeighborhoodOptions): NDImage
```

**See Also:** [`genericFilter`](../g/genericFilter.md) · [`percentileFilter`](../n-q/percentileFilter.md) · [`quantfilt`](../n-q/quantfilt.md) · [`vectorizedFilter`](../s-v/vectorizedFilter.md)
<!-- END GENERATED -->

Selects the element of a given rank from each sorted window (`scipy.ndimage.rank_filter` parity).

## Details

- `rankFilter(input, rank, options)` sorts each window and picks the element at 0-based `rank`; a negative rank counts from the largest, so `rank: -1` is the maximum.
- `rank` must be an integer in `[-count, count - 1]` of the window size; options match [`genericFilter`](../g/genericFilter.md).
- A window containing `NaN` yields `NaN`.

## Examples

### Basic Examples

Moving maximum via rank `-1`.

```ts
rankFilter([1, 5, 2], -1, { size: 3 }); // => [5,5,5]
```

Moving minimum via rank `0`.

```ts
rankFilter([5, 1, 3], 0, { size: 3 }); // => [1,1,1]
```

## See Also

[`percentileFilter`](../n-q/percentileFilter.md) maps a percentile to the rank, and [`medianFilter`](../m/medianFilter.md) is the 50th-percentile special case.
