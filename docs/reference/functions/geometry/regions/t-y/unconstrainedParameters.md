# unconstrainedParameters

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-spatial-distances-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-spatial-distances-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
unconstrainedParameters(params: readonly string[], opts?: { initialValues?: Readonly<Record<string, number>>; bounds?: Readonly<Record<string, readonly [number, number]>>; }): UnconstrainedParametersObject
```

**See Also:** [`sokalSneathDissimilarity`](../s/sokalSneathDissimilarity.md) · [`spatialBoundaryCorrection`](../s/spatialBoundaryCorrection.md) · [`spatialPointSelect`](../s/spatialPointSelect.md) · [`squaredEuclideanDistance`](../s/squaredEuclideanDistance.md) · [`transformationFunction`](transformationFunction.md) · [`transformationMatrix`](transformationMatrix.md) · [`travelDistance`](travelDistance.md) · [`travelTime`](travelTime.md)
<!-- END GENERATED -->

Declare free parameters for fitting without box constraints (SciML-free parameter spec).

## Details

- Returns a frozen parameter description carrying the names, optional initial values, and optional bounds supplied in `opts`.
- Optimizers and the geodesy/travel option plumbing read these parameter objects.

## Examples

### Basic Examples

```ts
unconstrainedParameters(['a', 'b']).parameters; // => ["a", "b"]
```

## See Also

[`transformationFunction`](transformationFunction.md), [`travelTime`](travelTime.md), and [`travelDistance`](travelDistance.md).
