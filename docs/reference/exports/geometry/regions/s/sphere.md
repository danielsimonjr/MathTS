# sphere

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-shapes-winding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-shapes-winding.ts)

**Surfaces:** functions export

**Usage**

```ts
sphere(center?: readonly number[], radius?: number): SphereSurfaceRegion
```

**See Also:** [`solidRegionQ`](solidRegionQ.md) · [`spatialObservationRegionQ`](spatialObservationRegionQ.md) · [`sphericalShell`](sphericalShell.md) · [`sssTriangle`](sssTriangle.md) · [`tetrahedron`](../t-y/tetrahedron.md) · [`torus`](../t-y/torus.md) · [`triangleCenter`](../t-y/triangleCenter.md) · [`tube`](../t-y/tube.md)
<!-- END GENERATED -->

`(d - 1)`-dimensional sphere boundary (Mathematica `Sphere` parity, spec family).

## Details

- `sphere(center, radius)` is the surface of the ball; `regionDimension` is `d - 1`.
- `contains` tests the radius equation within tolerance; the measure of a 2-sphere is its area.
- The p4 family counterpart of the `RegionObject` `Ball` constructor: pass spec-family values to the spec-family queries.

## Examples

### Basic Examples

```ts
sphere([0, 0, 0], 1).kind; // => "sphere"
```

## See Also

[`Ball`](../a-b/Ball.md), [`ellipsoid`](../d-f/ellipsoid.md), and [`sphericalShell`](sphericalShell.md).
