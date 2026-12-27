# acf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/timeseries-basics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/timeseries-basics.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
acf(x: Vec, nlags: number): number[]
acf(a: VectorMatrix, nlags: number): OutputMatrix
```

**See Also:** [`detrend`](../d-h/detrend.md) · [`ewma`](../d-h/ewma.md) · [`movingAverage`](../m-o/movingAverage.md)
<!-- END GENERATED -->

Autocorrelation function of a series, the biased estimator (`acf` parity).

## Details

- Returns `nlags + 1` values with `acf[0] = 1`, dividing each lag covariance by `n` (like `statsmodels` `acf`).
- `nlags` is a non-negative integer below the series length.

## Examples

### Basic Examples

```ts
acf([1, 2, 3, 4], 2); // => [1, 0.25, -0.3]
```

## See Also

[`detrend`](../d-h/detrend.md) removes a trend before checking correlation structure.
