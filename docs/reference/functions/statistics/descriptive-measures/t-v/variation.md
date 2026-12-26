# variation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
variation(x: Vec | VectorMatrix): number
```

**See Also:** [`_kendallTauCore`](../_-c/_kendallTauCore.md) · [`describe`](../d-h/describe.md) · [`gmean`](../d-h/gmean.md) · [`histogram`](../d-h/histogram.md) · [`hmean`](../d-h/hmean.md) · [`iqr`](../i-l/iqr.md) · [`kendallTau`](../i-l/kendallTau.md) · [`ptp`](../p-r/ptp.md)
<!-- END GENERATED -->

Coefficient of variation of a sample: population standard deviation over the mean.

## Details

- The standard deviation uses divisor `n` and the denominator is the signed mean. A negative mean gives a negative coefficient. Near zero, small changes to the mean can dominate the ratio.

## Examples

### Basic Examples

```ts
variation([1, 2, 3, 4]); // => 0.447213595499958
```

### Possible Issues

A zero mean gives an infinite ratio for a positive spread and an indeterminate ratio for all-zero input.

```ts
variation([-1, 1]); // => Infinity
variation([0, 0]); // => NaN
```

## See Also

[`sem`](../s/sem.md) and [`zscore`](../w-z/zscore.md).
