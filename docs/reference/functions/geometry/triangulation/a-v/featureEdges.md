# featureEdges

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/triangulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/triangulation.ts)

**Surfaces:** functions export

**Usage**

```ts
featureEdges(tr: Triangulation, filterAngle?: number): [number, number][]
```

**See Also:** [`barycentricToCartesian`](barycentricToCartesian.md) · [`circumcenter`](circumcenter.md) · [`edgeAttachments`](edgeAttachments.md) · [`edges`](edges.md) · [`faceNormal`](faceNormal.md) · [`freeBoundary`](freeBoundary.md) · [`incenter`](incenter.md) · [`nearestvertex`](nearestvertex.md)
<!-- END GENERATED -->

Sharp feature edges of a 3-D surface mesh by dihedral angle.

## Details

- `featureEdges(tr, filterAngle?)` returns interior edges `[u, v]` (`u < v`, sorted) whose two incident faces' normal angle strictly exceeds `filterAngle` (default `Math.PI / 6`, 30°, matching MATLAB).
- Boundary edges (one incident face) and smooth edges (small angle) are excluded.
- Requires a 3-D triangular surface triangulation; the angle must be finite and non-negative.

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
featureEdges(tr); // => []
```

A single flat face has no interior edges, so no feature edges.

### Scope

```ts
const tr = triangulation(
  [
    [0, 1, 2],
    [0, 2, 3],
  ],
  [
    [0, 0, 0],
    [1, 0, 0],
    [1, 1, 0],
    [0, 1, 0],
  ]
);
featureEdges(tr); // => []
```

Both coplanar faces share a 0° dihedral angle; no edge is sharp at the default filter.

## See Also

[`faceNormal`](faceNormal.md) supplies the normals the filter compares; [`freeBoundary`](freeBoundary.md) returns open boundary edges.
