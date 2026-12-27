# trimmedMean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
trimmedMean(x: Vec | VectorMatrix, proportion: number, opts?: TrimmedMeanOptions): number
```

**See Also:** [`_kendallTauCore`](../_-c/_kendallTauCore.md) · [`describe`](../d-h/describe.md) · [`gmean`](../d-h/gmean.md) · [`histogram`](../d-h/histogram.md) · [`hmean`](../d-h/hmean.md) · [`iqr`](../i-l/iqr.md) · [`kendallTau`](../i-l/kendallTau.md) · [`ptp`](../p-r/ptp.md)
<!-- END GENERATED -->

Trimmed mean: drop `proportion` of the sorted data from each tail, then take the mean.

## Details

- `proportion` is a per-tail share in `[0, 0.5)` (SciPy `trim_mean`). With `{ percent: true }` it is a total percentage in `[0, 100)` split equally across the two tails (MATLAB).
- `flag` picks the tail-count rounding: `'floor'` (default, SciPy), `'round'` (MATLAB default), or `'weighted'`, which weights the two boundary values by the fractional tail count.
- `{ skipNaN: true }` (or `nanPolicy: 'omit'`) computes over the values that are not NaN; `'raise'` throws on NaN; the default propagates NaN.
- A tail count `k` with `2k >= n` returns `NaN`.
- An unknown option name throws a `TypeError`.

## Examples

### Basic Examples

```ts
trimmedMean([1, 2, 3, 4, 5], 0.2); // => 3
trimmedMean([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.2, { flag: 'round' }); // => 5.5
```

## See Also

[`trim1`](trim1.md), [`trimboth`](trimboth.md), and [`TrimmedVariance`](TrimmedVariance.md) trim with related policies.
