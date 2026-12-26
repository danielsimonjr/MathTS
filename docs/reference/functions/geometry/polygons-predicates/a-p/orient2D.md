# orient2D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/polygons-predicates/predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/polygons-predicates/predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
orient2D(aInput: PointInput, bInput: PointInput, cInput: PointInput): -1 | 0 | 1
```

**See Also:** [`barycentricCoordinates`](barycentricCoordinates.md) · [`inCircle`](inCircle.md) · [`orient3D`](orient3D.md) · [`pointInTriangle`](pointInTriangle.md) · [`polygonIsConvex`](polygonIsConvex.md)
<!-- END GENERATED -->

Orientation sign of a 2-D point triple.

## Details

- `orient2D(a, b, c)` returns `+1` when the turn `a → b → c` is counter-clockwise, `−1` clockwise, `0` collinear.
- The sign is the exact sign of the cross product `(b−a)×(c−a)`; it is the geometric predicate the Delaunay clipping and ear-clipping kernels share.
- Matrix-shaped inputs produce matrix-shaped results through the typed dispatch.

## Examples

### Basic Examples

```ts
orient2D([0, 0], [1, 0], [0, 1]); // => 1
orient2D([0, 0], [0, 1], [1, 0]); // => -1
```

### Scope

```ts
orient2D([0, 0], [1, 1], [2, 2]); // => 0
```

Collinear points give `0`.

## See Also

[`orient3D`](orient3D.md) is the 3-D tetrahedron counterpart; [`polygonIsConvex`](polygonIsConvex.md) chains this predicate around a polygon.
