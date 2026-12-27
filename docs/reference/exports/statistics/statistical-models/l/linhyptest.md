# linhyptest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/linear-model.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/linear-model.ts)

**Surfaces:** functions export

**Usage**

```ts
linhyptest(b: readonly number[] | Float64Array, covb: readonly (readonly number[])[], c?: readonly number[] | Float64Array | null, H?: readonly (readonly number[])[] | null, dfe?: number): LinHypTestResult
```

**See Also:** [`fitlm`](../f/fitlm.md)
<!-- END GENERATED -->

Linear hypothesis test on coefficient estimates: `c' b = d`.

## Details

- `linhyptest(b, covb, c?, H?, dfe?)` tests the linear hypothesis `c' b = d` (single vector, or `H' b` for a matrix `H`) given the estimate vector `b`, its covariance matrix `covb`, and residual degrees of freedom `dfe`.
- `c` (or `H`) defaults to the unit constraint; the result `LinHypTestResult` carries the F statistic, its p-value and the degrees of freedom.
- Use it to test a linear combination of [`fitlm`](../f/fitlm.md) or [`ols`](../m-o/ols.md) estimates without refitting.

## Examples

### Basic Examples

```ts
linhyptest(
  [1.96, 0.12],
  [
    [1, 0],
    [0, 1],
  ]
).pValue; // => 0.14543878537061505
```

## See Also

[`fitlm`](../f/fitlm.md) and [`ols`](../m-o/ols.md) produce the estimates this test consumes.
