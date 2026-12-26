# sumSquaredDeviations

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/stable.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/stable.ts)

**Surfaces:** package root

**Usage**

```ts
sumSquaredDeviations(xs: ArrayLike<number>): number
```

**See Also:** [`divideByScale`](../a-r/divideByScale.md) · [`extrema`](../a-r/extrema.md) · [`neumaierCumsum`](../a-r/neumaierCumsum.md) · [`neumaierSum`](../a-r/neumaierSum.md) · [`pairwiseDot`](../a-r/pairwiseDot.md) · [`pairwiseDotChecked`](../a-r/pairwiseDotChecked.md) · [`pairwiseSum`](../a-r/pairwiseSum.md) · [`pairwiseSumChecked`](../a-r/pairwiseSumChecked.md)
<!-- END GENERATED -->

The numerically stable sum of squared deviations from the mean.

## Details

- `sumSquaredDeviations(xs)` returns `Σ(xᵢ − x̄)²` — the numerator of a variance — without materializing the deviation vector.
- The mean is computed with `pairwiseSum`, and the residual mean-bias term `(Σd)²/n` corrects the systematic error a plain `Σd²` carries on a large pedestal.
- When every value is finite the sums run on `xᵢ − x₀`: the shift keeps a mean near `1e308` from overflowing before the deviations are formed.
- Non-finite values keep the unshifted path, so `NaN` propagates (the variance stays NaN, as in NumPy) and genuinely infinite spreads return `Infinity`.
- Fewer than two elements give `0`; divide by `n`, `n − 1` or `n + 1` for the uncorrected, unbiased or biased variance.

## Options

- None.

## Examples

### Basic Examples

```ts
sumSquaredDeviations([1, 2, 3, 4]); // => 5
sumSquaredDeviations([5]); // => 0
```

## See Also

[`stdFromSquaredDeviations`](stdFromSquaredDeviations.md) scales the root of this sum, [`sumSquaredDeviationsChecked`](sumSquaredDeviationsChecked.md) is the checked form, and [`scaleForVariance`](scaleForVariance.md) picks the exact power-of-2 scale for the caller.
