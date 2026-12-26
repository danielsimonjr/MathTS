# regionBoundary

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-offsets/region-offsets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-offsets/region-offsets.ts)

**Surfaces:** functions export

**Usage**

```ts
regionBoundary(region: RegionInput): GeometricRegionSpec
```

**See Also:** [`regionDilation`](regionDilation.md) · [`regionErosion`](regionErosion.md) · [`shellRegion`](../s/shellRegion.md)
<!-- END GENERATED -->

Boundary of a region (Mathematica `RegionBoundary` parity).

## Details

- A disk gives its circle, a segment its two end points, and a closed curve or surface the empty region; the boundary is taken inside the region's own dimension.
- Boundaries of implicit regions and of Boolean combinations of curved regions come from a grid mesh.
- `boundaryMeasure()` of the result matches the boundary of the input.

## Examples

### Basic Examples

```ts
regionBoundary(Disk([0, 0], 1)).kind; // => "sphere"
```

## See Also

[`shellRegion`](../s/shellRegion.md), [`boundaryMesh`](../a-b/boundaryMesh.md), and [`regionErosion`](regionErosion.md).
