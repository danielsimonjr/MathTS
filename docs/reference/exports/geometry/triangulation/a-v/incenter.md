# incenter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/triangulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/triangulation.ts)

**Surfaces:** functions export

**Usage**

```ts
incenter(tr: Triangulation, ids?: readonly number[]): CentersAndRadii
```

**See Also:** [`barycentricToCartesian`](barycentricToCartesian.md) · [`circumcenter`](circumcenter.md) · [`edgeAttachments`](edgeAttachments.md) · [`edges`](edges.md) · [`faceNormal`](faceNormal.md) · [`featureEdges`](featureEdges.md) · [`freeBoundary`](freeBoundary.md) · [`nearestvertex`](nearestvertex.md)
<!-- END GENERATED -->

Incenters and inradii of the triangulation's simplices.

## Details

- `incenter(tr, ids?)` returns `{ centers, radii }`: the incenter coordinates and inradius (inscribed circle or sphere) per simplex, distance-weighted by the face/edge lengths.
- `ids` selects simplex indices; the default covers all simplices.
- Works for 2-D triangles and 3-D triangles and tetrahedra alike; requires a valid `Triangulation` instance.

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
incenter(tr); // => { centers: [[0.7071067811865475, 0.2928932188134525], [0.2928932188134525, 0.7071067811865475]], radii: [0.2928932188134525, 0.2928932188134525] }
```

### Scope

```ts
const tr = triangulation(
  [[0, 1, 2]],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]
);
incenter(tr, [0]); // => { centers: [[0.7071067811865475, 0.2928932188134525]], radii: [0.2928932188134525] }
```

## See Also

[`circumcenter`](circumcenter.md) gives the circumscribed counterparts; [`pointLocation`](pointLocation.md) locates points by simplex ID.
