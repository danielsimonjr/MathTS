# transformationMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-spatial-distances-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-spatial-distances-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
transformationMatrix(input: TransformationFunctionObject | { readonly matrix: readonly (readonly number[])[]; readonly translation?: readonly number[]; } | NamedTransformSpec | readonly (readonly number[])[]): number[][]
```

**See Also:** [`sokalSneathDissimilarity`](../s/sokalSneathDissimilarity.md) · [`spatialBoundaryCorrection`](../s/spatialBoundaryCorrection.md) · [`spatialPointSelect`](../s/spatialPointSelect.md) · [`squaredEuclideanDistance`](../s/squaredEuclideanDistance.md) · [`transformationFunction`](transformationFunction.md) · [`travelDistance`](travelDistance.md) · [`travelTime`](travelTime.md) · [`unconstrainedParameters`](unconstrainedParameters.md)
<!-- END GENERATED -->

Matrix of a transformation (Mathematica `TransformationMatrix` parity).

## Details

- Accepts a `TransformationFunctionObject` or `{ matrix }`; returns the (affine-part) matrix.

## Examples

### Basic Examples

```ts
transformationMatrix(
  transformationFunction([
    [1, 0],
    [2, 0],
  ])
); // => [[1, 0], [2, 0]]
```

## See Also

[`transformationFunction`](transformationFunction.md), [`linearFractionalTransform`](../i-l/linearFractionalTransform.md), and [`eulerAngles`](../d-f/eulerAngles.md).
