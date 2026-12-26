# barycentricToCartesian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/triangulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/triangulation.ts)

**Surfaces:** functions export

**Usage**

```ts
barycentricToCartesian(tr: Triangulation, simplexIds: number | readonly number[], baryCoords: readonly number[] | readonly (readonly number[])[]): number[][]
```

**See Also:** [`circumcenter`](circumcenter.md) · [`edgeAttachments`](edgeAttachments.md) · [`edges`](edges.md) · [`faceNormal`](faceNormal.md) · [`featureEdges`](featureEdges.md) · [`freeBoundary`](freeBoundary.md) · [`incenter`](incenter.md) · [`nearestvertex`](nearestvertex.md)
<!-- END GENERATED -->

Converts barycentric coordinates to Cartesian coordinates in a triangulation.

## Details

- `barycentricToCartesian(tr, simplexIds, baryCoords)` applies the simplex's vertex-coordinate map; `simplexIds` takes one ID or a batch, `baryCoords` one coordinate row or a batch.
- The barycentric components are not renormalized: they are the affine weights as given, so they do not need to sum to 1.
- The inverse direction is `pointLocation` (which reads barycentric coordinates off a query point).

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
barycentricToCartesian(tr, 0, [0.5, 0.5, 0]); // => [[0.5, 0]]
```

Weights `[0.5, 0.5, 0]` put the point at the midpoint of the simplex's first edge.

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
barycentricToCartesian(
  tr,
  [0, 1],
  [
    [1 / 3, 1 / 3, 1 / 3],
    [1 / 3, 1 / 3, 1 / 3],
  ]
);
// => [[0.6666666666666666, 0.3333333333333333], [0.3333333333333333, 0.6666666666666666]]
```

### Possible Issues

- Weights that do not sum to `1` extrapolate outside the simplex instead of an error.

## See Also

[`pointLocation`](pointLocation.md) converts a Cartesian point the other way.
