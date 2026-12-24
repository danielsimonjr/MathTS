# symmetricBetaDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/bounded-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/bounded-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
symmetricBetaDist(c: number): Distribution
```

**See Also:** [`kumaraswamyDist`](../k-l/kumaraswamyDist.md) · [`pertDist`](../p-q/pertDist.md) · [`powerFunctionDist`](../p-q/powerFunctionDist.md) · [`trapezoidalDist`](../t-v/trapezoidalDist.md) · [`uniformSumDist`](../t-v/uniformSumDist.md) · [`wignerSemicircleDist`](../w-z/wignerSemicircleDist.md) · [`wrappedCauchyDist`](../w-z/wrappedCauchyDist.md)
<!-- END GENERATED -->

Symmetric beta (R) distribution on `[-1, 1]`.

## Details

- The shape `c > 0` must be positive.
- The density is proportional to `(1 - x^2)^(c/2 - 1)`; it is the rescaled `betaDist(c/2, c/2)`.
- `c = 2` is the uniform law and `c = 3` the semicircle law.
- For an integer `c`, it is the law of one coordinate of a uniform point on the sphere in `R^(c+1)`.

## Examples

### Basic Examples

```ts
symmetricBetaDist(4).cdf(0); // => 0.5
symmetricBetaDist(4).variance; // => 0.2
```

## See Also

[`betaDist`](../a-b/betaDist.md), [`wignerSemicircleDist`](../w-z/wignerSemicircleDist.md), [`arcsineDist`](../a-b/arcsineDist.md), and [`uniformDist`](../t-v/uniformDist.md).
