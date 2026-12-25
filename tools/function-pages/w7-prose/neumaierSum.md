Sum with Neumaier compensation.

## Details

- `neumaierSum(xs)` tracks the low-order bits each addition throws away and folds them back in at the end, so the result is correctly rounded for practical purposes — the equivalent of Python's `math.fsum`.
- Classic Kahan compensation loses the correction when the addend is larger than the running sum; Neumaier's variant does not. For `[1e16, 1, -1e16]` it returns `1`, where naive and pairwise summation both return `0`.
- The cost is 2–4× the time of `pairwiseSum`, so it is opt-in: reach for it when catastrophic cancellation is possible — near-zero results of large terms, long-running accumulators and conservation checks.

## Options

- None.

## Examples

### Basic Examples

```ts
neumaierSum([1, 2, 3, 4]); // => 10
neumaierSum([1e16, 1, -1e16]); // => 1
```

## See Also

[`neumaierCumsum`](neumaierCumsum.md) carries the same compensation through the running prefixes, and [`pairwiseSum`](pairwiseSum.md) is the faster default sum.
