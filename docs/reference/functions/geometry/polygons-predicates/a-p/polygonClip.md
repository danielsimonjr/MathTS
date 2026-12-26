# polygonClip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/polygon-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/polygon-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
polygonClip(subject: readonly Pt[], clipConvex: readonly Pt[]): Pt[]
```

**See Also:** [`earClipping`](earClipping.md) · [`minkowskiSum`](minkowskiSum.md)
<!-- END GENERATED -->

Sutherland–Hodgman clipping of a polygon by a convex clip polygon.

## Details

- `polygonClip(subject, clipConvex)` clips the subject polygon piece by piece against each edge of the convex clip polygon; the clip may arrive in either winding (it is reversed internally when clockwise).
- The result keeps the subject's vertex order and adds intersection vertices along clip edges.
- The clip polygon must be convex; concave clips cut with untested results.
- Degenerate empty intersections return `[]`.

## Examples

### Basic Examples

```ts
polygonClip(
  [
    [1, 0],
    [6, 0],
    [6, 3],
    [1, 3],
  ],
  [
    [0, 0],
    [4, 0],
    [4, 3],
    [0, 3],
  ]
);
// => [[1, 0], [4, 0], [4, 3], [1, 3]]
```

The rectangle extends past the clip square; the overhang drops.

### Scope

```ts
polygonClip(
  [
    [0, 0],
    [4, 0],
    [4, 3],
    [0, 3],
  ],
  [
    [0, 0],
    [4, 0],
    [4, 3],
    [0, 3],
  ]
);
// => [[0, 0], [4, 0], [4, 3], [0, 3]]
```

## See Also

[`polyIntersect`](../../polyshape/p-t/polyIntersect.md) (polyshape) intersects two polyshape surfaces; [`intersectSegments2D`](../../shapes/a-n/intersectSegments2D.md) (shapes) clips segments.
