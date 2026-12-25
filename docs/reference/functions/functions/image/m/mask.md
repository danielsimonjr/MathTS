# mask

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
mask(image: NDImage, maskImage: NDImage): NDImage
```

**See Also:** [`blend`](../b-1/blend.md) · [`centsmooth`](../c/centsmooth.md) · [`cnvxhull`](../c/cnvxhull.md) · [`equalize`](../d-e/equalize.md) · [`funcdeconv`](../f/funcdeconv.md) · [`funconv`](../f/funconv.md) · [`funmap`](../f/funmap.md) · [`getnoise`](../g/getnoise.md)
<!-- END GENERATED -->

Keeps the pixels where the mask is nonzero and sets the others to 0 (Mathcad `mask`).

## Details

- `mask(image, maskImage)` returns `image` where `maskImage` entries are nonzero (any nonzero value, including negative, counts as foreground) and `0` elsewhere.
- The two images must have the same shape; shapeless mismatch throws.

## Examples

### Basic Examples

```ts
mask(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [1, 0],
    [0, 1],
  ]
); // => [[1,0],[0,4]]
```

## See Also

[`replaceGray`](../r/replaceGray.md) rewrites pixel values by range instead of by mask.
