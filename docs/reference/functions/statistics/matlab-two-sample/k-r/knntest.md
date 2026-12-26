# knntest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-two-sample/neighbor-test.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-two-sample/neighbor-test.ts)

**Surfaces:** functions export

**Usage**

```ts
knntest(X: readonly (readonly number[])[], Y: readonly (readonly number[])[], options?: KnntestOptions): KnntestResult
```

<!-- END GENERATED -->

Two-sample test with nearest neighbors.

## Details

- The rows of both samples are joined and the statistic is the share of the `k` nearest neighbors of every row that come from the same sample as the row; it is large when the samples differ.
- `numNeighbors` defaults to `min(5, m+n-1)`; `distance` defaults to `'seuclidean'` for continuous variables, `'hamming'` for fully categorical data and `'goodall3'` for a mix; mixed distances need `'hamming'` or `'goodall3'`.
- By default a normal approximation uses the exact permutation mean and variance. Set `numPermutations` to estimate the p-value by shuffling labels. A `seed` makes those shuffles repeatable. The test level `alpha` defaults to 0.05.

## Examples

### Basic Examples

```ts
const r = knntest([[0], [1], [2]], [[10], [11], [12]], { numNeighbors: 1 });
r.statistic; // => 1
r.pValue; // => 0.013357849223589714
```

## See Also

[`mmdtest`](mmdtest.md) tests the same null with kernel mean discrepancy; [`rjtest`](rjtest.md) is one-sample; [`somersd`](../../correlation-measures/p-x/somersd.md) sorts paired rows instead.
