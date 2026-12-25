# imhistmatchn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/histogram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/histogram.ts)

**Surfaces:** functions export

**Usage**

```ts
imhistmatchn(volume: NDImage, ref: NDImage, nBins: number = 64): NDImage
```

**See Also:** [`adapthisteq`](../a/adapthisteq.md) · [`histeq`](../h/histeq.md) · [`imhistmatch`](imhistmatch.md)
<!-- END GENERATED -->

Matches an N-D array's histogram to a reference array's histogram (MATLAB `imhistmatchn`).

## Details

- `imhistmatchn(volume, ref, nBins?)` works like [`imhistmatch`](imhistmatch.md) but accepts N-D arrays of any equal-rank shapes (sizes may differ per axis); the output keeps the shape of `volume`.
- The source is always binned into 256 levels; the reference uses `nBins` (default `64`); empty arrays throw.

## Examples

### Basic Examples

```ts
imhistmatchn([[[0, 0.5, 1]]], [[[0, 0.25, 1]]], 4); // => [[[0,0.3333333333333333,1]]]
```

## See Also

[`imhistmatch`](imhistmatch.md) is the 2-D and RGB form.
