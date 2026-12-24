# SnDispersion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
SnDispersion(x: NumericSeq, opts?: RobustDispersionOptions): number
```

**See Also:** [`ContraharmonicMean`](../a-c/ContraharmonicMean.md) · [`FactorialMoment`](../d-h/FactorialMoment.md) · [`MomentEvaluate`](../m-o/MomentEvaluate.md) · [`PowerSymmetricPolynomial`](../p-r/PowerSymmetricPolynomial.md) · [`QnDispersion`](../p-r/QnDispersion.md) · [`QuartileDeviation`](../p-r/QuartileDeviation.md) · [`QuartileSkewness`](../p-r/QuartileSkewness.md) · [`cumfreq`](../a-c/cumfreq.md)
<!-- END GENERATED -->

Rousseeuw-Croux `Sₙ` robust scale estimator (Wolfram `SnDispersion` parity).

## Details

- Computes `1.1926 · lomedᵢ(himedⱼ≠ᵢ|xᵢ − xⱼ|)`: for each i, the high median of the distances to the other points; then the low median over i.
- The consistency factor is the asymptotic Gaussian constant `1.1926`, or `{ scale }`; `{ finiteSampleCorrection: true }` multiplies the small-sample factor `cₙ` (default false, Wolfram scaling).
- Requires at least 2 observations; a NaN in the input returns NaN.

## Examples

### Basic Examples

```ts
SnDispersion([1, 2, 3, 4, 5]); // => 2.3852
```

## See Also

[`QnDispersion`](../p-r/QnDispersion.md) is the other Rousseeuw-Croux estimator.
