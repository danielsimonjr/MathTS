# centralMoment

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/moments.ts)

**Surfaces:** package root

**Usage**

```ts
centralMoment(x: number[], k: number): number
```

**See Also:** [`kurtosis`](../i-l/kurtosis.md) · [`moment`](../m-o/moment.md) · [`rankdata`](../p-r/rankdata.md) · [`skewness`](../s/skewness.md)
<!-- END GENERATED -->

Population k-th central moment `E[(x − mean)^k]`, the shared core of `skewness` and `kurtosis`.

## Details

- The divisor is `n` (population moment, the SciPy `bias=true` default), not `n − 1` or a bias-corrected factor; the sample corrections live in `skewness` and `kurtosis`, which call this core.
- `k = 2`, `k = 3` and `k = 4` have dedicated loops (the powers of the deviation computed once per element); every other `k` goes through `Math.pow`.
- An empty sample returns NaN.

## Examples

### Basic Examples

```ts
centralMoment([1, 2, 3, 4], 2); // => 1.25
centralMoment([1, 2, 3, 4], 3); // => 0
centralMoment([2, 4, 4, 4, 5, 5, 7, 9], 2); // => 4
centralMoment([], 2); // => NaN
```

## See Also

[`skewness`](../s/skewness.md) and [`kurtosis`](../i-l/kurtosis.md) are the normalized third and fourth moments, and [`moment`](../m-o/moment.md) is the raw-moment counterpart.
