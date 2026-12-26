# convexRegionQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
convexRegionQ(val: unknown): boolean
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](canonicalizeRegion.md) · [`cone`](cone.md) · [`conicHullRegion`](conicHullRegion.md)
<!-- END GENERATED -->

Type guard for a convex region (Mathematica `ConvexRegionQ` parity).

## Details

- Returns `true` when a recognized region specification is convex (by kind or by construction); `false` otherwise.
- Recognized: the region-primitives family (`cuboid`, `ellipsoid`, `hyperplane`, ...). CSG unions, differences, and unrecognizable values return `false`.

## Examples

### Basic Examples

```ts
convexRegionQ(cuboid([0, 0, 0], [1, 1, 1])); // => true
convexRegionQ(Disk()); // => false
```

### Possible Issues

- A `RegionObject` value (`Disk`, `Ball`) is not a recognized specification, so the guard returns `false` even when the shape is convex.

## See Also

[`convexPolyhedronQ`](convexPolyhedronQ.md), [`boundedRegionQ`](../a-b/boundedRegionQ.md), and [`constantRegionQ`](constantRegionQ.md).
