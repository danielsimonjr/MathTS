# area

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/extended.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/extended.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
area(shape: Shape): f64
```

**See Also:** [`centroid`](centroid.md) · [`chebyshevDistance`](chebyshevDistance.md) · [`coordinateTransform`](coordinateTransform.md) · [`delaunayTriangulation`](delaunayTriangulation.md) · [`kdTree`](kdTree.md) · [`kdTreeNearest`](kdTreeNearest.md) · [`manhattanDistance`](manhattanDistance.md) · [`minkowskiDistance`](minkowskiDistance.md)
<!-- END GENERATED -->

Area of a shape descriptor: circle, triangle, polygon or rectangle.

## Details

- Takes a `{ type, ... }` shape object. Supported types: `circle` (needs `radius`), `rectangle` (needs `width` and `height`), `triangle` (needs three `vertices`), `polygon` (needs an ordered `vertices` list).
- The triangle and polygon branches delegate to `triangleArea` and `polygonArea`; orientation is irrelevant because both use the unsigned shoelace area.
- An unsupported `type` throws.

## Examples

### Basic Examples

```ts
area({ type: 'circle', radius: 1 }); // => 3.141592653589793
area({ type: 'rectangle', width: 3, height: 4 }); // => 12
```

### Scope

```ts
area({
  type: 'triangle',
  vertices: [
    [0, 0],
    [4, 0],
    [0, 3],
  ],
}); // => 6
area({
  type: 'polygon',
  vertices: [
    [0, 0],
    [4, 0],
    [4, 3],
    [0, 3],
  ],
}); // => 12
```

## See Also

[`polygonArea`](../p-x/polygonArea.md) and [`triangleArea`](../p-x/triangleArea.md) are the direct numeric forms; [`polygonPerimeter`](../p-x/polygonPerimeter.md) is the boundary length.
