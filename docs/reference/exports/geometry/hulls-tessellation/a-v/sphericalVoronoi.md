# sphericalVoronoi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/hulls-tessellation/spherical-voronoi.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/hulls-tessellation/spherical-voronoi.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sphericalVoronoi(pointsInput: NativeMatrixInput<number[][]>, radius?: number, center?: number[]): SphericalVoronoiResult
```

<!-- END GENERATED -->

Spherical Voronoi diagram over points on a sphere.

## Details

- `sphericalVoronoi(points)` takes 3-D points on a sphere and returns `{ vertices, regions, areas }`.
- The convex hull **is** the spherical Delaunay triangulation; each Voronoi vertex is a hull facet's circumcenter projected onto the sphere, each region an ordered ring of vertex indices per generator, and `areas` the geodesic (surface) area per cell.
- Region areas sum to the full sphere surface `4πr²`; this and the vertex count `2N − 4` are pinned against `scipy.spatial.SphericalVoronoi` in the package's oracle test.
- All input points must lie on a common sphere; degenerate configurations follow the `convexHull3D` diagnostics.

## Examples

### Basic Examples

```ts
const sv = sphericalVoronoi([
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
  [0, 0, -1],
]);
sv.vertices.length; // => 4
```

For `N = 4` generators the vertex count is `2N − 4 = 4`.

### Scope

```ts
const sv = sphericalVoronoi([
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
  [0, 0, -1],
]);
sv.areas.reduce((s, x) => s + x, 0); // => 12.566370614359172
```

The four cells cover the unit sphere: `4π ≈ 12.566`.

## See Also

[`convexHull`](convexHull.md) supplies the hull the diagram consumes; [`voronoi`](voronoi.md) (hulls-tessellation) is the planar 2-D form.
