# pearsonCoefficientDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/pearson-coefficients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/pearson-coefficients.ts)

**Surfaces:** functions export

**Usage**

```ts
pearsonCoefficientDist(a1: number, a0: number, b2: number, b1: number, b0: number): Distribution
```

<!-- END GENERATED -->

Pearson distribution from the coefficients of its differential equation.

## Details

- The density satisfies `f'(x)/f(x) = -(a1 x + a0)/(b2 x^2 + b1 x + b0)`.
- This form reaches the laws without a finite fourth moment, as the Cauchy law.

## Examples

### Basic Examples

```ts
pearsonCoefficientDist(1, -2, 0, 0, 9).std; // => 3
pearsonCoefficientDist(1, -2, 0, 0, 9).mean; // => 2
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`pearsonDist`](../p-q/pearsonDist.md), [`pearson3Dist`](../p-q/pearson3Dist.md), and [`gammaDist`](../g/gammaDist.md).
