# trapezoidalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/bounded-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/bounded-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
trapezoidalDist(c: number, d: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`kumaraswamyDist`](../k-l/kumaraswamyDist.md) · [`pertDist`](../p-q/pertDist.md) · [`powerFunctionDist`](../p-q/powerFunctionDist.md) · [`symmetricBetaDist`](../s/symmetricBetaDist.md) · [`uniformSumDist`](uniformSumDist.md) · [`wignerSemicircleDist`](../w-z/wignerSemicircleDist.md) · [`wrappedCauchyDist`](../w-z/wrappedCauchyDist.md)
<!-- END GENERATED -->

Continuous trapezoidal distribution on `[0, 1]`, shifted and scaled.

## Details

- `0 <= c <= d <= 1` must hold; the density rises on `[0, c]`, is constant on `[c, d]`, and falls on `[d, 1]`.
- The height of the constant part is `2/(1 + d - c)`.
- `trapezoidalDist(0, 1)` is the uniform law and `trapezoidalDist(c, c)` the triangular law.

## Examples

### Basic Examples

```ts
trapezoidalDist(0.25, 0.75).pdf(0.5); // => 1.3333333333333333
trapezoidalDist(0.25, 0.75).mean; // => 0.5
```

## See Also

[`uniformDist`](../t-v/uniformDist.md), [`triangularDist`](../t-v/triangularDist.md), [`pertDist`](../p-q/pertDist.md), and [`betaDist`](../a-b/betaDist.md).
