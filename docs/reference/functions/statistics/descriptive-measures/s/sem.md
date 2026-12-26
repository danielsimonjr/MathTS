# sem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
sem(x: Vec | VectorMatrix): number
```

**See Also:** [`_kendallTauCore`](../_-c/_kendallTauCore.md) · [`describe`](../d-h/describe.md) · [`gmean`](../d-h/gmean.md) · [`histogram`](../d-h/histogram.md) · [`hmean`](../d-h/hmean.md) · [`iqr`](../i-l/iqr.md) · [`kendallTau`](../i-l/kendallTau.md) · [`ptp`](../p-r/ptp.md)
<!-- END GENERATED -->

Standard error of the mean of a sample: sample standard deviation over the square root of the size.

## Details

- The standard deviation uses `ddof = 1`, the sample estimator.
- An empty input returns `NaN`.

## Examples

### Basic Examples

```ts
sem([2, 4, 4, 4, 5, 5, 7, 9]); // => 0.7559289460184544
```

## See Also

[`variation`](../t-v/variation.md) and [`zscore`](../w-z/zscore.md).
