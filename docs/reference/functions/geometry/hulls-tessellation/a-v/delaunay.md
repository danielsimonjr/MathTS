# delaunay

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/hulls-tessellation/delaunay.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/hulls-tessellation/delaunay.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
delaunay(pointsInput: NativeMatrixInput<number[][]>): DelaunayResult
```

<!-- END GENERATED -->

Delaunay triangulation as a structured result.

## Details

- `delaunay(points)` returns `{ simplices }` where each simplex is a triple of 0-based input indices; empty for fewer than three points.
- Bowyer–Watson in 2-D shares the same path as `delaunayTriangulation` (shapes) — all point indices stay inside the input, the super-triangle vertices are removed first.
- For concave point sets and collinear duplicates the result may include triangles spanning the convex hull; alpha filtering goes through `alphaShape`.

## Examples

### Basic Examples

```ts
const d = delaunay([
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
  [1, 1],
]);
d.simplices; // => [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]
```

Every triangle of the square set contains the center point at index 4.

## See Also

[`voronoi`](voronoi.md) computes the dual diagram; [`delaunayn`](../../spatial/b-v/delaunayn.md) (spatial) is the MATLAB-parity N-D wrapper.
