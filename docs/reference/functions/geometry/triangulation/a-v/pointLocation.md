# pointLocation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/triangulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/triangulation.ts)

**Surfaces:** functions export

**Usage**

```ts
pointLocation(tr: Triangulation, queryPoints: readonly number[] | readonly (readonly number[])[], tol?: number): PointLocationResult
```

**See Also:** [`barycentricToCartesian`](barycentricToCartesian.md) · [`circumcenter`](circumcenter.md) · [`edgeAttachments`](edgeAttachments.md) · [`edges`](edges.md) · [`faceNormal`](faceNormal.md) · [`featureEdges`](featureEdges.md) · [`freeBoundary`](freeBoundary.md) · [`incenter`](incenter.md)
<!-- END GENERATED -->

Locates query points in a triangulation with barycentric coordinates.

## Details

- `pointLocation(tr, queryPoints, tol?)` returns `{ ids, barycentric }`: the enclosing simplex ID per query (or `null` when the point is outside every simplex) and its barycentric coordinates.
- Out-of-simplex points give `null` and NaN barycentric rows.
- The tolerance governs the boundary: a point within it counts as on the enclosing simplex (default `1e-11`).
- Queries accept one point or a batch; every point must match the triangulation's dimension.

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
pointLocation(tr, [0.5, 0.5]); // => { ids: [0], barycentric: [[0.5, 0, 0.5]] }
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
pointLocation(tr, [
  [0.5, 0.5],
  [5, 5],
]); // => { ids: [0, NaN], barycentric: [[0.5, 0, 0.5], [NaN, NaN, NaN]] }
```

The outside point reports `NaN` (rendered `null` in JSON) and NaN coordinates.

## See Also

[`tsearchn`](tsearchn.md) wraps the same search over raw arrays; [`nearestvertex`](nearestvertex.md) finds the closest vertex instead.
