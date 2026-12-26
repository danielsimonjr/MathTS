# spatialObservationRegionQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-shapes-winding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-shapes-winding.ts)

**Surfaces:** functions export

**Usage**

```ts
spatialObservationRegionQ(val: unknown): boolean
```

**See Also:** [`solidRegionQ`](solidRegionQ.md) · [`sphere`](sphere.md) · [`sphericalShell`](sphericalShell.md) · [`sssTriangle`](sssTriangle.md) · [`tetrahedron`](../t-y/tetrahedron.md) · [`torus`](../t-y/torus.md) · [`triangleCenter`](../t-y/triangleCenter.md) · [`tube`](../t-y/tube.md)
<!-- END GENERATED -->

Whether a value is an observation region for point patterns (Mathematica `SpatialObservationRegionQ` parity).

## Details

- Recognizes spec-family regions usable as observation windows (boxes, polygons, ellipsoids).
- A `RegionObject` is not recognized.

## Examples

### Basic Examples

```ts
spatialObservationRegionQ(cuboid([0, 0, 0], [1, 1, 1])); // => true
spatialObservationRegionQ(Disk()); // => false
```

## See Also

[`solidRegionQ`](solidRegionQ.md), [`spatialPointSelect`](spatialPointSelect.md), and [`regionQ`](../r-2/regionQ.md).
