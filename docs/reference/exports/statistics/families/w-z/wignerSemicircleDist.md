# wignerSemicircleDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/bounded-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/bounded-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
wignerSemicircleDist(radius?: number, center?: number): Distribution
```

**See Also:** [`kumaraswamyDist`](../k-l/kumaraswamyDist.md) · [`pertDist`](../p-q/pertDist.md) · [`powerFunctionDist`](../p-q/powerFunctionDist.md) · [`symmetricBetaDist`](../s/symmetricBetaDist.md) · [`trapezoidalDist`](../t-v/trapezoidalDist.md) · [`uniformSumDist`](../t-v/uniformSumDist.md) · [`wrappedCauchyDist`](wrappedCauchyDist.md)
<!-- END GENERATED -->

Continuous Wigner semicircle distribution on `[center - radius, center + radius]`.

## Details

- The radius must be positive and the center finite.
- The density is a semicircle of radius `radius` centered at `center`.
- The variance is `radius^2/4`; `wignerSemicircleDist(2).variance` is `1`.
- It is the rescaled `symmetricBetaDist(3)`.

## Examples

### Basic Examples

```ts
wignerSemicircleDist(2).variance; // => 1
wignerSemicircleDist(2).mean; // => 0
```

## See Also

[`symmetricBetaDist`](../s/symmetricBetaDist.md), [`betaDist`](../a-b/betaDist.md), [`arcsineDist`](../a-b/arcsineDist.md), and [`uniformDist`](../t-v/uniformDist.md).
