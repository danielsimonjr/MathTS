# bayes_mvs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
bayes_mvs(data: NumericSequence | NumericMatrix2D, alpha?: number): BayesMvsResult
```

**See Also:** [`AugmentedSymmetricPolynomial`](AugmentedSymmetricPolynomial.md) · [`BiweightLocation`](BiweightLocation.md) · [`BiweightMidvariance`](BiweightMidvariance.md) · [`Counts`](Counts.md) · [`Cumulant`](Cumulant.md) · [`MinMax`](../m-o/MinMax.md) · [`RootMeanSquare`](../p-r/RootMeanSquare.md) · [`bounds`](bounds.md)
<!-- END GENERATED -->

Bayesian credible intervals for the mean, variance, and standard deviation under Jeffreys' prior (`scipy.stats.bayes_mvs` parity).

## Details

- Returns `{ mean, var, std }`, each `{ statistic, minmax }`. The interval `[lower, upper]` is centered on the posterior median at probability `alpha` (default 0.9), which must be in `(0, 1)`.
- Requires at least 2 observations; 2D arrays are flattened.
- A NaN in the data returns all-NaN components.
- The mean uses a Student-t interval, the variance an inverse-gamma, and the samples over 1000 a normal approximation.

## Examples

### Basic Examples

```ts
const m = bayes_mvs([1, 2, 3, 4]).mean;
m.statistic; // => 2.5
m.minmax; // => [0.9809104349065094, 4.01908956509349]
```

### Scope

```ts
bayes_mvs([1, 2, 3, 4]).var.statistic; // => 5
bayes_mvs([1, 2, 3, 4]).std.statistic; // => 1.7841241161527712
```

### Possible Issues

- `alpha` must be strictly between 0 and 1; fewer than 2 observations throw.

## See Also

[`describe`](../d-h/describe.md) gives the frequentist bundle.
