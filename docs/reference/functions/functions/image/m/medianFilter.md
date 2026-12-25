# medianFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/median-order.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/median-order.ts)

**Surfaces:** functions export

**Usage**

```ts
medianFilter(input: NDImage, sizeOrOptions?: number | readonly number[] | MedianFilterOptions, options?: MedianFilterOptions): NDImage
```

**See Also:** [`medfilt2`](medfilt2.md) · [`medfilt3`](medfilt3.md) · [`modefilt`](modefilt.md) · [`ordfilt2`](../n-q/ordfilt2.md)
<!-- END GENERATED -->

Multidimensional median filter (`scipy.ndimage.median_filter` parity).

## Details

- `medianFilter(input, size?, options?)` writes the median of each window, selected at sorted index `floor(count / 2)` — exact middle for odd counts, upper-middle for even, matching SciPy 1.18.1.
- Call forms: a positional size (`medianFilter(input, size, options?)`) or an options object; `size` (box, default `3`) and `footprint` (boolean mask) are mutually exclusive.
- Options: `mode` (default `'reflect'`), `cval`, and `origin`; a window containing `NaN` gives `NaN`.

## Examples

### Basic Examples

```ts
medianFilter([9, 1, 5, 1, 7], 3); // => [9,5,1,5,7]
```

### Options

A diagonal footprint keeps only two neighbours per window.

```ts
medianFilter(
  [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
  ],
  {
    footprint: [
      [0, 1],
      [1, 0],
    ],
    mode: 'constant',
  }
); // => [[0,1,2],[1,4,5],[4,7,8]]
```

## See Also

[`rankFilter`](../r/rankFilter.md) picks any order statistic, and [`medfilt2`](medfilt2.md) is the MATLAB 2-D surface.
