# anglitDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/bounded-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/bounded-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
anglitDist(loc?: number, scale?: number): Distribution
```

**See Also:** [`arcsineDist`](arcsineDist.md) · [`argusDist`](argusDist.md) · [`bradfordDist`](bradfordDist.md) · [`cosineDist`](../c-d/cosineDist.md) · [`generalizedHalfLogisticDist`](../g/generalizedHalfLogisticDist.md)
<!-- END GENERATED -->

Anglit distribution with density `cos(2x)` on `[-pi/4, pi/4]`.

## Details

- The location `loc` is finite and the scale positive.
- The density is `cos(2x)` on `[-pi/4, pi/4]`.
- The variance is `pi^2/16 - 1/2`.

## Examples

### Basic Examples

```ts
anglitDist().cdf(0); // => 0.5
anglitDist().variance; // => 0.11685027506808487
```

## See Also

[`cosineDist`](../c-d/cosineDist.md), [`arcsineDist`](../a-b/arcsineDist.md), [`wignerSemicircleDist`](../w-z/wignerSemicircleDist.md), and [`uniformDist`](../t-v/uniformDist.md).
