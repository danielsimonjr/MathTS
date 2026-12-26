# sigmaclip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
sigmaclip(a: NumericSeq, low?: number, high?: number): SigmaClipResult
```

**See Also:** [`ContraharmonicMean`](../_-c/ContraharmonicMean.md) · [`FactorialMoment`](../d-h/FactorialMoment.md) · [`MomentEvaluate`](../m-o/MomentEvaluate.md) · [`PowerSymmetricPolynomial`](../p-r/PowerSymmetricPolynomial.md) · [`QnDispersion`](../p-r/QnDispersion.md) · [`QuartileDeviation`](../p-r/QuartileDeviation.md) · [`QuartileSkewness`](../p-r/QuartileSkewness.md) · [`SnDispersion`](SnDispersion.md)
<!-- END GENERATED -->

Iterative sigma-clipping of outliers of a sample (`scipy.stats.sigmaclip` parity).

## Details

- Repeats removals outside `mean ± threshold·std` (population std, `ddof = 0`) until a pass removes nothing.
- `low` and `high` are the multipliers below and above the mean (default `4.0` each; both must be positive).
- Returns `{ clipped, lower, upper }`, the kept values and the final fence.
- An empty or NaN-holding input returns `{ clipped: [], lower: NaN, upper: NaN }`.

## Examples

### Basic Examples

```ts
const c = sigmaclip([1, 2, 3, 3, 4, 5, 100], 2, 2);
c.clipped; // => [1, 2, 3, 3, 4, 5]
c.lower; // => 0.4180111025283888
c.upper; // => 5.581988897471611
```

## See Also

[`rmoutliers`](../p-r/rmoutliers.md) and [`scoreatpercentile`](scoreatpercentile.md).
