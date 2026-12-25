# cnvxhull

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-mathcad/matrix-image-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-mathcad/matrix-image-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
cnvxhull(image: Image2D): Image2D
```

**See Also:** [`blend`](../b-1/blend.md) · [`centsmooth`](centsmooth.md) · [`equalize`](../d-e/equalize.md) · [`funcdeconv`](../f/funcdeconv.md) · [`funconv`](../f/funconv.md) · [`funmap`](../f/funmap.md) · [`getnoise`](../g/getnoise.md) · [`hist2d`](../h/hist2d.md)
<!-- END GENERATED -->

Filled convex hull of the foreground of a binary image (Mathcad `cnvxhull`).

## Details

- `cnvxhull(image)` returns a binary `0`/`1` image with a pixel set when its centre is inside or on the convex hull of the foreground pixel centres.
- A pixel belongs to the hull when its centre falls inside or on the hull boundary of the foreground pixel-centre point set; `convexHull` in the geometry package gives the hull of a point list.
- Nonzero values are foreground.

## Examples

### Basic Examples

Four corners fill to the full square.

```ts
cnvxhull([
  [1, 0, 1],
  [0, 0, 0],
  [1, 0, 1],
]); // => [[1,1,1],[1,1,1],[1,1,1]]
```

## See Also

[`convexHull`](../../../geometry/hulls-tessellation/a-v/convexHull.md) gives the convex hull of a point list.
