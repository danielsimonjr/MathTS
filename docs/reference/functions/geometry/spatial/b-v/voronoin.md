# voronoin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/spatial/voronoi-nd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/spatial/voronoi-nd.ts)

**Surfaces:** functions export

**Usage**

```ts
voronoin(pointsInput: NativeMatrixInput<number[][]>): VoronoinResult
```

<!-- END GENERATED -->

MATLAB-parity `voronoin`: N-D Voronoi vertices and regions.

## Details

- Returns `{ vertices, regions }` in MATLAB convention: vertex index `0` is the point at infinity (`[Infinity, …, Infinity]`), finite circumcenters occupy indices `1..m`.
- `regions[i]` lists the vertex indices of the cell of input point `i`; a region containing `0` is unbounded.
- Vertices are the circumcenters of the Delaunay simplices of the generator set (the exact dual).
- The structured SciPy-parity class with `ridge_points` and `ridge_vertices` is `Voronoi` (no page of its own).

## Examples

### Basic Examples

```ts
const v = voronoin([
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
]);
v.regions; // => [[0, 1, 2], [0, 1], [0, 1, 2], [0, 2]]
v.regions[1]; // => [0, 1]
```

Every region starts at `0`, the vertex at infinity: all four cells of a square set are open.

## See Also

[`delaunayn`](delaunayn.md) and [`convhulln`](convhulln.md) are the other MATLAB-parity wrappers; [`voronoi`](../../hulls-tessellation/a-v/voronoi.md) (hulls-tessellation) and [`voronoiDiagram`](../../shapes/p-x/voronoiDiagram.md) (shapes) are the 2-D forms.
