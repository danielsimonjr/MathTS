# imguidedfilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`image/src/img-rank/edge-preserving.ts`](https://github.com/danielsimonjr/MathTS/blob/main/image/src/img-rank/edge-preserving.ts)

**Surfaces:** functions export

**Usage**

```ts
imguidedfilter(image: Image2D, guidance?: Image2D, options?: ImguidedfilterOptions): Image2D
imguidedfilter(image: Image3D, guidance?: Image2D | Image3D, options?: ImguidedfilterOptions): Image3D
```

**See Also:** [`imbilatfilt`](../i-3/imbilatfilt.md) · [`imnlmfilt`](imnlmfilt.md)
<!-- END GENERATED -->

Guided image filter (He, Sun & Tang 2013, MATLAB `imguidedfilter`).

## Details

- `imguidedfilter(image, guidance?, options?)` smooths a grayscale or color image using local linear models of the guidance image. The input itself supplies the guidance when omitted.
- The guidance must have the same height and width as the input. A single grayscale guide can serve all color channels. A color guide is applied channel by channel.

## Options

- `neighborhoodSize` gives the window height and width as positive integers. The default is `[5, 5]`.
- `degreeOfSmoothing` is a positive regularization parameter. Larger values reduce the influence of edges in the guide. The default is `0.01` times the square of the guidance range, with a range of `1` for a constant guide.

## Examples

### Basic Examples

Smooth a small grayscale image using its own edges.

```ts
imguidedfilter([
  [1, 2],
  [3, 4],
]); // => [[1.10046511627907,2.0334883720930232],[2.9665116279069768,3.8995348837209303]]
```

### Options

A constant guide leaves only local averages of the input to determine the output.

```ts
imguidedfilter(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 1],
    [1, 1],
  ],
  { neighborhoodSize: [3, 3], degreeOfSmoothing: 0.01 }
); // => [[2.333333333333333,2.4444444444444438],[2.5555555555555545,2.6666666666666656]]
```

## See Also

[`imbilatfilt`](../i-3/imbilatfilt.md) weights explicitly by amplitude, and [`imnlmfilt`](imnlmfilt.md) is patch-based.
