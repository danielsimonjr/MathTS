# shellRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-offsets/region-offsets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-offsets/region-offsets.ts)

**Surfaces:** functions export

**Usage**

```ts
shellRegion(region: RegionInput, thickness: number): GeometricRegionSpec | SpatialRegionObject
```

**See Also:** [`regionBoundary`](../r-1/regionBoundary.md) · [`regionDilation`](../r-1/regionDilation.md) · [`regionErosion`](../r-1/regionErosion.md)
<!-- END GENERATED -->

Hollow shell along the boundary of a solid region (Mathematica `ShellRegion` parity).

## Details

- The shell is the set of points of the region within `thickness` of its boundary; a thickness beyond the inradius returns the region itself.
- The wall follows the boundary exactly for round regions, polygons and convex polyhedra.
- Both region families are accepted; the result is a region specification.

## Examples

### Basic Examples

```ts
shellRegion(cuboid([0, 0, 0], [1, 1, 1]), 0.1).measure(); // => 0.4880000000000002
```

## See Also

[`regionBoundary`](../r-1/regionBoundary.md), [`regionDilation`](../r-1/regionDilation.md), and [`regionErosion`](../r-1/regionErosion.md).
