# convexHull2D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/spatial-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/spatial-queries.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
convexHull2D(pointsInput: NativeMatrixInput<number[][]>): number[][]
```

**See Also:** [`pointInPolygon`](../p-x/pointInPolygon.md)
<!-- END GENERATED -->

Convex hull of 2-D points by Andrew's monotone chain, as coordinate arrays in CCW order.

## Details

- Returns hull **vertices as coordinates**, sorted along the lower then the upper chain.
- Collinear points are dropped: the cross-product test pops any point that does not turn strictly left (`<= 0`).
- With one or two input points the function returns a copy of the points unchanged.
- The structured hull API with face indices and area is `convexHull` in `hulls-tessellation` — this is the coordinate-array form.

## Examples

### Basic Examples

```ts
convexHull2D([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
  [2, 1],
]); // => [[0, 0], [4, 0], [4, 3], [0, 3]]
```

The interior point `[2, 1]` is not part of the hull.

### Scope

```ts
convexHull2D([[1, 1]]); // => [[1, 1]]
```

A single point is returned unchanged.

### Properties and Relations

The hull output is in counter-clockwise order, which `polygonArea` consumes directly:

```ts
polygonArea(
  convexHull2D([
    [0, 0],
    [4, 0],
    [4, 3],
    [0, 3],
    [2, 1],
  ])
); // => 12
```

## See Also

[`convexHull`](../../hulls-tessellation/a-v/convexHull.md) (hulls-tessellation) returns indices and measures; [`convexHull3D`](convexHull3D.md) is the 3-D counterpart.
