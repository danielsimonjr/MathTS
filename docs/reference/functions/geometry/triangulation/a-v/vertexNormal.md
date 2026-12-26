# vertexNormal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/triangulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/triangulation.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexNormal(tr: Triangulation, ids?: readonly number[]): number[][]
```

**See Also:** [`barycentricToCartesian`](barycentricToCartesian.md) · [`circumcenter`](circumcenter.md) · [`edgeAttachments`](edgeAttachments.md) · [`edges`](edges.md) · [`faceNormal`](faceNormal.md) · [`featureEdges`](featureEdges.md) · [`freeBoundary`](freeBoundary.md) · [`incenter`](incenter.md)
<!-- END GENERATED -->

Corner-angle-weighted unit normal per vertex of a 3-D surface mesh.

## Details

- `vertexNormal(tr, ids?)` accumulates each incident face's unit normal weighted by the angle the vertex subtends, then renormalizes — area-independent corner-angle weighting.
- Faces with zero area contribute nothing; an isolated vertex (no incident face, or angles canceling) gives `[NaN, NaN, NaN]`.
- Requires a 3-D triangular surface triangulation; `ids` selects a subset of vertex indices.

## Examples

### Basic Examples

```ts
const tr = triangulation(
  [[0, 1, 2]],
  [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
  ]
);
vertexNormal(tr); // => [[0, 0, 1], [0, 0, 1], [0, 0, 1]]
```

Every vertex of a flat face carries the face's normal.

## See Also

[`faceNormal`](faceNormal.md) gives the per-face plain normal; [`featureEdges`](featureEdges.md) detects where normals disagree across an edge.
