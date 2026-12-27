# kumaraswamyDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/bounded-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/bounded-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
kumaraswamyDist(a: number, b: number): Distribution
```

**See Also:** [`pertDist`](../p-q/pertDist.md) · [`powerFunctionDist`](../p-q/powerFunctionDist.md) · [`symmetricBetaDist`](../s/symmetricBetaDist.md) · [`trapezoidalDist`](../t-v/trapezoidalDist.md) · [`uniformSumDist`](../t-v/uniformSumDist.md) · [`wignerSemicircleDist`](../w-z/wignerSemicircleDist.md) · [`wrappedCauchyDist`](../w-z/wrappedCauchyDist.md)
<!-- END GENERATED -->

Continuous Kumaraswamy distribution on `[0, 1]`.

## Details

- The shapes `a > 0` and `b > 0` at the lower and upper ends must both be positive.
- The survival function is `(1 - x^a)^b`; the CDF is `1 - (1 - x^a)^b`.
- The density is `a b x^(a-1) (1 - x^a)^(b-1)`.
- The mean is `b Gamma(1 + 1/a) Gamma(b) / Gamma(1 + 1/a + b)`.

## Examples

### Basic Examples

```ts
kumaraswamyDist(2, 3).sf(0.5); // => 0.421875
kumaraswamyDist(2, 3).pdf(0.5); // => 1.6875
kumaraswamyDist(2, 3).mean; // => 0.4571428571428576
```

## See Also

[`betaDist`](../a-b/betaDist.md), [`powerFunctionDist`](../p-q/powerFunctionDist.md), [`uniformDist`](../t-v/uniformDist.md), and [`wakebyDist`](../w-z/wakebyDist.md).
