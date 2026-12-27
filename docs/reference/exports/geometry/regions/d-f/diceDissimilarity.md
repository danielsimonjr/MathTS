# diceDissimilarity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/distances-morphology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/distances-morphology.ts)

**Surfaces:** functions export

**Usage**

```ts
diceDissimilarity(u: readonly (boolean | number)[] | Float64Array, v: readonly (boolean | number)[] | Float64Array): number
```

**See Also:** [`binaryDistance`](../a-b/binaryDistance.md) · [`canonicalWarpingDistance`](../c/canonicalWarpingDistance.md) · [`damerauLevenshteinDistance`](damerauLevenshteinDistance.md) · [`distanceTransform`](distanceTransform.md) · [`featureDistance`](featureDistance.md) · [`geodesicClosing`](../g-h/geodesicClosing.md) · [`geodesicDilation`](../g-h/geodesicDilation.md) · [`geodesicErosion`](../g-h/geodesicErosion.md)
<!-- END GENERATED -->

Sørensen–Dice dissimilarity of two boolean vectors (Mathematica `DiceDissimilarity` parity).

## Details

- Defined as `(c_TF + c_FT) / (2 * c_TT + c_TF + c_FT)`: disagreement over twice the joint matches.
- Two all-false vectors return `0` (no signal, no disagreement).
- Inputs are equal-length boolean or `0/1` numeric vectors; the result lies in `[0, 1]`.

## Examples

### Basic Examples

```ts
diceDissimilarity([1, 0, 1], [1, 1, 0]); // => 0.5
```

## See Also

[`jaccardDissimilarity`](../i-l/jaccardDissimilarity.md), [`binaryDistance`](../a-b/binaryDistance.md), and [`sokalSneathDissimilarity`](../s/sokalSneathDissimilarity.md).
