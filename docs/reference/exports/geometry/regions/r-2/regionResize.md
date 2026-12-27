# regionResize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-convert.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-convert.ts)

**Surfaces:** functions export

**Usage**

```ts
regionResize(region: RegionInput, size: number | readonly number[] | readonly (readonly [number, number])[]): GeometricRegionSpec
```

**See Also:** [`regionConvert`](../r-1/regionConvert.md) · [`regionSymmetricDifference`](regionSymmetricDifference.md)
<!-- END GENERATED -->

Scale a region to a target size (Mathematica `RegionResize` parity).

## Details

- A number uniformly scales so that the longest side of the bounding box reaches the target; the box centre stays.
- A list of side lengths scales each axis independently; a list of `[lo, hi]` ranges maps the bounding box onto the given box.
- An axis with no extent keeps its position and accepts only length `0` (or a zero range).

## Examples

### Basic Examples

```ts
regionResize(rectangle([0, 0], [1, 2]), 2).measure(); // => 2
```

### Scope

```ts
regionResize(rectangle([0, 0], [1, 2]), [2, 2]).measure(); // => 4
```

## See Also

[`regionConvert`](../r-1/regionConvert.md), [`TransformedRegion`](../t-y/TransformedRegion.md), and [`regionBounds`](../r-1/regionBounds.md).
