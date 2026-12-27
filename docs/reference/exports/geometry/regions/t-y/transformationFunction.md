# transformationFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-spatial-distances-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-spatial-distances-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
transformationFunction(matrix: readonly (readonly number[])[]): TransformationFunctionObject
```

**See Also:** [`sokalSneathDissimilarity`](../s/sokalSneathDissimilarity.md) · [`spatialBoundaryCorrection`](../s/spatialBoundaryCorrection.md) · [`spatialPointSelect`](../s/spatialPointSelect.md) · [`squaredEuclideanDistance`](../s/squaredEuclideanDistance.md) · [`transformationMatrix`](transformationMatrix.md) · [`travelDistance`](travelDistance.md) · [`travelTime`](travelTime.md) · [`unconstrainedParameters`](unconstrainedParameters.md)
<!-- END GENERATED -->

Reusable affine transformation (Mathematica `TransformationFunction` parity).

## Details

- Built from a square `(d+1) x (d+1)` homogeneous matrix; exposes `apply` and `inverse`.
- `apply(point)` multiplies the homogeneous coordinates; `inverse` returns the exact inverse object when the matrix is invertible.

## Examples

### Basic Examples

```ts
const tf = transformationFunction([
  [1, 0, 2],
  [0, 1, 0],
  [0, 0, 1],
]);
tf.apply([1, 1]); // => [3, 1]
```

## See Also

[`transformationMatrix`](transformationMatrix.md), [`linearFractionalTransform`](../i-l/linearFractionalTransform.md), and [`geometricTransformation`](../g-h/geometricTransformation.md).
