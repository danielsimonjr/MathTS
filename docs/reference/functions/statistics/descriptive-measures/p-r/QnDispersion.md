# QnDispersion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
QnDispersion(x: NumericSeq, opts?: RobustDispersionOptions): number
```

**See Also:** [`ContraharmonicMean`](../a-c/ContraharmonicMean.md) · [`FactorialMoment`](../d-h/FactorialMoment.md) · [`MomentEvaluate`](../m-o/MomentEvaluate.md) · [`PowerSymmetricPolynomial`](PowerSymmetricPolynomial.md) · [`QuartileDeviation`](QuartileDeviation.md) · [`QuartileSkewness`](QuartileSkewness.md) · [`SnDispersion`](../s/SnDispersion.md) · [`cumfreq`](../a-c/cumfreq.md)
<!-- END GENERATED -->

Rousseeuw-Croux `Qₙ` robust scale estimator (Wolfram `QnDispersion` parity).

## Details

- Computes `c·{|xᵢ − xⱼ| : i < j}₍ₖ₎` with `k = C(⌊n/2⌋ + 1, 2)`, so it needs at least 2 observations.
- The consistency factor `c` is the asymptotic Gaussian constant `≈ 2.219144465985076`, or `{ scale }`.
- `{ finiteSampleCorrection: true }` multiplies the small-sample factor `cₙ`; it defaults to false to match the Wolfram asymptotic scaling.
- A NaN in the input returns NaN.

## Examples

### Basic Examples

```ts
QnDispersion([1, 2, 3, 4, 5]); // => 2.219144465985076
QnDispersion([1, 2, 3, 4, 5], { finiteSampleCorrection: true }); // => 1.872980120736064
```

## See Also

[`SnDispersion`](../s/SnDispersion.md) is the other Rousseeuw-Croux estimator, and [`InterquartileRange`](../i-l/InterquartileRange.md) the classical robust scale.
