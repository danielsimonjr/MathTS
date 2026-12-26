# ewma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/timeseries-basics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/timeseries-basics.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ewma(x: Vec, alpha: number): number[]
ewma(a: VectorMatrix, alpha: number): OutputMatrix
```

**See Also:** [`acf`](../_-c/acf.md) · [`detrend`](detrend.md) · [`movingAverage`](../m-o/movingAverage.md)
<!-- END GENERATED -->

Exponentially-weighted moving average of a series (`ewma` parity).

## Details

- Recurrence `yₜ = α·xₜ + (1 − α)·yₜ₋₁`, seeded with `x₀` (pandas `ewm(alpha, adjust=false).mean()`), matching the input length.
- `alpha` is in `(0, 1]`.

## Examples

### Basic Examples

```ts
ewma([1, 2, 3], 0.5); // => [1, 1.5, 2.25]
```

## See Also

[`movingAverage`](../m-o/movingAverage.md) weights a trailing window uniformly instead.
