# centroid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/extended.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/extended.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
centroid(verticesInput: NativeMatrixInput<number[][]>): number[]
```

**See Also:** [`area`](area.md) · [`chebyshevDistance`](chebyshevDistance.md) · [`coordinateTransform`](coordinateTransform.md) · [`delaunayTriangulation`](delaunayTriangulation.md) · [`kdTree`](kdTree.md) · [`kdTreeNearest`](kdTreeNearest.md) · [`manhattanDistance`](manhattanDistance.md) · [`minkowskiDistance`](minkowskiDistance.md)
<!-- END GENERATED -->

Centroid of a polygon by the shoelace (triangle-decomposition) formula.

## Details

- Vertices are `[x, y]` pairs in traversal order (either orientation works).
- With one or two vertices the centroid is just the average of the points.
- A polygon that closes on itself with zero signed area makes the division `1/0` yield NaN or Infinity — the function does not detect self-intersection.
- Works for concave outlines but not self-crossing ones.

## Examples

### Basic Examples

```ts
centroid([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]); // => [2, 1.5]
```

### Scope

```ts
centroid([
  [0, 0],
  [4, 0],
  [0, 3],
]); // => [1.3333333333333333, 1]
```

For a triangle this is the average of the three vertices.

### Possible Issues

- A degenerate polygon (zero signed area) produces non-finite components rather than an error.

## See Also

[`polygonArea`](../p-x/polygonArea.md) computes the area the centroid divides; [`massProperties`](../../polygons-predicates/a-p/massProperties.md) extends both to moments of inertia.
