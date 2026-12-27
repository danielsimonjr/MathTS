# vertexAttachments

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/triangulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/triangulation.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexAttachments(tr: Triangulation, vertexIds?: readonly number[]): number[][]
```

**See Also:** [`barycentricToCartesian`](barycentricToCartesian.md) · [`circumcenter`](circumcenter.md) · [`edgeAttachments`](edgeAttachments.md) · [`edges`](edges.md) · [`faceNormal`](faceNormal.md) · [`featureEdges`](featureEdges.md) · [`freeBoundary`](freeBoundary.md) · [`incenter`](incenter.md)
<!-- END GENERATED -->

Simplices attached to each queried vertex.

## Details

- `vertexAttachments(tr, vertexIds?)` returns, per queried vertex, the sorted indices of every simplex containing it; omitting `vertexIds` covers all vertices.
- A vertex used by no simplex returns an empty list.
- Accepts a `Triangulation` instance; type errors otherwise.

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
vertexAttachments(tr); // => [[0, 1], [0], [0, 1], [1]]
```

### Scope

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
vertexAttachments(tr, [0]); // => [[0, 1]]
```

Vertex 0 belongs to both simplices.

## See Also

[`edgeAttachments`](edgeAttachments.md) is the per-edge counterpart; [`triangulationIsConnected`](triangulationIsConnected.md) tests vertex adjacency.
