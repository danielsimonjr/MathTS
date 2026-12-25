# deconvwnr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-deconv/wiener-reg.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-deconv/wiener-reg.ts)

**Surfaces:** functions export

**Usage**

```ts
deconvwnr(image: Image2D, psf: Image2D, nsr: number | Image2D = 0): Image2D
```

**See Also:** [`deconvreg`](deconvreg.md)
<!-- END GENERATED -->

Wiener-filter deconvolution of a blurred 2-D image and PSF pair (MATLAB `deconvwnr`).

## Details

- `deconvwnr(image, psf, nsr?)` computes `F_hat = conj(H)/(|H|^2 + nsr) * G` with `H = psf2otf(psf, size(image))` and `G = fft2(image)`, over circular (periodic) boundary.
- `nsr` is a scalar noise-to-signal power ratio (non-negative, default `0`: the pure inverse filter) or a 2-D array matching `image` with a per-frequency NSR.
- `nsr > 0` trades sharpness for stability. Where `|H|^2 + nsr = 0` the frequency cell is set to `0`.
- The PSF must fit inside the image; a larger PSF throws. The result is a fresh image; the input is never mutated.

## Examples

### Basic Examples

With `nsr = 0`, a uniform blur is undone exactly.

```ts
deconvwnr(
  [
    [2, 4],
    [6, 8],
  ],
  [[2]]
); // => [[1,2],[3,4]]
```

### Options

A positive `nsr` shrinks the estimate toward zero.

```ts
deconvwnr(
  [
    [2, 4],
    [6, 8],
  ],
  [[2]],
  0.5
); // => [[0.888888888888889,1.77777777777778],[2.66666666666667,3.555555555555555]]
```

### Properties & Relations

With `noisePower` left at `0`, [`deconvreg`](deconvreg.md) keeps `lagra` at the lower end of `lrRange` (`1e-9`), so it is nearly the pure inverse filter.

## See Also

[`deconvreg`](deconvreg.md), [`deconvlucy`](deconvlucy.md), [`deconvblind`](deconvblind.md), and [`edgetaper`](edgetaper.md) restore from the same blurred-PSF model.
