# boundedRegionQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
boundedRegionQ(val: unknown): boolean
```

**See Also:** [`affineHalfSpace`](affineHalfSpace.md) · [`affineSpace`](affineSpace.md) · [`annulus`](annulus.md) · [`boundaryMeshRegionQ`](boundaryMeshRegionQ.md) · [`canonicalizeRegion`](../c/canonicalizeRegion.md) · [`cone`](../c/cone.md) · [`conicHullRegion`](../c/conicHullRegion.md) · [`constantRegionQ`](../c/constantRegionQ.md)
<!-- END GENERATED -->

Type guard for a bounded region (Mathematica `BoundedRegionQ` parity).

## Details

- Returns `true` when every axis of the region's bounds is finite.
- Regions with an infinite extent (`hyperplane`, `affineSpace`, `fullRegion`) return `false`.
- The guard reads region specifications of the region-primitives family (`cuboid`, `ellipsoid`, ...); the `RegionObject` constructors (`Disk`, `Ball`, ...) are not recognized and return `false`.

## Examples

### Basic Examples

```ts
boundedRegionQ(cuboid([0, 0], [1, 1])); // => true
boundedRegionQ(hyperplane([1, 0], 0)); // => false
```

### Possible Issues

- A `Disk` or `Ball` value is a `RegionObject`, not a region specification, so the guard returns `false` for it.

## See Also

[`constantRegionQ`](../c/constantRegionQ.md), [`convexRegionQ`](../c/convexRegionQ.md), and [`halfPlane`](../g-h/halfPlane.md).
