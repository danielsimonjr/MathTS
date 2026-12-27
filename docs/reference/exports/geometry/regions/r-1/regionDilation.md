# regionDilation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-offsets/region-offsets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-offsets/region-offsets.ts)

**Surfaces:** functions export

**Usage**

```ts
regionDilation(region: RegionInput, by: number | RegionInput): GeometricRegionSpec
```

**See Also:** [`regionBoundary`](regionBoundary.md) · [`regionErosion`](regionErosion.md) · [`shellRegion`](../s/shellRegion.md)
<!-- END GENERATED -->

Minkowski dilation of a region by a structuring element (Mathematica `RegionDilation` parity).

## Details

- Results are exact (piecewise linear, or bounded by segments and circular arcs) for balls, spheres and shells with a radius; polygons, planar meshes, segments and points with a radius; convex polyhedra with a radius; and piecewise-linear pairs in 1-D to 3-D.
- Other combinations keep exact membership and distance, and their measure comes from a grid mesh (relative error about `1e-3` in 2-D, `1e-2` in 3-D).
- A curved structuring element may be replaced by an inscribed polygon; the measurement is exact where the distance kernel is.

## Examples

### Basic Examples

```ts
regionDilation(Disk([0, 0], 1), 0.5).measure(); // => 7.0685834705770345
```

## See Also

[`regionErosion`](regionErosion.md), [`shellRegion`](../s/shellRegion.md), and [`distanceTransform`](../d-f/distanceTransform.md).
