# zscore

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-stats.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
zscore(x: Vec, opts?: ZScoreOptions): number[]
zscore(x: VectorMatrix, opts?: ZScoreOptions): OutputMatrix
```

**See Also:** [`_kendallTauCore`](../_-c/_kendallTauCore.md) · [`describe`](../d-h/describe.md) · [`gmean`](../d-h/gmean.md) · [`histogram`](../d-h/histogram.md) · [`hmean`](../d-h/hmean.md) · [`iqr`](../i-l/iqr.md) · [`kendallTau`](../i-l/kendallTau.md) · [`ptp`](../p-r/ptp.md)
<!-- END GENERATED -->

Z-scores of a sample: `(x − mean) / std`, population std (`ddof = 0`) by default.

## Details

- `{ ddof: 1 }` uses the sample standard deviation (the MATLAB default); `ddof` is a non-negative integer, and a size of `ddof` or fewer returns all-NaN scores.
- `nanPolicy` (alias `nan_policy`) is `'propagate'` (default), `'omit'`, or `'raise'`; `skipNaN` is the NumPy spelling of `'omit'`.
- A constant input throws.
- A NaN propagates under the default policy, is omitted under `'omit'`, and throws under `'raise'`.
- An empty vector returns `[]`.

## Examples

### Basic Examples

```ts
zscore([1, 2, 3]); // => [-1.224744871391589, 0, 1.224744871391589]
zscore([1, 2, 3], { ddof: 1 }); // => [-1, 0, 1]
```

### Possible Issues

- A constant input throws.

## See Also

[`sem`](../s/sem.md) and [`variation`](../t-v/variation.md).
