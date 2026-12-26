# edges

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/triangulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/triangulation.ts)

**Surfaces:** functions export

**Usage**

```ts
edges(tr: Triangulation): [number, number][]
```

**See Also:** [`barycentricToCartesian`](barycentricToCartesian.md) · [`circumcenter`](circumcenter.md) · [`edgeAttachments`](edgeAttachments.md) · [`faceNormal`](faceNormal.md) · [`featureEdges`](featureEdges.md) · [`freeBoundary`](freeBoundary.md) · [`incenter`](incenter.md) · [`nearestvertex`](nearestvertex.md)
<!-- END GENERATED -->

Unique sorted edges of a triangulation.

## Details

- `edges(tr)` returns every undirected edge `[u, v]` with `u < v` over all simplices, sorted lexicographically and deduplicated.
- Requires a `Triangulation` instance; type errors otherwise.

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
edges(tr); // => [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3]]
```

The two triangles share edge `[0, 2]`, so it appears once.

## See Also

[`freeBoundary`](freeBoundary.md) keeps only the boundary edges; [`featureEdges`](featureEdges.md) filters 3-D edges by dihedral angle.
