# matdeconv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
matdeconv(image: Image2D, kernel: Image2D, noise: number = 0): Image2D
```

**See Also:** [`blend`](../b-1/blend.md) · [`centsmooth`](../c/centsmooth.md) · [`cnvxhull`](../c/cnvxhull.md) · [`equalize`](../d-e/equalize.md) · [`funcdeconv`](../f/funcdeconv.md) · [`funconv`](../f/funconv.md) · [`funmap`](../f/funmap.md) · [`getnoise`](../g/getnoise.md)
<!-- END GENERATED -->

Deconvolves by a kernel matrix with a Wiener filter (Mathcad `matdeconv`).

## Details

- `matdeconv(image, kernel, noise?)` calls [`deconvwnr`](../d-e/deconvwnr.md) with the kernel as PSF: the blur model is circular convolution and `noise` is the power-ratio `nsr` (default `0`, the plain inverse filter).
- The kernel's odd side lengths keep `psf2otf` centring exact; a PSF larger than the image throws.
- Where the OTF is zero the restored value is `0`.

## Examples

### Basic Examples

```ts
matdeconv(
  [
    [2, 4],
    [6, 8],
  ],
  [[2]]
); // => [[1,2],[3,4]]
```

## See Also

[`funcdeconv`](../f/funcdeconv.md) reads the same kernel from a function, and [`deconvwnr`](../d-e/deconvwnr.md) documents the underlying filter.
