# uniformSumDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/bounded-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/bounded-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
uniformSumDist(n: number, min?: number, max?: number): Distribution
```

**See Also:** [`kumaraswamyDist`](../k-l/kumaraswamyDist.md) · [`pertDist`](../p-q/pertDist.md) · [`powerFunctionDist`](../p-q/powerFunctionDist.md) · [`symmetricBetaDist`](../s/symmetricBetaDist.md) · [`trapezoidalDist`](trapezoidalDist.md) · [`wignerSemicircleDist`](../w-z/wignerSemicircleDist.md) · [`wrappedCauchyDist`](../w-z/wrappedCauchyDist.md)
<!-- END GENERATED -->

Distribution of the sum of `n` independent uniform variables (Irwin–Hall).

## Details

- `n` is an integer from `1` to `4096`; `min < max` bounds each summand.
- The mean is `n(min+max)/2` and the variance is `n(max-min)^2/12`.
- The density is a B-spline built by positive recursion, avoiding the alternating sum that loses digits for large `n`.

## Examples

### Basic Examples

```ts
uniformSumDist(2).pdf(1); // => 1
uniformSumDist(2).mean; // => 1
uniformSumDist(2).variance; // => 0.16666666666666666
```

## See Also

[`uniformDist`](../t-v/uniformDist.md), [`triangularDist`](../t-v/triangularDist.md), [`batesDist`](../a-b/batesDist.md), and [`normalDist`](../n-o/normalDist.md).
