# wrappedCauchyDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/bounded-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/bounded-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
wrappedCauchyDist(c: number, loc?: number): Distribution
```

**See Also:** [`kumaraswamyDist`](../k-l/kumaraswamyDist.md) · [`pertDist`](../p-q/pertDist.md) · [`powerFunctionDist`](../p-q/powerFunctionDist.md) · [`symmetricBetaDist`](../s/symmetricBetaDist.md) · [`trapezoidalDist`](../t-v/trapezoidalDist.md) · [`uniformSumDist`](../t-v/uniformSumDist.md) · [`wignerSemicircleDist`](wignerSemicircleDist.md)
<!-- END GENERATED -->

Wrapped Cauchy distribution on the circle, on `[loc, loc + 2 pi]`.

## Details

- The concentration `c` must lie in `(0, 1)`; `loc` must be finite.
- The density is `(1 - c^2)/(2 pi (1 + c^2 - 2 c cos(x)))`.
- The mean resultant length is `c`; the circular variance is `pi^2/3 + 4 sum c^k/k^2`.

## Examples

### Basic Examples

```ts
wrappedCauchyDist(0.5).cdf(Math.PI); // => 0.5
wrappedCauchyDist(0.5).mean; // => 3.141592653589793
```

## See Also

[`vonMisesDist`](../t-v/vonMisesDist.md), [`cauchyDist`](../c-d/cauchyDist.md), [`uniformDirectionDist`](../t-v/uniformDirectionDist.md), and [`symmetricBetaDist`](../s/symmetricBetaDist.md).
