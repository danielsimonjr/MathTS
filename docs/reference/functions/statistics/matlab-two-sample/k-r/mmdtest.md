# mmdtest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-two-sample/discrepancy-test.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-two-sample/discrepancy-test.ts)

**Surfaces:** functions export

**Usage**

```ts
mmdtest(X: readonly (readonly number[])[], Y: readonly (readonly number[])[], options?: MmdtestOptions): MmdtestResult
```

<!-- END GENERATED -->

Two-sample test with the squared maximum mean discrepancy.

## Details

- The null hypothesis is that the rows of `X` and `Y` have the same distribution. `X` is the reference sample: each continuous variable is standardized with its mean and standard deviation in `X`; a categorical variable adds 1 to the squared distance of two rows with different labels.
- `numPermutations` sets the number of random label shuffles (default 1,000). If `b` shuffles give a statistic at least as large as the observed one, the p-value is `(b + 1) / (numPermutations + 1)`, including the observed ordering. Set `seed` for a repeatable sequence or pass a generator as `stream`.
- The decision `h` is true when `pValue <= alpha` (default level 0.05).
- `kernelScale` scales the Gaussian kernel (default the median heuristic).

## Examples

### Basic Examples

```ts
const r = mmdtest([[0], [1], [2]], [[5], [6], [7]], { kernelScale: 1, seed: 1 });
r.statistic; // => 1.2633337940194085
r.pValue; // => 0.0979020979020979
r.h; // => false
```

## See Also

[`knntest`](knntest.md) tests the same null with nearest neighbors; [`rjtest`](rjtest.md) is one-sample; [`hoeffdingDTest`](../../correlation-measures/a-n/hoeffdingDTest.md) is an association view of the same rows.
