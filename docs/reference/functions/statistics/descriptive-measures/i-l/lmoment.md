# lmoment

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
lmoment(sample: NumericSeq, order: number, opts?: Omit<LMomentOptions, 'order'>): number
lmoment(sample: NumericSeq, orderOrOpts?: readonly number[] | LMomentOptions, optsArg?: Omit<LMomentOptions, 'order'>): number[]
```

**See Also:** [`ContraharmonicMean`](../_-c/ContraharmonicMean.md) · [`FactorialMoment`](../d-h/FactorialMoment.md) · [`MomentEvaluate`](../m-o/MomentEvaluate.md) · [`PowerSymmetricPolynomial`](../p-r/PowerSymmetricPolynomial.md) · [`QnDispersion`](../p-r/QnDispersion.md) · [`QuartileDeviation`](../p-r/QuartileDeviation.md) · [`QuartileSkewness`](../p-r/QuartileSkewness.md) · [`SnDispersion`](../s/SnDispersion.md)
<!-- END GENERATED -->

Sample L-moments, or L-moment ratios for orders 3 and up (`scipy.stats.lmoment` parity).

## Details

- The default order list is `[1, 2, 3, 4]` and returns the array `[l₁, l₂, t₃, t₄]`.
- With `{ standardize: true }` (the default) orders above 2 divide by `l₂`: order 3 is the L-skewness and order 4 the L-kurtosis. `{ standardize: false }` returns the plain L-moments.
- A scalar `order` returns a scalar; an array returns an array in that order.
- A NaN in the input propagates NaN; `{ sorted: true }` trusts an ascending input.

## Examples

### Basic Examples

```ts
lmoment([1, 2, 3, 4, 5]); // => [3, 1, 0, 0]
lmoment([1, 2, 3, 4, 5], 2); // => 1
```

## See Also

[`skewness`](../s/skewness.md) and [`kurtosis`](../i-l/kurtosis.md) are the product-moment analogues.
