# damerauLevenshteinDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/distances-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/distances-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
damerauLevenshteinDistance(u: string | readonly unknown[], v: string | readonly unknown[]): number
```

**See Also:** [`binaryDistance`](../a-b/binaryDistance.md) · [`canonicalWarpingDistance`](../c/canonicalWarpingDistance.md) · [`diceDissimilarity`](diceDissimilarity.md) · [`distanceTransform`](distanceTransform.md) · [`featureDistance`](featureDistance.md) · [`geodesicClosing`](../g-h/geodesicClosing.md) · [`geodesicDilation`](../g-h/geodesicDilation.md) · [`geodesicErosion`](../g-h/geodesicErosion.md)
<!-- END GENERATED -->

Unrestricted Damerau-Levenshtein edit distance (Mathematica `DamerauLevenshteinDistance` parity).

## Details

- Counts insertions, deletions, substitutions, and adjacent transpositions with the exact Lowrance–Wagner algorithm.
- Accepts strings or arbitrary arrays; the result is a non-negative integer.

## Examples

### Basic Examples

```ts
damerauLevenshteinDistance('ca', 'abc'); // => 2
damerauLevenshteinDistance('kitten', 'sitting'); // => 3
```

## See Also

[`featureDistance`](featureDistance.md), [`canonicalWarpingDistance`](../c/canonicalWarpingDistance.md), and [`diceDissimilarity`](diceDissimilarity.md).
