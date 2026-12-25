# getnoise

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
getnoise(image: NDImage, snr: number, options: GetnoiseOptions = {}): NDImage
```

**See Also:** [`blend`](../b-1/blend.md) · [`centsmooth`](../c/centsmooth.md) · [`cnvxhull`](../c/cnvxhull.md) · [`equalize`](../d-e/equalize.md) · [`funcdeconv`](../f/funcdeconv.md) · [`funconv`](../f/funconv.md) · [`funmap`](../f/funmap.md) · [`hist2d`](../h/hist2d.md)
<!-- END GENERATED -->

Zero-mean noise matrix with a given signal-to-noise ratio against an image (Mathcad `getnoise`).

## Details

- `getnoise(image, snr, options?)` returns a zero-mean noise array of the image's shape whose variance is `variance(image) / snr`; add it to the image to make a noisy one.
- `snr` must be positive as a power ratio; `unit: 'dB'` reads `snr` in decibels instead (`10^(snr/10)`).
- Options: `seed` makes draws reproducible, `distribution` is `'gaussian'` (default) or `'uniform'` (zero-mean uniform, scaled to match the variance).
- A constant image has zero variance, so the noise is all zeros; the image must be finite.

## Examples

### Basic Examples

With seed 1 and the uniform distribution.

```ts
getnoise([[1, 2, 3, 4]], 4, { seed: 1, distribution: 'uniform' }); // => [[0.24607762781744982,-0.9629481352664335,0.053150964333792246,0.9315511928473799]]
```

### Properties & Relations

A zero-variance image (all equal pixels) yields an all-zero noise array.

## See Also

[`imnoise`](../i-4/imnoise.md) injects noise into the image itself rather than returning it.
