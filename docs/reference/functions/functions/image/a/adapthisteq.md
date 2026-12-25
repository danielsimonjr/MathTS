# adapthisteq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/histogram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/histogram.ts)

**Surfaces:** functions export

**Usage**

```ts
adapthisteq(image: Image2D, options: AdapthisteqOptions = {}): Image2D
```

**See Also:** [`histeq`](../h/histeq.md) · [`imhistmatch`](../i-4/imhistmatch.md) · [`imhistmatchn`](../i-4/imhistmatchn.md)
<!-- END GENERATED -->

Contrast-limited adaptive histogram equalization in contextual tiles (CLAHE, MATLAB `adapthisteq`).

## Details

- `adapthisteq(image, options?)` splits the image into `numTiles` rectangular tiles, clips each tile's histogram at a limit derived from `clipLimit`, redistributes the excess uniformly, and maps each tile through the inverse CDF of the chosen `distribution`.
- Tile mappings are blended bilinearly between neighboring tile centers, so brightness does not jump at tile borders.
- Options: `numTiles` (default `[8, 8]`), `clipLimit` in `[0, 1]` (default `0.01`, a large value approaches plain histogram equalization), `nBins` (default `256`), `range` (`'full'`, the default, or `'original'`), `distribution` (`'uniform'` (default), `'rayleigh'`, `'exponential'`), `alpha` (shape parameter, default `0.4`).
- Works on 2-D grayscale images in `[0, 1]`; `NaN` pixels stay `NaN`.

## Examples

### Basic Examples

Two vertical tiles stretch the dark left half and bright right half independently.

```ts
adapthisteq(
  [
    [0, 0.1],
    [0.9, 1],
  ],
  { numTiles: [1, 2] }
); // => [[0.5,0.5],[1,1]]
```

### Options

`range: 'original'` keeps the extremes at the input's own min and max.

```ts
adapthisteq(
  [
    [0, 0.1],
    [0.9, 1],
  ],
  { numTiles: [1, 1], range: 'original' }
); // => [[0.25,0.5],[0.75,1]]
```

## See Also

[`histeq`](../h/histeq.md) equalizes globally, and [`imhistmatch`](../i-4/imhistmatch.md) copies a reference histogram.
