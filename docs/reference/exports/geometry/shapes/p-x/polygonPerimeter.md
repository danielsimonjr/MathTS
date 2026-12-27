# polygonPerimeter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/extended.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/extended.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
polygonPerimeter(verticesInput: NativeMatrixInput<number[][]>): f64
```

**See Also:** [`area`](../a-n/area.md) · [`centroid`](../a-n/centroid.md) · [`chebyshevDistance`](../a-n/chebyshevDistance.md) · [`coordinateTransform`](../a-n/coordinateTransform.md) · [`delaunayTriangulation`](../a-n/delaunayTriangulation.md) · [`kdTree`](../a-n/kdTree.md) · [`kdTreeNearest`](../a-n/kdTreeNearest.md) · [`manhattanDistance`](../a-n/manhattanDistance.md)
<!-- END GENERATED -->

Perimeter of an ordered 2-D polygon: the sum of its edge lengths.

## Details

- Sums `distance2D` over consecutive vertex pairs, closing the loop from the last vertex back to the first.
- Fewer than 2 vertices return `0`.
- The result is orientation-independent; open outlines (first vertex not repeated) still close through `% n`.

## Examples

### Basic Examples

```ts
polygonPerimeter([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]); // => 14
```

The 4×3 rectangle perimeter is `2·(4 + 3) = 14`.

### Scope

```ts
polygonPerimeter([
  [0, 0],
  [3, 4],
]); // => 10
```

Two points close back and forth: `2 · 5 = 10`.

## See Also

[`polygonArea`](polygonArea.md) is the enclosed surface; [`distance2D`](../a-n/distance2D.md) measures each edge.
