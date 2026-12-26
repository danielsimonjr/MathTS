# faceNormal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/triangulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/triangulation.ts)

**Surfaces:** functions export

**Usage**

```ts
faceNormal(tr: Triangulation, ids?: readonly number[]): number[][]
```

**See Also:** [`barycentricToCartesian`](barycentricToCartesian.md) · [`circumcenter`](circumcenter.md) · [`edgeAttachments`](edgeAttachments.md) · [`edges`](edges.md) · [`featureEdges`](featureEdges.md) · [`freeBoundary`](freeBoundary.md) · [`incenter`](incenter.md) · [`nearestvertex`](nearestvertex.md)
<!-- END GENERATED -->

Unit normal of each 3-D triangular face.

## Details

- `faceNormal(tr, ids?)` requires a 3-D triangular surface triangulation (2-D or tetrahedral input throws).
- The normal is the cross product of two edges normalized to unit length; a zero-area face gives `[NaN, NaN, NaN]`.
- Orientation follows the connectivity order: counter-clockwise as stored gives the outward direction for consistently wound faces.
- `ids` selects face indices; out-of-range indices throw.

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
faceNormal(tr); // => [[0, 0, 1]]
```

The face in the xy-plane with counter-clockwise vertices faces `+z`.

## See Also

[`vertexNormal`](vertexNormal.md) averages incident faces per vertex; [`featureEdges`](featureEdges.md) compares face normals across shared edges.
