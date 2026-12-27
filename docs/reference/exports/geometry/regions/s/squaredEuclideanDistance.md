# squaredEuclideanDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-spatial-distances-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-spatial-distances-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
squaredEuclideanDistance(u: number | readonly number[] | Float64Array, v: number | readonly number[] | Float64Array): number
```

**See Also:** [`sokalSneathDissimilarity`](sokalSneathDissimilarity.md) · [`spatialBoundaryCorrection`](spatialBoundaryCorrection.md) · [`spatialPointSelect`](spatialPointSelect.md) · [`transformationFunction`](../t-y/transformationFunction.md) · [`transformationMatrix`](../t-y/transformationMatrix.md) · [`travelDistance`](../t-y/travelDistance.md) · [`travelTime`](../t-y/travelTime.md) · [`unconstrainedParameters`](../t-y/unconstrainedParameters.md)
<!-- END GENERATED -->

Squared Euclidean distance (Mathematica `SquaredEuclideanDistance` parity).

## Details

- `sum (u_i - v_i)^2` over coordinates; scalars broadcast.
- A non-negative number; the plain Euclidean distance is its square root.

## Examples

### Basic Examples

```ts
squaredEuclideanDistance([0, 0], [3, 4]); // => 25
```

## See Also

[`featureDistance`](../d-f/featureDistance.md), [`binaryDistance`](../a-b/binaryDistance.md), and [`distanceTransform`](../d-f/distanceTransform.md).
