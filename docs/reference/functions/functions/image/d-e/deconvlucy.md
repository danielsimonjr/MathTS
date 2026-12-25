# deconvlucy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-deconv/lucy-blind.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-deconv/lucy-blind.ts)

**Surfaces:** functions export

**Usage**

```ts
deconvlucy(image: Image2D, psf: Image2D, options: DeconvLucyOptions = {}): Image2D
```

**See Also:** [`deconvblind`](deconvblind.md)
<!-- END GENERATED -->

Richardson-Lucy maximum-likelihood deconvolution with Biggs-Andrews acceleration (MATLAB `deconvlucy`).

## Details

- `deconvlucy(image, psf, options?)` iterates the accelerated Richardson-Lucy update: reblur the current estimate, form the observed/reblurred ratio, correlate it with the PSF, and divide out the sensitivity `corr(psf, weight)`.
- From iteration 3 the Biggs-Andrews step extrapolates the next iterate along the last two gradients, with the extrapolation factor clipped to `[0, 1]`.
- Options: `numit` (Iteration count, default `10`), `dampar` (noise damping threshold, default `0`; positive values soften the update where the reblurred and observed data disagree), and `weight` (per-pixel confidence mask matching `image`, default all ones).
- The image is clamped non-negative on entry and every update stays non-negative; the PSF must fit inside the image.
- Inputs are not mutated; the result is a fresh image.

## Examples

### Basic Examples

Ten iterations pull a blurred impulse back to its source pixel.

```ts
deconvlucy(
  [
    [0, 0, 0],
    [0, 9, 0],
    [0, 0, 0],
  ],
  [
    [1, 1, 1],
    [1, 1, 1],
    [1, 1, 1],
  ],
  { numit: 10 }
); // => [[0,0,0],[0,1,0],[0,0,0]]
```

### Options

The `weight` mask scales the update per pixel; zeroing the off-diagonal weights shrinks what they pull.

```ts
deconvlucy(
  [
    [3, 2],
    [1, 0],
  ],
  [
    [1, 1],
    [1, 1],
  ],
  {
    numit: 1,
    weight: [
      [1, 0],
      [0, 0],
    ],
  }
); // => [[1.5,1],[0.5,0]]
```

### Properties & Relations

The same loop with a PSF updated alongside the image is [`deconvblind`](deconvblind.md); both share `numit`, `dampar` and `weight`.

## See Also

[`deconvblind`](deconvblind.md) estimates the PSF too, and [`deconvwnr`](deconvwnr.md) is the single-shot linear filter.
