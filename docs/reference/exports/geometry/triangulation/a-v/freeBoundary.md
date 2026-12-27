# freeBoundary

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/triangulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/triangulation.ts)

**Surfaces:** functions export

**Usage**

```ts
freeBoundary(tr: Triangulation): number[][]
```

**See Also:** [`barycentricToCartesian`](barycentricToCartesian.md) · [`circumcenter`](circumcenter.md) · [`edgeAttachments`](edgeAttachments.md) · [`edges`](edges.md) · [`faceNormal`](faceNormal.md) · [`featureEdges`](featureEdges.md) · [`incenter`](incenter.md) · [`nearestvertex`](nearestvertex.md)
<!-- END GENERATED -->

Boundary facets used by exactly one simplex.

## Details

- `freeBoundary(tr)` returns the facets that belong to exactly one simplex: boundary edges for 2-D triangles, boundary triangles of tetrahedra, and the open edge of single-layer sheets in 3-D.
- For 2-D triangles the directed edge order of each simplex is preserved; for larger simplices facets are keyed canonically (sorted vertex indices).
- Duplicated coincident topology is not merged; each simplex counts its own facets in the tally.

## Examples

### Basic Examples

```ts
const tr = triangulation(
  [
    [0, 1, 2],
    [0, 2, 3],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]
);
freeBoundary(tr); // => [[0, 1], [1, 2], [2, 3], [3, 0]]
```

The interior diagonal `[0, 2]` does not appear — two simplices use it.

## See Also

[`edges`](edges.md) lists every edge including interior ones; [`featureEdges`](featureEdges.md) filters by sharpness in 3-D.
