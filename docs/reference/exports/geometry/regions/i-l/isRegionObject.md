# isRegionObject

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-base.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-base.ts)

**Surfaces:** functions export

**Usage**

```ts
isRegionObject(value: unknown): value is RegionObject
```

**See Also:** [`Region`](../r-1/Region.md) · [`RegionDimension`](../r-1/RegionDimension.md) · [`SignedRegionDistance`](../s/SignedRegionDistance.md) · [`surfaceArea`](../s/surfaceArea.md) · [`volume`](../t-y/volume.md)
<!-- END GENERATED -->

Type guard checking whether a value implements the `RegionObject` contract.

## Details

- Returns `true` when `value` is an object exposing `kind`, `dimension`, `embeddingDimension` and function-typed `contains`, `signedDistance`, `bounds`, `measure`, `boundaryMeasure` and `sample`.
- Structurally checks any object; region classes and the `PolyshapeRegion` wrapper both pass.
- Non-object values return `false`.

## Examples

### Basic Examples

```ts
isRegionObject(Disk()); // => true
isRegionObject(42); // => false
```

## See Also

[`Region`](../r-1/Region.md), [`regionQ`](../r-2/regionQ.md), and [`solidRegionQ`](../s/solidRegionQ.md).
