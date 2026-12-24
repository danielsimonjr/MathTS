# fitMultivariateNormal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/multivariate-normal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/multivariate-normal.ts)

**Surfaces:** functions export

**Usage**

```ts
fitMultivariateNormal(data: NativeMatrixInput<number[][]>, options?: FitMultivariateNormalOptions): MultivariateNormalDistribution
```

**See Also:** [`multivariateNormal`](../m/multivariateNormal.md)
<!-- END GENERATED -->

Maximum likelihood fit of a multivariate normal to the rows of `data`.

## Details

- `data` is `n` observations (rows) of `k` numbers.
- The mean is the sample mean; the covariance uses the divisor `n`.
- `options.fixMean` or `options.fixCov` holds a known parameter.

## Examples

### Basic Examples

```ts
fitMultivariateNormal([
  [0, 0],
  [2, 1],
  [1, 2],
]).mean; // => [1, 1]
fitMultivariateNormal([
  [0, 0],
  [2, 1],
  [1, 2],
]).cov; // => [[0.6666666666666666, 0.3333333333333333], [0.3333333333333333, 0.6666666666666666]]
```

## See Also

[`multivariateNormal`](../m/multivariateNormal.md), [`binormalDist`](../a-b/binormalDist.md), [`multivariateTDist`](../m/multivariateTDist.md), and [`marginalDist`](../m/marginalDist.md).
