# imreducehaze

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/tone-dehaze.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/tone-dehaze.ts)

**Surfaces:** functions export

**Usage**

```ts
imreducehaze(image: Image2D, amount?: number, options?: ImreducehazeOptions): Image2D
imreducehaze(image: Image3D, amount?: number, options?: ImreducehazeOptions): Image3D
imreducehaze(image: Image2D | Image3D, amount: number = 1, options: ImreducehazeOptions = {}): Image2D | Image3D
```

**See Also:** [`imlocalbrighten`](imlocalbrighten.md) · [`localcontrast`](../k-l/localcontrast.md) · [`locallapfilt`](../k-l/locallapfilt.md) · [`localtonemap`](../k-l/localtonemap.md)
<!-- END GENERATED -->

Dark-channel dehazing of a grayscale or RGB image (He, Sun & Tang 2009, MATLAB `imreducehaze`).

## Details

- `imreducehaze(image, amount?, options?)` estimates the dark channel prior, the atmospheric light, and the transmission, then recovers the scene radiance `J = (I - A) / t + A` scaled by `amount`.
- `amount` in `[0, 1]` (default `1`) scales the removal; `amount = 0` returns the input unchanged.
- Options: `atmosphericLight` (scalar or RGB triple; estimated from the brightest dark-channel pixels when omitted), `patchSize` (positive odd, default `15`), `contrastEnhancement` (`'global'` (default) or `'none'`).
- Input values are read on `[0, 1]`, and the output stays in `[0, 1]`; a non-odd `patchSize` throws.

## Examples

### Basic Examples

`amount = 0` returns the input image unchanged.

```ts
imreducehaze(
  [
    [0.5, 0.5],
    [0.5, 0.5],
  ],
  0
); // => [[0.5,0.5],[0.5,0.5]]
```

### Options

Supplying `atmosphericLight` pins the haze color instead of estimating it.

## See Also

[`imlocalbrighten`](imlocalbrighten.md) brightens underexposed (not hazy) images, and [`imadjust`](../i-1/imadjust.md) is a global range remap.
