# psf2otf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-core/fft-nd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-core/fft-nd.ts)

**Surfaces:** functions export

**Usage**

```ts
psf2otf(psf: Image2D, outSize?: readonly number[]): ComplexImage2D
psf2otf(psf: NDImage, outSize?: readonly number[]): ComplexNDImage
psf2otf(psf: NDImage, outSize?: readonly number[]): ComplexNDImage
```

**See Also:** [`otf2psf`](otf2psf.md)
<!-- END GENERATED -->

Converts a point-spread function (PSF) into an optical transfer function (OTF) (MATLAB `psf2otf`).

## Details

- `psf2otf(psf, outSize?)` zero-pads the PSF to `outSize` (default: the PSF shape itself), circularly shifts the PSF center `floor(size / 2)` to index `(0, 0, ...)`, and takes the N-D DFT.
- `outSize` entries must be integers at least as large as the PSF size in that axis (1 for axes the PSF does not span).
- The center convention is what makes an OTF multiply directly against an image spectrum without a phase ramp.
- Negligible imaginary roundoff (below `10 * eps * max|OTF|` scaled by `log2` of the size) is zeroed.
- An empty PSF throws.

## Examples

### Basic Examples

A unit impulse spreads to a constant OTF of all ones.

```ts
psf2otf([[1]], [2, 2]); // => {"real":[[1,1],[1,1]],"imag":[[0,0],[0,0]]}
```

### Scope

A wider `outSize` zero-pads the PSF before the transform.

```ts
psf2otf([[-1, 1]], [1, 3]).real; // => [[0,1.5,1.5]]
```

### Properties & Relations

[`otf2psf`](otf2psf.md) inverts the transform exactly.

```ts
otf2psf(
  psf2otf([
    [1, 2],
    [3, 4],
  ])
); // => [[1,2],[3,4]]
```

## See Also

[`otf2psf`](otf2psf.md) is the exact inverse. Deconvolution entry points such as [`deconvwnr`](../d-e/deconvwnr.md) work on these OTFs.
