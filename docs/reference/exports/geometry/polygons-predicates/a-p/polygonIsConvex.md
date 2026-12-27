# polygonIsConvex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
polygonIsConvex(vertices: NativeMatrixInput<readonly Pt[]>): boolean
```

**See Also:** [`barycentricCoordinates`](barycentricCoordinates.md) · [`inCircle`](inCircle.md) · [`orient2D`](orient2D.md) · [`orient3D`](orient3D.md) · [`pointInTriangle`](pointInTriangle.md)
<!-- END GENERATED -->

Convexity of an ordered 2-D polygon.

## Details

- `polygonIsConvex(vertices)` returns `true` when all non-zero turns of the outline share one sign; at least three vertices are required and fewer return `false`.
- Collinear vertices are allowed (their zero turns are ignored).
- Orientation does not matter: both windings classify the same way.
- Self-intersecting outlines generally return `false` because the turns go both ways.

## Examples

### Basic Examples

```ts
polygonIsConvex([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
]); // => true
```

### Scope

```ts
polygonIsConvex([
  [0, 0],
  [4, 0],
  [4, 3],
  [2, 1],
  [0, 3],
]); // => false
```

The notched polygon has one reflex turn.

## See Also

[`convexHull2D`](../../shapes/a-n/convexHull2D.md) (shapes) hulls the non-convex case; [`pointInPolygon`](../../shapes/p-x/pointInPolygon.md) (shapes) tests membership either way.
