# angleBisector

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
angleBisector(p1: unknown, q: unknown, p2: unknown, kind?: 'interior' | 'exterior'): GeometricRay
```

**See Also:** [`anglePath`](anglePath.md) · [`anglePath3D`](anglePath3D.md) · [`angleVector`](angleVector.md) · [`circlePoints`](circlePoints.md) · [`dihedralAngle`](dihedralAngle.md) · [`eulerMatrix`](eulerMatrix.md) · [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md) · [`fromSphericalCoordinates`](../f-n/fromSphericalCoordinates.md)
<!-- END GENERATED -->

Compute the interior or exterior angle-bisector ray of `< p1 q p2`.

## Details

- `angleBisector(p1, q, p2)` returns `{ origin, direction }` with a unit direction.
- The `kind` argument selects `'interior'` (default) or `'exterior'`.
- Collinear rays in 2-D return a perpendicular bisector; a zero-length ray throws `RangeError`.

## Examples

### Basic Examples

```ts
angleBisector([1, 0], [0, 0], [0, 1]).origin; // => [0, 0]
angleBisector([1, 0], [0, 0], [0, 1]).direction; // => [0.7071067811865475, 0.7071067811865475]
```

### Scope

```ts
angleBisector([1, 0], [0, 0], [0, 1], 'exterior').direction; // => [0.7071067811865475, -0.7071067811865475]
```

### Properties and Relations

```ts
const r = angleBisector([1, 0], [0, 0], [0, 1]);
Math.hypot(r.direction[0], r.direction[1]); // => 1
```

## See Also

[`planarAngle`](../p-s/planarAngle.md), [`triangleConstruct`](../t-v/triangleConstruct.md), and [`vectorAngle`](../t-v/vectorAngle.md).
