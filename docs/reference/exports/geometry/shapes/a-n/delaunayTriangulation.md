# delaunayTriangulation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/extended.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/extended.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
delaunayTriangulation(pointsInput: NativeMatrixInput<number[][]>): number[][]
```

**See Also:** [`area`](area.md) · [`centroid`](centroid.md) · [`chebyshevDistance`](chebyshevDistance.md) · [`coordinateTransform`](coordinateTransform.md) · [`kdTree`](kdTree.md) · [`kdTreeNearest`](kdTreeNearest.md) · [`manhattanDistance`](manhattanDistance.md) · [`minkowskiDistance`](minkowskiDistance.md)
<!-- END GENERATED -->

Delaunay triangulation of 2-D points by the Bowyer–Watson algorithm, as vertex-index triangles.

## Details

- Returns an array of `[i, j, k]` triangles indexing the input points.
- Super-triangle vertices (indices `n..n+2`) are removed before the result, so all indices stay inside the input.
- With fewer than 3 points the result is `[]`.
- The implementation stays on the pure JS Bowyer–Watson path: the retired native-WASM `delaunay_wasm` kernel returned bogus triangle counts and is disabled, and the AssemblyScript binary exports no Delaunay kernel.
- For most point sets (including all point counts up through the test suites) this is equivalent to the structured `delaunay` engine of `hulls-tessellation`.

## Examples

### Basic Examples

```ts
delaunayTriangulation([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]); // => [[0, 1, 2], [0, 2, 3]]
```

### Scope

```ts
delaunayTriangulation([
  [0, 0],
  [1, 1],
]); // => []
```

Fewer than three points triangulate to nothing.

## See Also

[`voronoiDiagram`](../p-x/voronoiDiagram.md) is the dual diagram; [`delaunayn`](../../spatial/b-v/delaunayn.md) (`spatial`) is the MATLAB-parity wrapper; [`delaunay`](../../hulls-tessellation/a-v/delaunay.md) (hulls-tessellation) is the structured engine.
