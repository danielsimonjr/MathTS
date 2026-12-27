# regionCongruent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-similarity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-similarity.ts)

**Surfaces:** functions export

**Usage**

```ts
regionCongruent(a: RegionInput, b: RegionInput): boolean
```

**See Also:** [`regionSimilar`](../r-2/regionSimilar.md)
<!-- END GENERATED -->

Whether two regions are congruent (Mathematica `RegionCongruent` parity).

## Details

- Same shape and size, reachable by translation, rotation and axis exchange; reflection is not an isometry here.
- Both region families are accepted with the shared numeric tolerances.

## Examples

### Basic Examples

```ts
regionCongruent(rectangle([0, 0], [1, 2]), rectangle([0, 0], [1, 2])); // => true
```

## See Also

[`regionSimilar`](../r-2/regionSimilar.md), [`regionEqual`](regionEqual.md), and [`TransformedRegion`](../t-y/TransformedRegion.md).
