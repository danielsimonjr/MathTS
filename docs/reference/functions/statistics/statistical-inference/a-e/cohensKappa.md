# cohensKappa

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/proportion-intervals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/proportion-intervals.ts)

**Surfaces:** functions export

**Usage**

```ts
cohensKappa(matrixInput: NativeMatrixInput<readonly (readonly number[])[]>): number
```

**See Also:** [`newcombePairedInterval`](../f-q/newcombePairedInterval.md) · [`wilsonInterval`](../r-w/wilsonInterval.md)
<!-- END GENERATED -->

Cohen's kappa for a square agreement matrix of counts.

## Details

- `cohensKappa(matrix)` returns `(p_o - p_e) / (1 - p_e)`, where `p_o` is the trace over the total and `p_e` the chance agreement from the row and column sums.
- The matrix must be square, non-empty, and hold non-negative finite counts with a positive total; violations throw a `RangeError`.
- Agreement by chance of 1 (every rating in one cell) gives `NaN`.

## Examples

### Basic Examples

```ts
cohensKappa([
  [20, 5],
  [5, 20],
]); // => 0.6
cohensKappa([
  [20, 5, 5],
  [5, 20, 5],
  [5, 5, 20],
]); // => 0.5
```

## See Also

[`wilsonInterval`](../r-w/wilsonInterval.md) bounds a single proportion; [`mcnemar`](../f-q/mcnemar.md) tests the paired 2x2 form.
