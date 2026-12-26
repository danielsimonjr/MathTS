# binaryDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/distances-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/distances-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
binaryDistance(u: unknown, v: unknown): 0 | 1
```

**See Also:** [`canonicalWarpingDistance`](../c/canonicalWarpingDistance.md) · [`damerauLevenshteinDistance`](../d-f/damerauLevenshteinDistance.md) · [`diceDissimilarity`](../d-f/diceDissimilarity.md) · [`distanceTransform`](../d-f/distanceTransform.md) · [`featureDistance`](../d-f/featureDistance.md) · [`geodesicClosing`](../g-h/geodesicClosing.md) · [`geodesicDilation`](../g-h/geodesicDilation.md) · [`geodesicErosion`](../g-h/geodesicErosion.md)
<!-- END GENERATED -->

Binary dissimilarity: `0` when two entries agree, `1` otherwise.

## Details

- Defined as `0` for equal inputs and `1` when they differ, treating `0` and `false` as equal.
- Accepts numbers, strings, vectors, or arrays; the return type is `0 | 1`.

## Examples

### Basic Examples

```ts
binaryDistance([1, 0, 1], [1, 1, 0]); // => 1
binaryDistance(3, 3); // => 0
binaryDistance('a', 'b'); // => 1
```

## See Also

[`diceDissimilarity`](../d-f/diceDissimilarity.md), [`jaccardDissimilarity`](../i-l/jaccardDissimilarity.md), and [`featureDistance`](../d-f/featureDistance.md).
