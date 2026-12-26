# sssTriangle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-shapes-winding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-shapes-winding.ts)

**Surfaces:** functions export

**Usage**

```ts
sssTriangle(a: number, b: number, c: number): TriangleGeometry
```

**See Also:** [`solidRegionQ`](solidRegionQ.md) · [`spatialObservationRegionQ`](spatialObservationRegionQ.md) · [`sphere`](sphere.md) · [`sphericalShell`](sphericalShell.md) · [`tetrahedron`](../t-y/tetrahedron.md) · [`torus`](../t-y/torus.md) · [`triangleCenter`](../t-y/triangleCenter.md) · [`tube`](../t-y/tube.md)
<!-- END GENERATED -->

Side-Side-Side triangle (Mathematica `SSSTriangle[a, b, c]` parity).

## Details

- Builds a triangle from the three side lengths; the triangle inequality must hold for angles to exist.
- Vertices `[0, 0]`, `[c, 0]`, `[b * cos(alpha), b * sin(alpha)]` with the angles from the law of cosines; the classic 3-4-5 triangle has area `6`.

## Examples

### Basic Examples

```ts
sssTriangle(3, 4, 5).measure(); // => 6
```

## See Also

[`asaTriangle`](../a-b/asaTriangle.md), [`aasTriangle`](../a-b/aasTriangle.md), and [`triangleCenter`](../t-y/triangleCenter.md).
