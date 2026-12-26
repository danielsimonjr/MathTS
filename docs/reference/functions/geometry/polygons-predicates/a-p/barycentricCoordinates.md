# barycentricCoordinates

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
barycentricCoordinates(p: Pt, a: Pt, b: Pt, c: Pt): Weights
barycentricCoordinates(p: VectorMatrix, a: PointInput, b: PointInput, c: PointInput): OutputMatrix
barycentricCoordinates(pInput: PointInput, aInput: PointInput, bInput: PointInput, cInput: PointInput): Weights | OutputMatrix
```

**See Also:** [`inCircle`](inCircle.md) · [`orient2D`](orient2D.md) · [`orient3D`](orient3D.md) · [`pointInTriangle`](pointInTriangle.md) · [`polygonIsConvex`](polygonIsConvex.md)
<!-- END GENERATED -->

Barycentric coordinates of a point in a 2-D triangle `(a, b, c)`.

## Details

- `barycentricCoordinates(p, a, b, c)` returns the weights `[u, v, w]` with `p = u·a + v·b + w·c` and `u + v + w = 1`.
- A degenerate triangle (zero determinant) throws `barycentricCoordinates: degenerate triangle`.
- Coordinates outside `[0, 1]` are valid output: they mean the point lies outside the triangle, in the direction the negative weight names.
- Matrix-shaped query points give matrix-shaped results.

## Examples

### Basic Examples

```ts
barycentricCoordinates([0.5, 0.5], [0, 0], [1, 0], [0, 1]); // => [0, 0.5, 0.5]
```

The midpoint of the opposite edge carries all weight on `b` and `c`.

## See Also

[`pointLocation`](../../triangulation/a-v/pointLocation.md) (triangulation) extends the same coordinates over a full triangulation; [`pointInTriangle`](pointInTriangle.md) answers the inside question only.
