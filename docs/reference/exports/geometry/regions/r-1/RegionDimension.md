# RegionDimension

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-base.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-base.ts)

**Surfaces:** functions export

**Usage**

```ts
RegionDimension(region: RegionObject | Polyshape): number
```

**See Also:** [`Region`](Region.md) · [`SignedRegionDistance`](../s/SignedRegionDistance.md) · [`isRegionObject`](../i-l/isRegionObject.md) · [`surfaceArea`](../s/surfaceArea.md) · [`volume`](../t-y/volume.md)
<!-- END GENERATED -->

Intrinsic topological dimension of a region (Mathematica `RegionDimension` parity).

## Details

- Returns `region.dimension` for any `RegionObject`; a wrapped `Polyshape` reports dimension `2`.
- A curve (`Circle`, `HalfLine`, `InfiniteLine`) is dimension `1`; a surface class (`Disk`) is `2`; solids (`Ball`, `Polyhedron`) are `3`.

## Examples

### Basic Examples

```ts
RegionDimension(Disk([1, 1], 3)); // => 2
RegionDimension(Ball([0, 0, 0], 1)); // => 3
```

### Scope

```ts
RegionDimension(
  Simplex([
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ])
); // => 3
RegionDimension(
  ImplicitRegion(
    () => true,
    [
      [-1, 1],
      [-1, 1],
    ]
  )
); // => 2
```

## See Also

[`regionEmbeddingDimension`](regionEmbeddingDimension.md), [`regionQ`](../r-2/regionQ.md), and [`SignedRegionDistance`](../s/SignedRegionDistance.md).
