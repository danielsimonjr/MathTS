# funcdeconv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
funcdeconv(image: Image2D, kernel: ImageKernelFunction, radius: number, noise: number = 0): Image2D
```

**See Also:** [`blend`](../b-1/blend.md) · [`centsmooth`](../c/centsmooth.md) · [`cnvxhull`](../c/cnvxhull.md) · [`equalize`](../d-e/equalize.md) · [`funconv`](funconv.md) · [`funmap`](funmap.md) · [`getnoise`](../g/getnoise.md) · [`hist2d`](../h/hist2d.md)
<!-- END GENERATED -->

Deconvolves by a kernel function with a Wiener filter (Mathcad `funcdeconv`).

## Details

- `funcdeconv(image, kernel, radius, noise?)` samples `kernel(dr, dc)` on `-radius..radius`, and deconvolves with the circular-convolution Wiener filter of [`matdeconv`](../m/matdeconv.md); `noise` defaults to `0` (plain inverse filter). The kernel function is normalized to sum 1 first, so a constant kernel deconvolves as the identity.
- A zero kernel sum throws; the output size matches the image.

## Examples

### Basic Examples

```ts
funcdeconv(
  [
    [2, 4],
    [6, 8],
  ],
  function () {
    return 2;
  },
  0
); // => [[2,4],[6,8]]
```

## See Also

[`funconv`](funconv.md) is the forward convolution, and [`matdeconv`](../m/matdeconv.md) takes a matrix kernel.
