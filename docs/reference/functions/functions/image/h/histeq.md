# histeq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/histogram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/histogram.ts)

**Surfaces:** functions export

**Usage**

```ts
histeq(image: Image2D, nOrHgram: number | readonly number[] = 64): Image2D
```

**See Also:** [`adapthisteq`](../a/adapthisteq.md) · [`imhistmatch`](../i-4/imhistmatch.md) · [`imhistmatchn`](../i-4/imhistmatchn.md)
<!-- END GENERATED -->

Histogram equalization or specification toward uniform levels or a target histogram (MATLAB `histeq`).

## Details

- `histeq(image, nOrHgram?)` bins the image into 256 levels on `[0, 1]` and maps each bin through a CDF-matching LUT.
- With an integer `nOrHgram` (default `64`) the target is a uniform histogram of `n` levels, so the output takes values `0, 1/(n-1), ..., 1`.
- With an array `hgram`, the target histogram is `hgram` itself; entries must be non-negative.
- The transfer is monotone in intensity: equal input values map to equal outputs, and ordering is preserved where the target CDF is strictly increasing.
- `NaN` pixels stay `NaN`.

## Examples

### Basic Examples

Two output levels binarize the image through the cumulative mean.

```ts
histeq([[0, 0, 0.5, 1, 1]], 2); // => [[0,0,0,1,1]]
```

### Scope

Matching a non-uniform target histogram.

```ts
histeq([[0, 0, 1, 1]], [1, 3, 1]); // => [[0,0,0.5,0.5]]
```

## See Also

[`adapthisteq`](../a/adapthisteq.md) equalizes in contextual tiles with a contrast limit, and [`imhistmatch`](../i-4/imhistmatch.md) matches another image's histogram.
