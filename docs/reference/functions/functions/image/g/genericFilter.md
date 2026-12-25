# genericFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/generic-rank.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/generic-rank.ts)

**Surfaces:** functions export

**Usage**

```ts
genericFilter(input: NDImage, fn: (samples: number[]) => number, options: NeighborhoodOptions): NDImage
```

**See Also:** [`percentileFilter`](../n-q/percentileFilter.md) · [`quantfilt`](../n-q/quantfilt.md) · [`rankFilter`](../r/rankFilter.md) · [`vectorizedFilter`](../s-v/vectorizedFilter.md)
<!-- END GENERATED -->

Applies a scalar function to the samples of every window (`scipy.ndimage.generic_filter` parity).

## Details

- `genericFilter(input, fn, options)` walks a `size` or `footprint` window over every element (row-major sample order), calls `fn(samples)`, and writes the number back; a non-function or a non-number return throws.
- Options: `mode` (default `'reflect'`), `cval`, `origin`, and `axes`.
- The output has the input's shape.

## Examples

### Basic Examples

Moving maximum over a 3-window.

```ts
genericFilter(
  [1, 5, 2],
  function (w) {
    return Math.max.apply(null, w);
  },
  { size: 3 }
); // => [5,5,5]
```

## See Also

[`vectorizedFilter`](../s-v/vectorizedFilter.md) batches the windows, and [`rankFilter`](../r/rankFilter.md) is the order-statistic special case.
