# quantityDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/composed-families/quantity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/composed-families/quantity.ts)

**Surfaces:** functions export

**Usage**

```ts
quantityDist(distribution: Distribution, unit: string): QuantityDistribution
```

<!-- END GENERATED -->

Distribution of a quantity: a number with a law, in a unit.

## Details

- `distribution` is the law of the number and `unit` the name of a unit (for example `'cm'`).
- `pdf`, `cdf` and `sf` accept any unit of the same dimension; `mean`, `median`, `mode` and `std` are quantities.

## Examples

### Basic Examples

```ts
quantityDist(normalDist(170, 10), 'cm').cdf(new Unit(1.7, 'm')); // => 0.5
quantityDist(normalDist(170, 10), 'cm').mean.toNumeric('m'); // => 1.7
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`withLocScale`](../w-z/withLocScale.md), [`transformedDist`](../t-v/transformedDist.md), and [`mixtureDist`](../m/mixtureDist.md).
