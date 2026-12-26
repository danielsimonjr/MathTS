# insphere

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/triangles-spheres-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/triangles-spheres-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
insphere(input: readonly (readonly number[])[] | GeometricRegionSpec): SphereRegion
```

**See Also:** [`aasTriangle`](../a-b/aasTriangle.md) · [`asaTriangle`](../a-b/asaTriangle.md) · [`canonicalizePolygon`](../c/canonicalizePolygon.md) · [`circleThrough`](../c/circleThrough.md) · [`circumscribedBall`](../c/circumscribedBall.md) · [`circumsphere`](../c/circumsphere.md) · [`collinearPoints`](../c/collinearPoints.md) · [`coplanarPoints`](../c/coplanarPoints.md)
<!-- END GENERATED -->

Boundary sphere of the largest inscribed ball (Mathematica `Insphere` parity).

## Details

- Simplex vertices, polygon vertices, or a bounded convex region are accepted; the sphere specification carries `center` and `radius`.
- For the unit right tetrahedron the inradius is `1 / (sqrt(3) + 1 / sqrt(3))`, matching the exact value `0.2113...`.

## Examples

### Basic Examples

```ts
insphere([
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]).radius; // => 0.21132486540518713
```

### Scope

```ts
insphere([
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]).center; // => [0.21132486540518713, 0.21132486540518713, 0.21132486540518713]
```

## See Also

[`inscribedBall`](inscribedBall.md), [`circumsphere`](../c/circumsphere.md), and [`inscribedBall`](inscribedBall.md) (the solid form).
