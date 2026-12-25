# wiener2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-rank/local-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-rank/local-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
wiener2(image: Image2D, nhood: number | readonly [number, number] = [3, 3], noise?: number): Image2D
```

**Aliases:** `wiener2d`

**See Also:** [`entropyfilt`](../d-e/entropyfilt.md) · [`nlfilter`](../n-q/nlfilter.md) · [`rangefilt`](../r/rangefilt.md) · [`roifilt2`](../r/roifilt2.md) · [`stdfilt`](../s-v/stdfilt.md)
<!-- END GENERATED -->

Adaptive Wiener denoising over a rectangular neighborhood (MATLAB `wiener2`).

## Details

- `wiener2(image, nhood?, noise?)` estimates the local mean and population variance over each `nhood` (default `[3, 3]`) window with clipped (skipped) mask overhang, then writes `mean + (var - noise)/var * (x - mean)` when the local variance exceeds `noise`, else the mean.
- `noise` is the noise variance (default: the mean of the local variances over the image).
- The output keeps the image size; a negative `noise` throws.

## Examples

### Basic Examples

A constant image is returned unchanged.

```ts
wiener2(
  [
    [5, 5],
    [5, 5],
  ],
  [3, 3],
  0
); // => [[5,5],[5,5]]
```

A strong step edge with zero noise variance keeps its values on this 2x2.

```ts
wiener2(
  [
    [0, 0],
    [0, 9],
  ],
  [3, 3],
  0
); // => [[0,0],[0,9]]
```

## See Also

[`stdfilt`](../s-v/stdfilt.md) exposes the local variance alone, and [`deconvwnr`](../d-e/deconvwnr.md) is the frequency-domain Wiener filter.
