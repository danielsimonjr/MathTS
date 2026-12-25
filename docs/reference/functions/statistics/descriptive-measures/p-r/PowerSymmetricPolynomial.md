# PowerSymmetricPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
PowerSymmetricPolynomial(r: number | readonly number[], x: NumericSeq): number
```

**See Also:** [`ContraharmonicMean`](../_-c/ContraharmonicMean.md) · [`FactorialMoment`](../d-h/FactorialMoment.md) · [`MomentEvaluate`](../m-o/MomentEvaluate.md) · [`QnDispersion`](QnDispersion.md) · [`QuartileDeviation`](QuartileDeviation.md) · [`QuartileSkewness`](QuartileSkewness.md) · [`SnDispersion`](../s/SnDispersion.md) · [`cumfreq`](../_-c/cumfreq.md)
<!-- END GENERATED -->

Power-sum symmetric polynomial of a data vector: `p_r(x) = Σ xᵢ^r` (Wolfram `PowerSymmetricPolynomial` parity).

## Details

- `r` is a non-negative integer, or an array of them whose product `p_{r₁}·p_{r₂}·…` is returned.
- Order 0 returns the sample size.
- A NaN in the input returns NaN.

## Examples

### Basic Examples

```ts
PowerSymmetricPolynomial(2, [1, 2, 3]); // => 14
PowerSymmetricPolynomial([1, 2], [1, 2, 3]); // => 84
```

## See Also

[`AugmentedSymmetricPolynomial`](../a-c/AugmentedSymmetricPolynomial.md) composes these power sums into the augmented polynomial.
