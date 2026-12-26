# sokalSneathDissimilarity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-spatial-distances-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-spatial-distances-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
sokalSneathDissimilarity(u: readonly (boolean | number)[], v: readonly (boolean | number)[]): number
```

**See Also:** [`spatialBoundaryCorrection`](spatialBoundaryCorrection.md) · [`spatialPointSelect`](spatialPointSelect.md) · [`squaredEuclideanDistance`](squaredEuclideanDistance.md) · [`transformationFunction`](../t-y/transformationFunction.md) · [`transformationMatrix`](../t-y/transformationMatrix.md) · [`travelDistance`](../t-y/travelDistance.md) · [`travelTime`](../t-y/travelTime.md) · [`unconstrainedParameters`](../t-y/unconstrainedParameters.md)
<!-- END GENERATED -->

Sokal–Sneath dissimilarity of two boolean vectors (Mathematica `SokalSneathDissimilarity` parity).

## Details

- Defined as `(c_TF + c_FT) / (2 * (c_TF + c_FT) + c_TT)`; disagreement counts double.
- Inputs are equal-length boolean or `0/1` vectors; the result lies in `[0, 1]`.

## Examples

### Basic Examples

```ts
sokalSneathDissimilarity([1, 0, 1], [1, 1, 0]); // => 0.8
```

## See Also

[`jaccardDissimilarity`](../i-l/jaccardDissimilarity.md), [`diceDissimilarity`](../d-f/diceDissimilarity.md), and [`yuleDissimilarity`](../t-y/yuleDissimilarity.md).
