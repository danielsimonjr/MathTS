# cusum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/change-detection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/change-detection.ts)

**Surfaces:** functions export

**Usage**

```ts
cusum(x: SignalInput, opts?: CusumOptions): CusumResult
```

**See Also:** [`findchangepts`](../f-1/findchangepts.md) · [`seqperiod`](../s-1/seqperiod.md) · [`zerocrossrate`](../z/zerocrossrate.md)
<!-- END GENERATED -->

Mean changes by the cumulative-sum control chart.

## Details

- `cusum(x, opts?)` accumulates `U[i] = max(0, U[i-1] + x[i] - m - mshift s / 2)` and `L[i] = min(0, L[i-1] + x[i] - m + mshift s / 2)`, both 0 at the first sample (MATLAB `cusum`).
- The mean `m` and standard deviation `s` default to the sample values; `mshift` is the mean shift to detect (default 1 standard deviation), and `climit` the number of standard deviations of the decision interval (default 5).
- The result is `{ upper, lower, upperSum, lowerSum }`: the indices that crossed the limit, and the sums of the two charts; `{ all: true }` returns the sums for every sample.

## Examples

### Basic Examples

```ts
const c = cusum([1, 1, 1, 1, 3, 3, 3, 3]);
c.upper.length; // => 0
```

## See Also

[`findchangepts`](../f-1/findchangepts.md) locates the change point itself.
