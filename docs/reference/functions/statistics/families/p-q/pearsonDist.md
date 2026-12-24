# pearsonDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/pearson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/pearson.ts)

**Surfaces:** functions export

**Usage**

```ts
pearsonDist(mu: f64, sigma: f64, skew: f64, kurt: f64): PearsonDistribution
```

<!-- END GENERATED -->

Member of the Pearson system with given mean, standard deviation, skewness and kurtosis.

## Details

- `mu` the mean, `sigma > 0` the standard deviation, `skew` the skewness, and `kurt` the kurtosis (3 for a normal law, not the excess).
- `kurt` must be above `skew^2 + 1`.
- The four numbers select the type: 0 normal, I beta, II symmetric beta, III shifted gamma, IV, V shifted inverse gamma, VI F, VII Student t.

## Examples

### Basic Examples

```ts
pearsonDist(0, 1, 1, 4).pearsonType; // => 1
```

## See Also

[`pearsonCoefficientDist`](../p-q/pearsonCoefficientDist.md), [`pearson3Dist`](../p-q/pearson3Dist.md), [`normalDist`](../n-o/normalDist.md), and [`betaDist`](../a-b/betaDist.md).
