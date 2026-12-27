# regionSimilar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-similarity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-similarity.ts)

**Surfaces:** functions export

**Usage**

```ts
regionSimilar(a: RegionInput, b: RegionInput): boolean
```

**See Also:** [`regionCongruent`](../r-1/regionCongruent.md)
<!-- END GENERATED -->

Whether two regions have the same shape up to scaling (Mathematica `RegionSimilar` parity).

## Details

- Same shape, allowing scaling plus the congruence moves; tolerances match `regionCongruent`.
- Both region families are accepted.

## Examples

### Basic Examples

```ts
regionSimilar(rectangle([0, 0], [1, 2]), rectangle([0, 0], [2, 4])); // => true
```

## See Also

[`regionCongruent`](../r-1/regionCongruent.md), [`regionEqual`](../r-1/regionEqual.md), and [`regionResize`](regionResize.md).
