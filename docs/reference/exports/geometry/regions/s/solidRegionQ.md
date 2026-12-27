# solidRegionQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-shapes-winding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-shapes-winding.ts)

**Surfaces:** functions export

**Usage**

```ts
solidRegionQ(val: unknown): boolean
```

**See Also:** [`spatialObservationRegionQ`](spatialObservationRegionQ.md) · [`sphere`](sphere.md) · [`sphericalShell`](sphericalShell.md) · [`sssTriangle`](sssTriangle.md) · [`tetrahedron`](../t-y/tetrahedron.md) · [`torus`](../t-y/torus.md) · [`triangleCenter`](../t-y/triangleCenter.md) · [`tube`](../t-y/tube.md)
<!-- END GENERATED -->

Whether a value is a solid (full-dimensional) region (Mathematica `SolidRegionQ` parity).

## Details

- True for spec-family regions of full dimension (a 3-D `cuboid`, a filled polygon in 2-D).
- A `RegionObject` from the primitives family (`Disk`) is not recognized.

## Examples

### Basic Examples

```ts
solidRegionQ(cuboid([0, 0, 0], [1, 1, 1])); // => true
solidRegionQ(Disk()); // => false
```

## See Also

[`regionQ`](../r-2/regionQ.md), [`boundedRegionQ`](../a-b/boundedRegionQ.md), and [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md).
