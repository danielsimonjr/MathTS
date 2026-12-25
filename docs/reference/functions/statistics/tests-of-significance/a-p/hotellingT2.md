# hotellingT2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/multivariate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/multivariate.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
hotellingT2(dataInput: NativeMatrixInput<f64[][]>, mu0Input: ScientificVector): HotellingResult
```

**See Also:** [`mahalanobis`](mahalanobis.md)
<!-- END GENERATED -->

One-sample Hotelling's T^2: the multivariate generalization of the one-sample t test.

## Details

- `hotellingT2(data, mu0)` computes `T2 = n (xbar - mu0)^T S^-1 (xbar - mu0)` over the sample covariance `S` (ddof=1) and converts it to the `F = (n - p) / (p (n - 1)) T2` of `F(p, n - p)`.
- More observations than variables are needed.

## Examples

### Basic Examples

```ts
hotellingT2(
  [
    [5.1, 7.2],
    [4.9, 6.8],
    [5.0, 7.4],
    [5.2, 6.6],
    [4.8, 7.0],
  ],
  [5, 7]
); // => { statistic: 0, fStatistic: 0, pValue: 1, degreesOfFreedom: [2, 3] }
```

## See Also

[`mahalanobis`](mahalanobis.md) is the distance form; [`ttestIndFromStats`](../s-t/ttestIndFromStats.md) is the univariate case.
