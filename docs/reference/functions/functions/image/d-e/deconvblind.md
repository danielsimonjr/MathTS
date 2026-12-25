# deconvblind

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-deconv/lucy-blind.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-deconv/lucy-blind.ts)

**Surfaces:** functions export

**Usage**

```ts
deconvblind(image: Image2D, initPsf: Image2D, options: DeconvLucyOptions = {}): DeconvblindResult
```

**See Also:** [`deconvlucy`](deconvlucy.md)
<!-- END GENERATED -->

Blind Richardson-Lucy deconvolution: restores the image and estimates the PSF together (MATLAB `deconvblind`).

## Details

- `deconvblind(image, initPsf, options?)` alternates the Richardson-Lucy image update with a PSF update, then clamps the PSF non-negative, crops it to `initPsf`'s size, and renormalizes it to unit sum each iteration.
- `initPsf` is the initial PSF guess (sums need not be 1; a zero-sum guess becomes uniform). The estimated PSF never grows beyond `initPsf`'s size.
- Options: `numit` (iteration count, default `10`), `dampar` (default `0`), and `weight` (per-pixel confidence mask matching `image`).
- The result is `{ image, psf }` with a fresh image and normalized PSF; the image is clamped non-negative on entry, and a PSF larger than the image throws.

## Examples

### Basic Examples

Starting near the true blur recovers a unit-weight kernel.

```ts
const r = deconvblind(
  [
    [0, 0, 0],
    [0, 9, 0],
    [0, 0, 0],
  ],
  [[0.3, 0.4, 0.3]],
  { numit: 5 }
);
r.psf; // => [[0,1,0]]
```

### Properties & Relations

When `initPsf` already holds the PSF and needs no estimation, [`deconvlucy`](deconvlucy.md) is the fixed-PSF variant of the same loop.

## See Also

[`deconvlucy`](deconvlucy.md) for a known PSF, [`deconvwnr`](deconvwnr.md) for a single-shot linear restore, and [`edgetaper`](edgetaper.md) to pre-taper ringing before Fourier methods.
