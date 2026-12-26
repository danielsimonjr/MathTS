# circumcenter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/triangulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/triangulation.ts)

**Surfaces:** functions export

**Usage**

```ts
circumcenter(tr: Triangulation, ids?: readonly number[]): CentersAndRadii
circumcenter(a: readonly number[], b: readonly number[], c: readonly number[], d?: readonly number[]): { center: number[]; radius: number; } | null
```

**See Also:** [`barycentricToCartesian`](barycentricToCartesian.md) · [`edgeAttachments`](edgeAttachments.md) · [`edges`](edges.md) · [`faceNormal`](faceNormal.md) · [`featureEdges`](featureEdges.md) · [`freeBoundary`](freeBoundary.md) · [`incenter`](incenter.md) · [`nearestvertex`](nearestvertex.md)
<!-- END GENERATED -->

Circumcenters and circumradii of simplices or of a raw triangle.

## Details

- Overloads: `circumcenter(tr, ids?)` returns `{ centers, radii }` per simplex of a `Triangulation`; `circumcenter(a, b, c)` returns `{ center, radius }` for one 2-D or 3-D triangle from vertex coordinates; adding a fourth vertex `d` gives the circumsphere of a tetrahedron.
- Degenerate input (collinear or coplanar vertices) returns `null` in the raw-vertex form.
- In the triangulation form `ids` selects simplex indices; the default covers all.

## Examples

### Basic Examples

```ts
circumcenter([0, 0], [2, 0], [0, 2]); // => { center: [1, 1], radius: 1.4142135623730951 }
```

The right triangle's circumcenter sits on the hypotenuse midpoint.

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
circumcenter(tr); // => { centers: [[0.5, 0.5], [0.5, 0.5]], radii: [0.7071067811865476, 0.7071067811865476] }
```

Both triangles of the unit square share the center circumcenter.

## See Also

[`incenter`](incenter.md) gives the inscribed counterparts; [`circumcircle`](../../polygons-predicates/a-p/circumcircle.md) (polygons-predicates) exposes the raw 2-D circle.
