# statisticalPower

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/resampling-and-meta.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/resampling-and-meta.ts)

**Surfaces:** functions export

**Usage**

```ts
statisticalPower(test: (...samples: number[][]) => number | { pValue: number; }, rvs: ((n: number, rng: () => number) => number[]) | readonly ((n: number, rng: () => number) => number[])[], nObservations: number | readonly number[], opts?: StatisticalPowerOptions): StatisticalPowerResult
```

**See Also:** [`combinePvalues`](../a-e/combinePvalues.md) · [`dunnett`](../a-e/dunnett.md) · [`goodnessOfFit`](../f-q/goodnessOfFit.md) · [`logRankTest`](../f-q/logRankTest.md) · [`varianceEquivalenceTest`](varianceEquivalenceTest.md) · [`verifyTestAssumptions`](verifyTestAssumptions.md)
<!-- END GENERATED -->

Monte-Carlo power of any hypothesis test.

## Details

- `statisticalPower(test, rvs, nObservations, opts?)` matches `scipy.stats.power`: `test` is the statistic runner (returns a p-value number or `{ pValue }`), and `rvs` draws the samples under the alternative (one sampler or one per sample, each `(n, rng) => number[]`).
- `nObservations` sets the sample size(s); `opts` carries `significance` (default `0.01`), `resamples` (default `1000`) and `seed`.
- The result is `{ power, pValues }`: the empirical rejection rate `P(pValue <= significance)` and the per-replicate p-values.

## Examples

### Basic Examples

```ts
const r = statisticalPower(
  (a, b) => wilcoxon(a, b),
  [
    (n, rng) => Array.from({ length: n }, () => rng() + 0.3),
    (n, rng) => Array.from({ length: n }, () => rng()),
  ],
  8,
  { resamples: 100, seed: 1 }
);
r.power; // => 0.1
```

## See Also

[`verifyTestAssumptions`](verifyTestAssumptions.md) checks the conditions before a test.
