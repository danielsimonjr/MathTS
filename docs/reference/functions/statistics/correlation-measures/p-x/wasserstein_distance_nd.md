# wasserstein_distance_nd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/wasserstein-nd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/wasserstein-nd.ts)

**Surfaces:** functions export

**Usage**

```ts
wasserstein_distance_nd(uValues: PointCloudInput, vValues: PointCloudInput, uWeights?: WeightVectorInput | null, vWeights?: WeightVectorInput | null): number
```

<!-- END GENERATED -->

First Wasserstein distance between two N-D discrete distributions.

## Details

- `wasserstein_distance_nd(uValues, vValues, uWeights?, vWeights?)` computes the earth-mover distance under the Euclidean ground metric; 1-D rows behave like the one-dimensional form, and the weights are non-negative masses.

## Examples

### Basic Examples

```ts
wasserstein_distance_nd([[0], [1]], [[3], [5]]); // => 3.5
```

## See Also

{ecdf@correlation-measures} is the empirical law the distance compares.
