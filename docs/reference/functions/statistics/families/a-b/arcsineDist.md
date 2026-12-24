# arcsineDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/bounded-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/bounded-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
arcsineDist(a?: number, b?: number): Distribution
```

**See Also:** [`anglitDist`](anglitDist.md) · [`argusDist`](argusDist.md) · [`bradfordDist`](bradfordDist.md) · [`cosineDist`](../c-d/cosineDist.md) · [`generalizedHalfLogisticDist`](../g/generalizedHalfLogisticDist.md)
<!-- END GENERATED -->

Arcsine distribution on `[a, b]`.

## Details

- The lower end `a` and upper end `b > a` must be finite.
- The CDF is `(2/pi) asin(sqrt((x-a)/(b-a)))`.
- The mean is `(a+b)/2` and the variance is `(b-a)^2/8`.

## Examples

### Basic Examples

```ts
arcsineDist().cdf(0.25); // => 0.33333333333333337
arcsineDist().mean; // => 0.5
```

## See Also

[`betaDist`](../a-b/betaDist.md), [`uniformDist`](../t-v/uniformDist.md), [`wignerSemicircleDist`](../w-z/wignerSemicircleDist.md), and [`symmetricBetaDist`](../s/symmetricBetaDist.md).
