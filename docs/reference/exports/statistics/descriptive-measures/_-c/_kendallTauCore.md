# _kendallTauCore

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-stats.ts)

**Surfaces:** package root

**Usage**

```ts
_kendallTauCore(x: Vec, y: Vec): { tau: number; P: number; Q: number; hasTies: boolean; n: number; }
```

**See Also:** [`describe`](../d-h/describe.md) · [`gmean`](../d-h/gmean.md) · [`histogram`](../d-h/histogram.md) · [`hmean`](../d-h/hmean.md) · [`iqr`](../i-l/iqr.md) · [`kendallTau`](../i-l/kendallTau.md) · [`ptp`](../p-r/ptp.md) · [`sem`](../s/sem.md)
<!-- END GENERATED -->

Computes Kendall's rank correlation τ for paired samples and returns the pair counts the p-value calculations need.

## Details

- Returns `{ tau, P, Q, hasTies, n }`: `P` is the concordant pair count and `Q` the discordant count; `tau = (P − Q) / sqrt((n0 − n1)(n0 − n2))` with `n0 = n(n−1)/2` and `n1, n2` the within-variable tie pair counts (τ-b, SciPy's `kendalltau` default).
- `hasTies` reports whether either sample holds them, which decides whether the exact p-value of [`kendallPExact`](../i-l/kendallPExact.md) applies. The exact branch runs when [`kendallShouldUseExact`](../i-l/kendallShouldUseExact.md) says so.
- Two inputs of unequal length throw `kendallTau: inputs must have equal length`. Fewer than 2 pairs or a NaN in either input gives `tau: NaN` (the SciPy `nan_policy='propagate'` convention) with zeroed counts.
- The zero denominator of a fully tied sample gives `tau: NaN` instead of a division by zero.

## Examples

### Basic Examples

```ts
_kendallTauCore([1, 2, 3, 4], [1, 3, 2, 4]); // => {"tau":0.6666666666666666,"P":5,"Q":1,"hasTies":false,"n":4}
_kendallTauCore([1, 2, 3, 4], [4, 3, 2, 1]); // => {"tau":-1,"P":0,"Q":6,"hasTies":false,"n":4}
```

## See Also

[`kendallTau`](../i-l/kendallTau.md) is the public τ value, and [`kendallPExact`](../i-l/kendallPExact.md) with [`kendallShouldUseExact`](../i-l/kendallShouldUseExact.md) are the exact p-value pair the counts feed.
