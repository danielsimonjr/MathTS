# regionSymmetricDifference

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-convert.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-convert.ts)

**Surfaces:** functions export

**Usage**

```ts
regionSymmetricDifference(...regions: RegionInput[]): GeometricRegionSpec
```

**See Also:** [`regionConvert`](../r-1/regionConvert.md) · [`regionResize`](regionResize.md)
<!-- END GENERATED -->

Points lying in an odd number of the regions (Mathematica `RegionSymmetricDifference` parity).

## Details

- Two or more bounded full-dimensional regions; the result is closed.
- Polygons, polyhedra and boxes give exact polygons, polyhedra or meshes; a disk with a polygon or another disk gives an exact region with circular arcs.
- Other solids keep exact membership, with measure and distances from a grid mesh (relative error about `1e-3` in 2-D and `1e-2` in 3-D).

## Examples

### Basic Examples

```ts
const sd = regionSymmetricDifference(Disk([0, 0], 1), Disk([1, 0], 1));
sd.contains([2, 0]); // => true
sd.contains([0.5, 0]); // => false
```

## See Also

[`RegionDifference`](../r-1/RegionDifference.md), [`RegionUnion`](../r-1/RegionUnion.md), and [`regionConvert`](../r-1/regionConvert.md).
