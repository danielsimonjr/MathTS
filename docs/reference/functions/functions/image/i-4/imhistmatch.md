# imhistmatch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/histogram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/histogram.ts)

**Surfaces:** functions export

**Usage**

```ts
imhistmatch(image: Image2D, ref: Image2D, nBins?: number): Image2D
imhistmatch(image: Image3D, ref: Image2D | Image3D, nBins?: number): Image3D
imhistmatch(image: Image2D | Image3D, ref: Image2D | Image3D, nBins: number = 64): Image2D | Image3D
```

**See Also:** [`adapthisteq`](../a/adapthisteq.md) · [`histeq`](../h/histeq.md) · [`imhistmatchn`](imhistmatchn.md)
<!-- END GENERATED -->

Matches an image's histogram to a reference image's histogram (MATLAB `imhistmatch`).

## Details

- `imhistmatch(image, ref, nBins?)` builds a 256-bin histogram of `image`, an `nBins`-bin histogram of `ref` (default `64`), and maps each image bin to the reference bin with the nearest cumulative distribution value.
- The output has the shape of `image`, not of `ref`; sizes may differ freely.
- Color images match each channel against the corresponding channel of a color reference (or the same grayscale reference); `NaN` pixels stay `NaN`.

## Examples

### Basic Examples

```ts
imhistmatch([[0, 0.5, 1]], [[0, 0.25, 1]], 4); // => [[0,0.3333333333333333,1]]
```

### Properties & Relations

An image matched against itself comes back with every level `v` mapped by the source CDF.

## See Also

[`imhistmatchn`](../i-4/imhistmatchn.md) does the same on N-D arrays, and [`histeq`](../h/histeq.md) matches a synthetic uniform histogram.
