# funconv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
funconv(image: Image2D, kernel: ImageKernelFunction, radius: number, options: MatconvOptions = {}): Image2D
```

**See Also:** [`blend`](../b-1/blend.md) · [`centsmooth`](../c/centsmooth.md) · [`cnvxhull`](../c/cnvxhull.md) · [`equalize`](../d-e/equalize.md) · [`funcdeconv`](funcdeconv.md) · [`funmap`](funmap.md) · [`getnoise`](../g/getnoise.md) · [`hist2d`](../h/hist2d.md)
<!-- END GENERATED -->

Convolves a 2-D image with a kernel given as a function of the pixel offset (Mathcad `funconv`).

## Details

- `funconv(image, kernel, radius, options?)` samples `kernel(dr, dc)` on the offsets `-radius..radius`, normalizes the sampled grid to sum 1, and convolves like [`matconv`](../m/matconv.md).
- A kernel whose sampled values sum to 0 throws, as does a negative or non-integer `radius`.
- Options `{ mode, cval }` match [`matconv`](../m/matconv.md) exactly.

## Examples

### Basic Examples

A 3x3 uniform kernel over a delta gives the kernel pattern.

```ts
funconv(
  [
    [0, 0, 0],
    [0, 9, 0],
    [0, 0, 0],
  ],
  function () {
    return 1;
  },
  1
); // => [[1,1,1],[1,1,1],[1,1,1]]
```

## See Also

[`matconv`](../m/matconv.md) takes the kernel as a matrix, and [`funcdeconv`](funcdeconv.md) inverts a function kernel.
