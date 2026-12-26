# pointInTriangle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
pointInTriangle(pInput: PointInput, aInput: PointInput, bInput: PointInput, cInput: PointInput): boolean
```

**See Also:** [`barycentricCoordinates`](barycentricCoordinates.md) · [`inCircle`](inCircle.md) · [`orient2D`](orient2D.md) · [`orient3D`](orient3D.md) · [`polygonIsConvex`](polygonIsConvex.md)
<!-- END GENERATED -->

Point-in-or-on-triangle test, for either vertex orientation.

## Details

- `pointInTriangle(p, a, b, c)` is true when `p` lies inside or on the boundary of the triangle, whichever way the vertices are wound.
- A degenerate (collinear) triangle contains no points: everything returns `false`.
- The implementation is orientation products only — three `orient2D` signs — so it is exact up to floating-point cancellation.

## Examples

### Basic Examples

```ts
pointInTriangle([0.2, 0.2], [0, 0], [1, 0], [0, 1]); // => true
```

### Scope

```ts
pointInTriangle([0.8, 0.8], [0, 0], [1, 0], [0, 1]); // => false
```

Beyond the hypotenuse `x + y = 1` the test rejects.

## See Also

[`barycentricCoordinates`](barycentricCoordinates.md) localizes the point inside the simplex; [`pointInPolygon`](../../shapes/p-x/pointInPolygon.md) (shapes) is the polygon-level test.
