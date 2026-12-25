# vectorizedFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/generic-rank.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/generic-rank.ts)

**Surfaces:** functions export

**Usage**

```ts
vectorizedFilter(input: NDImage, fn: (windows: number[][]) => readonly number[], options: VectorizedFilterOptions): NDImage
```

**See Also:** [`genericFilter`](../g/genericFilter.md) · [`percentileFilter`](../n-q/percentileFilter.md) · [`quantfilt`](../n-q/quantfilt.md) · [`rankFilter`](../r/rankFilter.md)
<!-- END GENERATED -->

Applies a batch function to many windows at once (`scipy.ndimage.vectorized_filter`).

## Details

- `vectorizedFilter(input, fn, options)` collects window samples in output order, calls `fn(windows)` on batches of `options.batchSize` (default: all windows), and expects one number per window.
- `mode: 'valid'` keeps only positions whose window fits inside the array, so the output shrinks by `size - 1` per filtered axis, and requires `origin` 0 and no footprint mask outside the window.
- Other options follow [`genericFilter`](../g/genericFilter.md).

## Examples

### Basic Examples

Window sums in `'valid'` mode.

```ts
vectorizedFilter(
  [1, 2, 3, 4],
  function (ws) {
    return ws.map(function (w) {
      return w[0] + w[1];
    });
  },
  { size: 2, mode: 'valid' }
); // => [3,5,7]
```

## See Also

[`genericFilter`](../g/genericFilter.md) calls the function once per window.
