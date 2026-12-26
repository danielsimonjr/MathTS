# canonicalizeRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
canonicalizeRegion(reg: GeometricRegionSpec): GeometricRegionSpec
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`cone`](cone.md) · [`conicHullRegion`](conicHullRegion.md) · [`constantRegionQ`](constantRegionQ.md)
<!-- END GENERATED -->

Simplify a region into a clean standard form (Mathematica `CanonicalizeRegion` parity).

## Details

- Polygons delegate to `canonicalizePolygon`, polyhedra to `canonicalizePolyhedron`.
- A mesh region is canonicalized in place of copy: duplicate vertices (distance `1e-12`) are merged, empty cell-dimension buckets are dropped, and degenerate cells removed, preserving order otherwise.
- Other region kinds pass through unchanged.

## Examples

### Basic Examples

```ts
canonicalizeRegion(cuboid([0, 0, 0], [1, 1, 1])).kind; // => "cuboid"
```

## See Also

[`canonicalizePolygon`](canonicalizePolygon.md), [`canonicalizePolyhedron`](canonicalizePolyhedron.md), and [`regionConvert`](../r-1/regionConvert.md).
