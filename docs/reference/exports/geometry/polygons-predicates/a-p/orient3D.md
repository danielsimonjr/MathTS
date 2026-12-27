# orient3D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
orient3D(aInput: PointInput, bInput: PointInput, cInput: PointInput, dInput: PointInput): -1 | 0 | 1
```

**See Also:** [`barycentricCoordinates`](barycentricCoordinates.md) · [`inCircle`](inCircle.md) · [`orient2D`](orient2D.md) · [`pointInTriangle`](pointInTriangle.md) · [`polygonIsConvex`](polygonIsConvex.md)
<!-- END GENERATED -->

Orientation sign of a 3-D tetrahedron `(a, b, c, d)`.

## Details

- Returns the sign of `det([b−a, c−a, d−a])`: `+1` when `d` sits above the oriented plane of `a, b, c` (right-hand rule), `−1` below, `0` coplanar.
- The determinant is computed from the raw differences; the predicate is the 3-D building block of QuickHull orientation.

## Examples

### Basic Examples

```ts
orient3D([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]); // => 1
```

### Scope

```ts
orient3D([0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, -1]); // => -1
```

A point below the xy-plane flips the sign.

## See Also

[`orient2D`](orient2D.md) is the planar counterpart; [`convexHull3D`](../../shapes/a-n/convexHull3D.md) (shapes) consumes this predicate.
