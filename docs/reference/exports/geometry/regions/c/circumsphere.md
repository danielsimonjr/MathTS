# circumsphere

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/triangles-spheres-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/triangles-spheres-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
circumsphere(input: readonly (readonly number[])[] | GeometricRegionSpec): SphereRegion
```

**See Also:** [`aasTriangle`](../a-b/aasTriangle.md) · [`asaTriangle`](../a-b/asaTriangle.md) · [`canonicalizePolygon`](canonicalizePolygon.md) · [`circleThrough`](circleThrough.md) · [`circumscribedBall`](circumscribedBall.md) · [`collinearPoints`](collinearPoints.md) · [`coplanarPoints`](coplanarPoints.md) · [`crossingCount`](crossingCount.md)
<!-- END GENERATED -->

Circumsphere of a point set or region (Mathematica `Circumsphere` parity).

## Details

- A `d + 1`-point simplex gives the exact simplex circumsphere; a bounded region input bounds its boundary samples.
- Returns a sphere specification with `center` and `radius`.

## Examples

### Basic Examples

```ts
circumsphere([
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]).center; // => [0.5, 0.5, 0.5]
```

### Scope

```ts
circumsphere([
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]).radius; // => 0.8660254037844386
```

## See Also

[`insphere`](../i-l/insphere.md), [`circleThrough`](circleThrough.md), and [`circumscribedBall`](circumscribedBall.md).
