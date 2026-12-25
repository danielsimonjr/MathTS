# decorrstretch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-enhance/contrast.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-enhance/contrast.ts)

**Surfaces:** functions export

**Usage**

```ts
decorrstretch(image: Image3D, options: DecorrstretchOptions = {}): Image3D
```

**See Also:** [`imadjust`](../i-1/imadjust.md) · [`imadjustn`](../i-1/imadjustn.md) · [`imflatfield`](../i-4/imflatfield.md) · [`imsharpen`](../i-5/imsharpen.md) · [`stretchlim`](../s-v/stretchlim.md)
<!-- END GENERATED -->

Decorrelation stretch: recolors correlated bands to enhance separation (MATLAB `decorrstretch`).

## Details

- `decorrstretch(image, options?)` computes the band means and the covariance (or correlation) matrix, eigendecomposes it, and applies the whitening-and-recoloring transform `T = diag(targetSigma) * V * D^{-1/2} * V^T` to mean-centered pixels.
- Input must be a 3-D `H x W x C` multi-channel image; a non-3-D shape throws.
- `mode` is `'covariance'` (default) or `'correlation'`; `targetMean` and `targetSigma` accept a scalar or a length-`C` vector (defaults: the input's own means and standard deviations).
- `tol = [low, high]` applies a per-channel linear percent-saturation stretch into `[0, 1]` after recoloring.
- Eigenvalues below their floor are clamped, so a rank-deficient covariance still stretches.

## Examples

### Basic Examples

With two nearly identical bands and one varied band, the constant bands collapse onto `targetMean` while the varied band spreads to `targetSigma`.

```ts
decorrstretch(
  [
    [
      [1, 2, 3],
      [1, 2, 3.5],
    ],
  ],
  { targetMean: 0.5, targetSigma: 1 }
); // => [[[0.5,0.5,-0.20710678118654746],[0.5,0.5,1.2071067811865475]]]
```

### Possible Issues

The output is not constrained to `[0, 1]` unless you pass `tol`, so downstream `uint8` conversion needs a stretch first.

## See Also

[`imapplymatrix`](../i-3/imapplymatrix.md) applies a fixed linear channel map, and [`histeq`](../h/histeq.md) and [`stretchlim`](../s-v/stretchlim.md) cover the contrast-stretch side.
