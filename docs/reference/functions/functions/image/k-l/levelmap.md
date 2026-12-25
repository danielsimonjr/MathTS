# levelmap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
levelmap(image: NDImage, levels: readonly number[]): NDImage
```

**See Also:** [`blend`](../b-1/blend.md) · [`centsmooth`](../c/centsmooth.md) · [`cnvxhull`](../c/cnvxhull.md) · [`equalize`](../d-e/equalize.md) · [`funcdeconv`](../f/funcdeconv.md) · [`funconv`](../f/funconv.md) · [`funmap`](../f/funmap.md) · [`getnoise`](../g/getnoise.md)
<!-- END GENERATED -->

Remaps the gray levels through a lookup vector (Mathcad `levelmap`).

## Details

- `levelmap(image, levels)` replaces level `g` with `levels[g]`; levels must be integers in `[0, levels.length - 1]`, and any other value throws.
- `levels` must be a 1-D vector; this is the fast path for remapping integer images (0..255) compared to applying a function with [`funmap`](../f/funmap.md).

## Examples

### Basic Examples

```ts
levelmap(
  [
    [0, 1],
    [2, 0],
  ],
  [10, 20, 30]
); // => [[10,20],[30,10]]
```

## See Also

[`funmap`](../f/funmap.md) applies a function to the same role, and [`intlut`](../i-5/intlut.md) is the MATLAB counterpart with rounding and clamping.
