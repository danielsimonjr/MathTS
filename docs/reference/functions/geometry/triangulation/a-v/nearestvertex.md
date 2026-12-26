# nearestvertex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/triangulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/triangulation.ts)

**Surfaces:** functions export

**Usage**

```ts
nearestvertex(tr: Triangulation, queryPoints: readonly number[] | readonly (readonly number[])[]): NearestVertexResult
```

**See Also:** [`barycentricToCartesian`](barycentricToCartesian.md) · [`circumcenter`](circumcenter.md) · [`edgeAttachments`](edgeAttachments.md) · [`edges`](edges.md) · [`faceNormal`](faceNormal.md) · [`featureEdges`](featureEdges.md) · [`freeBoundary`](freeBoundary.md) · [`incenter`](incenter.md)
<!-- END GENERATED -->

Nearest vertex ID and distance for query points.

## Details

- `nearestvertex(tr, queryPoints)` returns `{ ids, distances }` with the nearest vertex index and Euclidean distance per query point, via a k-d tree built lazily from the triangulation's points.
- Accepts one query point or a batch; every point must match the triangulation's dimension.
- The distance is to the closest vertex, not to the enclosing surface.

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
nearestvertex(tr, [[1.9, 0.9]]); // => { ids: [2], distances: [0.9055385138137416] }
```

The closest vertex to `[1.9, 0.9]` is vertex 2 at `[1, 1]`.

## See Also

[`pointLocation`](pointLocation.md) checks enclosure; [`nearestNeighbor`](../../shapes/a-n/nearestNeighbor.md) (shapes) is the free point-set form.
