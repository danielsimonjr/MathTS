# inCircle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
inCircle(aInput: PointInput, bInput: PointInput, cInput: PointInput, dInput: PointInput): -1 | 0 | 1
```

**See Also:** [`barycentricCoordinates`](barycentricCoordinates.md) · [`orient2D`](orient2D.md) · [`orient3D`](orient3D.md) · [`pointInTriangle`](pointInTriangle.md) · [`polygonIsConvex`](polygonIsConvex.md)
<!-- END GENERATED -->

In-circle predicate of a counter-clockwise triangle `(a, b, c)`.

## Details

- `inCircle(a, b, c, d)` returns `+1` when `d` lies strictly inside the circumcircle, `−1` outside, `0` exactly on it.
- The answer is signed by the orientation of `(a, b, c)`: the test assumes a counter-clockwise triangle.
- The predicate is the Delaunay flip criterion — Bowyer–Watson's `circumcircleContains` is exactly this test.

## Examples

### Basic Examples

```ts
inCircle([0, 0], [2, 0], [0, 2], [1, 1]); // => 1
```

`[1, 1]` sits inside the circle through the right triangle's vertices.

### Scope

```ts
inCircle([0, 0], [2, 0], [0, 2], [5, 5]); // => -1
```

### Possible Issues

- A clockwise triangle flips all signs: order the vertices counter-clockwise first, or negate the result.

## See Also

[`circumcircle`](circumcircle.md) gives the circle the predicate tests; [`delaunayTriangulation`](../../shapes/a-n/delaunayTriangulation.md) (shapes) applies it at every insertion.
