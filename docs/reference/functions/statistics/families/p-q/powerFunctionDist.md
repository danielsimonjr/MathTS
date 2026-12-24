# powerFunctionDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/bounded-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/bounded-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
powerFunctionDist(a: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`kumaraswamyDist`](../k-l/kumaraswamyDist.md) · [`pertDist`](pertDist.md) · [`symmetricBetaDist`](../s/symmetricBetaDist.md) · [`trapezoidalDist`](../t-v/trapezoidalDist.md) · [`uniformSumDist`](../t-v/uniformSumDist.md) · [`wignerSemicircleDist`](../w-z/wignerSemicircleDist.md) · [`wrappedCauchyDist`](../w-z/wrappedCauchyDist.md)
<!-- END GENERATED -->

Continuous power-function distribution on `[loc, loc + scale]`.

## Details

- The shape `a > 0` must be positive; `loc` finite and `scale` positive.
- The density is `a x^(a-1)` on `[0, 1]` before the location-scale shift.
- The CDF is `x^a`; the mean is `a/(a+1)` and the variance is `a/((a+2)(a+1)^2)`.
- `powerFunctionDist(1)` is the uniform distribution.

## Examples

### Basic Examples

```ts
powerFunctionDist(2).cdf(0.5); // => 0.25
powerFunctionDist(2).pdf(0.5); // => 1
powerFunctionDist(2).mean; // => 0.6666666666666666
```

## See Also

[`uniformDist`](../t-v/uniformDist.md), [`kumaraswamyDist`](../k-l/kumaraswamyDist.md), [`betaDist`](../a-b/betaDist.md), and [`pertDist`](../p-q/pertDist.md).
