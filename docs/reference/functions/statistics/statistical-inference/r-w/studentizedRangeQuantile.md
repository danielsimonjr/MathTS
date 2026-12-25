# studentizedRangeQuantile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/hypothesis-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/hypothesis-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
studentizedRangeQuantile(p: number, k: number, df: number): number
```

**See Also:** [`fTest`](../f-q/fTest.md) · [`fisherExact`](../f-q/fisherExact.md) · [`jarqueBera`](../f-q/jarqueBera.md) · [`kruskalWallis`](../f-q/kruskalWallis.md) · [`signedRankTest`](signedRankTest.md) · [`studentizedRangeCDF`](studentizedRangeCDF.md) · [`tukeyHSD`](tukeyHSD.md) · [`wilcoxon`](wilcoxon.md)
<!-- END GENERATED -->

Quantile function of the studentized range distribution.

## Details

- `studentizedRangeQuantile(p, k, df)` returns the `q` at which [`studentizedRangeCDF`](studentizedRangeCDF.md) reaches `p` in `(0, 1)`; `k >= 2` and `df > 0` are required.
- The inversion brackets `p` by doubling the upper bound and then bisects 45 times (about 1e-13 resolution); a CDF that plateaus below `p` throws instead of returning a garbage bound, and `k = Infinity` returns `Infinity` (every finite quantile is unbounded).

## Examples

### Basic Examples

```ts
studentizedRangeQuantile(0.95, 3, 10); // => 3.8767767500239074
```

## See Also

[`studentizedRangeCDF`](studentizedRangeCDF.md) is the distribution function it inverts.
