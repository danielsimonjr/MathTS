# hist2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
hist2d(x: NDImage, y: NDImage, bins: number | readonly [number, number] = 10, ranges?: readonly [readonly [number, number], readonly [number, number]]): Hist2dResult
```

**See Also:** [`blend`](../b-1/blend.md) · [`centsmooth`](../c/centsmooth.md) · [`cnvxhull`](../c/cnvxhull.md) · [`equalize`](../d-e/equalize.md) · [`funcdeconv`](../f/funcdeconv.md) · [`funconv`](../f/funconv.md) · [`funmap`](../f/funmap.md) · [`getnoise`](../g/getnoise.md)
<!-- END GENERATED -->

Joint histogram of the pixel values of two images (Mathcad `hist2d`).

## Details

- `hist2d(x, y, bins?, ranges?)` returns `{ counts, xEdges, yEdges }` where `counts[i][j]` counts pixel pairs that land in bin `i` of `x` and bin `j` of `y`.
- `bins` is one number for both axes or a `[nx, ny]` pair (default 10); `ranges` fixes one range per image, otherwise each image uses its own `[min, max]` (a constant image uses `v ± 0.5`).
- The images must have the same shape, and non-finite values throw under an automatic range.

## Examples

### Basic Examples

```ts
hist2d(
  [
    [0, 1, 2],
    [1, 2, 3],
  ],
  [
    [0, 2, 4],
    [2, 4, 6],
  ],
  2
); // => {"counts":[[3,0],[0,3]],"xEdges":[0,1.5,3],"yEdges":[0,3,6]}
```

## See Also

[`imhist`](../i-4/imhist.md) histograms one image.
