# SignedRegionDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-base.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-base.ts)

**Surfaces:** functions export

**Usage**

```ts
SignedRegionDistance(region: RegionObject | Polyshape): (point: readonly number[]) => number
SignedRegionDistance(region: RegionObject | Polyshape, point: readonly number[]): number
```

**See Also:** [`Region`](../r-1/Region.md) · [`RegionDimension`](../r-1/RegionDimension.md) · [`isRegionObject`](../i-l/isRegionObject.md) · [`surfaceArea`](surfaceArea.md) · [`volume`](../t-y/volume.md)
<!-- END GENERATED -->

Signed distance from a point to a region boundary (Mathematica `SignedRegionDistance` parity).

## Details

- `SignedRegionDistance(region, point)` returns the scalar signed distance; `SignedRegionDistance(region)` returns a reusable `(point) => number` evaluator.
- Values are negative strictly inside, `0` on the boundary, positive outside. For curves and surfaces (`dimension < embeddingDimension`) the value is non-negative.
- The evaluator applies the region's own `signedDistance`; each region kind defines it exactly.

## Examples

### Basic Examples

```ts
SignedRegionDistance(Disk(), [0.5, 0.5]); // => -0.2928932188134524
SignedRegionDistance(Disk(), [0, 2]); // => 1
```

### Scope

```ts
SignedRegionDistance(Circle(), [0, 2]); // => 1
const f = SignedRegionDistance(Disk());
f([0, 0]); // => -1
```

## See Also

[`Disk`](../d-f/Disk.md), [`Circle`](../c/Circle.md), and [`regionDistanceFunction`](../r-1/regionDistanceFunction.md).
