# tube

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-shapes-winding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-shapes-winding.ts)

**Surfaces:** functions export

**Usage**

```ts
tube(points: readonly (readonly number[])[], radius?: number): TubeRegion
```

**See Also:** [`solidRegionQ`](../s/solidRegionQ.md) · [`spatialObservationRegionQ`](../s/spatialObservationRegionQ.md) · [`sphere`](../s/sphere.md) · [`sphericalShell`](../s/sphericalShell.md) · [`sssTriangle`](../s/sssTriangle.md) · [`tetrahedron`](tetrahedron.md) · [`torus`](torus.md) · [`triangleCenter`](triangleCenter.md)
<!-- END GENERATED -->

Solid tube along a polyline (Mathematica `Tube` parity).

## Details

- Sweeps a radius along the segments between consecutive points, with caps; the measure integrates the swept volume exactly for the supported cases.
- The polyline needs at least two distinct 3-D points.

## Examples

### Basic Examples

```ts
tube(
  [
    [0, 0, 0],
    [0, 0, 2],
  ],
  0.5
).measure(); // => 2.0943951023931953
```

## See Also

[`cylinder`](../c/cylinder.md), [`filledTorus`](../d-f/filledTorus.md), and [`sphere`](../s/sphere.md).
