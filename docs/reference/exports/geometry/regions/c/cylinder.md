# cylinder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
cylinder(endpoints?: readonly [readonly number[], readonly number[]], radius?: number): CylinderRegion
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](canonicalizeRegion.md) · [`cone`](cone.md) · [`conicHullRegion`](conicHullRegion.md)
<!-- END GENERATED -->

3-D solid circular cylinder (Mathematica `Cylinder` parity).

## Details

- Defaults match Wolfram: axis endpoints `[0, 0, -1]` to `[0, 0, 1]`, radius `1`.
- The measure is `pi * r^2 * h` with `h` the axis length, exact for any orientation.
- `contains` tests the projection onto the axis and the distance to it; `signedDistance` is exact.
- The radius must be non-negative.

## Examples

### Basic Examples

```ts
cylinder(
  [
    [0, 0, -1],
    [0, 0, 1],
  ],
  1
).measure(); // => 6.283185307179586
cylinder(
  [
    [0, 0, -1],
    [0, 0, 1],
  ],
  1
).contains([0.5, 0, 0]); // => true
```

## See Also

[`cone`](cone.md), [`tube`](../t-y/tube.md), and [`sphere`](../s/sphere.md).
