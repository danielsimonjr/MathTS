# regionErosion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-offsets/region-offsets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-offsets/region-offsets.ts)

**Surfaces:** functions export

**Usage**

```ts
regionErosion(region: RegionInput, by: number | RegionInput): GeometricRegionSpec
```

**See Also:** [`regionBoundary`](regionBoundary.md) · [`regionDilation`](regionDilation.md) · [`shellRegion`](../s/shellRegion.md)
<!-- END GENERATED -->

Minkowski erosion of a region (Mathematica `RegionErosion` parity).

## Details

- Erosion of a region `m` by `r` is `{ p in m : dist(p, boundary) >= r }`; erosion that leaves no interior returns the empty region (null interior).
- Exact for round regions (balls, spheres, shells), polygons, planar meshes and convex polyhedra.
- Membership and distances stay exact; measures come from a grid mesh for curved non-round combinations.

## Examples

### Basic Examples

```ts
regionErosion(Disk([0, 0], 1), 0.5).measure(); // => 0.7853981633974483
```

## See Also

[`regionDilation`](regionDilation.md), [`regionBoundary`](regionBoundary.md), and [`geodesicErosion`](../g-h/geodesicErosion.md).
