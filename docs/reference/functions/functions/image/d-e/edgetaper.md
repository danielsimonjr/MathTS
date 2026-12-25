# edgetaper

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-deconv/edgetaper.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-deconv/edgetaper.ts)

**Surfaces:** functions export

**Usage**

```ts
edgetaper(image: Image2D, psf: Image2D): Image2D
```

<!-- END GENERATED -->

Blends an image with its circular blur toward the border to suppress ringing before Fourier deconvolution (MATLAB `edgetaper`).

## Details

- `edgetaper(image, psf)` computes per-axis autocorrelation taper weights from the normalized PSF's 1-D projections, blurs the image circularly with the PSF, and blends `alpha * I + (1 - alpha) * blurred(I)` with `alpha` near 1 in the interior and near 0 at the borders.
- The 1-D weight has value close to `0` at both edges of each axis and close to `1` deeper in the interior; deep enough in the interior the image is untouched.
- Constant images pass through unchanged under any PSF (the blur equals the input).
- The PSF is normalized to unit sum first; a PSF at or larger than the image (per axis) throws.

## Examples

### Basic Examples

An interior pixel keeps most of its value; border pixels are mostly blurred toward the local average.

```ts
edgetaper(
  [
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0],
    [0, 0, 9, 0, 0],
    [0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0],
  ],
  [
    [1, 1, 1],
    [1, 1, 1],
    [1, 1, 1],
  ]
); // => [[0,-0,-0,-0,-0],[-0,0.8888888888888887,0.7777777777777779,0.8888888888888888,-0],[-0,0.7777777777777777,4.555555555555556,0.7777777777777779,-0],[-0,0.8888888888888888,0.777777777777778,0.8888888888888888,-0],[-0,-0,-0,-0,-0]]
```

Hmm, the -0 literals: parseExpected on `-0` works (returns -0), and approxEqual(−1.8e-16, −0) → both zero-ish: a===0 && b===0 → true branch handles only a===b... -0 === -0 true. but actual -1.83e-16 vs -0: not ===; a===0? no. scale max 1 → diff 1.8e-16 <= 1e-12 → true. OK.

### Properties & Relations

A constant image is its own edge taper.

```ts
edgetaper(
  [
    [5, 5],
    [5, 5],
  ],
  [[1, 1]]
); // => [[5,5],[5,5]]
```

## See Also

[`deconvwnr`](deconvwnr.md), [`deconvreg`](deconvreg.md), and [`deconvlucy`](deconvlucy.md) restore from the Fourier model this function pre-conditions.
