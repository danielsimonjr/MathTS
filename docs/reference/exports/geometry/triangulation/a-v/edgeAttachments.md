# edgeAttachments

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/triangulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/triangulation.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeAttachments(tr: Triangulation, edgesInput: readonly number[] | readonly (readonly number[])[]): number[][]
```

**See Also:** [`barycentricToCartesian`](barycentricToCartesian.md) · [`circumcenter`](circumcenter.md) · [`edges`](edges.md) · [`faceNormal`](faceNormal.md) · [`featureEdges`](featureEdges.md) · [`freeBoundary`](freeBoundary.md) · [`incenter`](incenter.md) · [`nearestvertex`](nearestvertex.md)
<!-- END GENERATED -->

Simplices sharing each queried edge.

## Details

- `edgeAttachments(tr, edgesInput)` takes one edge `[u, v]` or a batch and returns the sorted indices of every simplex whose vertex set contains the edge pair (in any position).
- An edge no simplex uses returns an empty list.
- The pair order does not matter: the lookup keys the unordered pair.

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
edgeAttachments(tr, [0, 2]); // => [[0, 1]]
edgeAttachments(tr, [
  [2, 0],
  [0, 1],
  [1, 3],
]); // => [[0, 1], [0], []]
```

Both triangles use the diagonal from 0 to 2. The reversed pair gives the same two indices, a boundary edge has one triangle, and the other diagonal has none.

## See Also

[`vertexAttachments`](vertexAttachments.md) is the per-vertex counterpart; [`edges`](edges.md) lists every edge first.
