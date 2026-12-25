# entropyfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/local-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/local-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
entropyfilt(image: Image2D, nhood: Image2D = ones2D(9, 9)): Image2D
```

**See Also:** [`nlfilter`](../n-q/nlfilter.md) · [`rangefilt`](../r/rangefilt.md) · [`roifilt2`](../r/roifilt2.md) · [`stdfilt`](../s-v/stdfilt.md) · [`wiener2`](../w-y/wiener2.md)
<!-- END GENERATED -->

Local texture entropy within a neighborhood (MATLAB `entropyfilt`).

## Details

- `entropyfilt(image, nhood?)` quantizes pixels to 256 levels, counts the histogram of each neighborhood window (default `nhood` is 9x9 all-ones), and writes the Shannon entropy of that histogram in bits.
- A constant window has entropy 0; a window split evenly over two levels has entropy 1.
- The neighborhood mask must contain at least one nonzero entry; a `NaN` pixel passes through `NaN`.

## Examples

### Basic Examples

The default 9x9 window over a small image always sees the same four pixels, so the full-window entropy reaches the two-level maximum.

```ts
entropyfilt(
  [
    [0, 1],
    [1, 0],
  ],
  [
    [1, 1],
    [1, 1],
  ]
); // => [[1,1],[1,0]]
```

## See Also

[`stdfilt`](../s-v/stdfilt.md) is the linear texture measure, and [`imhist`](../i-4/imhist.md) builds whole-image histograms.
