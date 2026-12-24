# boxcox_normplot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/boxcox.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/boxcox.ts)

**Surfaces:** functions export

**Usage**

```ts
boxcox_normplot(x: NumericSequence, la: number, lb: number, opts?: BoxCoxNormplotOptions): BoxCoxNormplotResult
```

**See Also:** [`boxcox`](boxcox.md) · [`boxcox_llf`](boxcox_llf.md) · [`boxcox_normmax`](boxcox_normmax.md)
<!-- END GENERATED -->

Probability-plot correlation coefficients over a Box-Cox lambda grid (`scipy.stats.boxcox_normplot` parity).

## Details

- Returns `{ lmbdas, ppcc }`, evaluating the correlation on `N` evenly spaced lambdas from `la` to `lb` (default `N = 80`); `ppcc` peaks at the normalizing lambda.
- Data must be strictly positive and finite.

## Examples

### Basic Examples

```ts
const p = boxcox_normplot([1, 2, 3, 4, 5], -1, 1, { N: 3 });
p.lmbdas; // => [-1, 0, 1]
p.ppcc; // => [0.9086588741737298, 0.9748879999242415, 0.9983523729245841]
```

## See Also

[`boxcox_normmax`](boxcox_normmax.md) locates that peak.
