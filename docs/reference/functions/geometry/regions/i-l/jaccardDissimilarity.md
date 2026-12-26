# jaccardDissimilarity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/distances-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/distances-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
jaccardDissimilarity(u: readonly (boolean | number)[] | Float64Array, v: readonly (boolean | number)[] | Float64Array): number
```

**See Also:** [`binaryDistance`](../a-b/binaryDistance.md) · [`canonicalWarpingDistance`](../c/canonicalWarpingDistance.md) · [`damerauLevenshteinDistance`](../d-f/damerauLevenshteinDistance.md) · [`diceDissimilarity`](../d-f/diceDissimilarity.md) · [`distanceTransform`](../d-f/distanceTransform.md) · [`featureDistance`](../d-f/featureDistance.md) · [`geodesicClosing`](../g-h/geodesicClosing.md) · [`geodesicDilation`](../g-h/geodesicDilation.md)
<!-- END GENERATED -->

Jaccard dissimilarity of two boolean vectors (Mathematica `JaccardDissimilarity` parity).

## Details

- Defined as `(c_TF + c_FT) / (c_TT + c_TF + c_FT)`; two all-false vectors return `0`.
- Inputs are equal-length boolean or `0/1` numeric vectors; the result lies in `[0, 1]`.

## Examples

### Basic Examples

```ts
jaccardDissimilarity([1, 0, 1], [1, 1, 0]); // => 0.6666666666666666
```

## See Also

[`diceDissimilarity`](../d-f/diceDissimilarity.md), [`sokalSneathDissimilarity`](../s/sokalSneathDissimilarity.md), and [`yuleDissimilarity`](../t-y/yuleDissimilarity.md).
