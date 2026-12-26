# geometricMeanFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/distances-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/distances-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
geometricMeanFilter(data: readonly number[] | Float64Array, radius?: number): number[]
geometricMeanFilter(data: readonly (readonly number[])[], radius?: number): number[][]
```

**See Also:** [`binaryDistance`](../a-b/binaryDistance.md) · [`canonicalWarpingDistance`](../c/canonicalWarpingDistance.md) · [`damerauLevenshteinDistance`](../d-f/damerauLevenshteinDistance.md) · [`diceDissimilarity`](../d-f/diceDissimilarity.md) · [`distanceTransform`](../d-f/distanceTransform.md) · [`featureDistance`](../d-f/featureDistance.md) · [`geodesicClosing`](geodesicClosing.md) · [`geodesicDilation`](geodesicDilation.md)
<!-- END GENERATED -->

Neighborhood geometric-mean filter (Mathematica `GeometricMeanFilter` parity).

## Details

- Replaces each entry with the geometric mean of its truncated radius-`r` neighborhood (`max(0, i - r) .. min(n - 1, i + r)`); radius `0` is the identity.
- Requires non-negative data; edges are truncated window, not zero-padded.
- 2-D matrices are supported alongside the 1-D core.

## Examples

### Basic Examples

```ts
geometricMeanFilter([1, 4, 9]); // => [2, 3.3019272488946263, 6]
```

## See Also

[`geodesicOpening`](geodesicOpening.md), [`geodesicClosing`](geodesicClosing.md), and [`distanceTransform`](../d-f/distanceTransform.md).
