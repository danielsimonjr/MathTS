# addnoise

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/noise-burst.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/noise-burst.ts)

**Surfaces:** functions export

**Usage**

```ts
addnoise(image: NDImage, noiseType: AddnoiseType = 'uniform', level: number = 0.1, options: AddnoiseOptions = {}): NDImage
```

**See Also:** [`burstinterpolant`](../b-1/burstinterpolant.md) · [`imnoise`](../i-4/imnoise.md)
<!-- END GENERATED -->

Adds uniform, Gaussian, or salt-and-pepper noise to an image matrix (Mathcad `addnoise`).

## Details

- `addnoise(image, noiseType?, level?, options?)` supports `'uniform'` (default: zero-mean noise in `[-level, +level]`), `'gaussian'` (standard deviation `level`), and `'salt & pepper'` (flips fraction `level` of pixels to the image min and max).
- `level` is non-negative (default `0.1`); for `'salt & pepper'` it is a density in `[0, 1]` and values above 1 throw.
- `options.seed` makes the output reproducible; `options.clipRange` clamps the result into `[min, max]` after the noise.
- Noise is zero-mean per draw but not exactly zero-sum over the image.

## Examples

### Basic Examples

`level = 0` is the identity.

```ts
addnoise([[1, 2]], 'uniform', 0); // => [[1,2]]
```

### Options

A fixed seed reproduces the same draw.

```ts
addnoise([[1, 1]], 'uniform', 0.1, { seed: 42 }); // => [[1.0202207503840328,0.9896581117995084]]
```

## See Also

[`imnoise`](../i-4/imnoise.md) has MATLAB's full model list including Poisson and local variance.
