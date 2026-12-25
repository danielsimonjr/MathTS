# mahalanobis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/multivariate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/multivariate.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mahalanobis(uInput: ScientificVector, vInput: ScientificVector, covInput: NativeMatrixInput<number[][]>): f64
```

**See Also:** [`hotellingT2`](hotellingT2.md)
<!-- END GENERATED -->

Mahalanobis distance `sqrt((u - v)^T Sigma^-1 (u - v))` under a given covariance.

## Details

- `mahalanobis(u, v, cov)` takes the covariance directly and inverts it internally; the dimensions of `u`, `v` and `cov` must match.

## Examples

### Basic Examples

```ts
mahalanobis(
  [1, 2],
  [2.5, 1],
  [
    [2, 0.5],
    [0.5, 1],
  ]
); // => 1.8126539343499315
```

## See Also

{hotellingT2@tests-of-significance} aggregates the same quadratic form.
