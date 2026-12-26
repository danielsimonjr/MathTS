# yuleDissimilarity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-spatial-distances-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-spatial-distances-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
yuleDissimilarity(u: readonly (boolean | number)[], v: readonly (boolean | number)[]): number
```

**See Also:** [`sokalSneathDissimilarity`](../s/sokalSneathDissimilarity.md) · [`spatialBoundaryCorrection`](../s/spatialBoundaryCorrection.md) · [`spatialPointSelect`](../s/spatialPointSelect.md) · [`squaredEuclideanDistance`](../s/squaredEuclideanDistance.md) · [`transformationFunction`](transformationFunction.md) · [`transformationMatrix`](transformationMatrix.md) · [`travelDistance`](travelDistance.md) · [`travelTime`](travelTime.md)
<!-- END GENERATED -->

Yule dissimilarity of two boolean vectors (Mathematica `YuleDissimilarity` parity).

## Details

- Defined on the four joint counts `TT, TF, FT, FF` as `2 * TF * FT / (TT * FF + TF * FT)`; the value can exceed `1`.
- Inputs are equal-length boolean or `0/1` vectors.

## Examples

### Basic Examples

```ts
yuleDissimilarity([1, 0, 1], [1, 1, 0]); // => 2
```

## See Also

[`sokalSneathDissimilarity`](../s/sokalSneathDissimilarity.md), [`jaccardDissimilarity`](../i-l/jaccardDissimilarity.md), and [`diceDissimilarity`](../d-f/diceDissimilarity.md).
