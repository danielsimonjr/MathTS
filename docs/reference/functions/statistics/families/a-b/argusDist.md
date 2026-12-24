# argusDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/bounded-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/bounded-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
argusDist(chi: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`anglitDist`](anglitDist.md) · [`arcsineDist`](arcsineDist.md) · [`bradfordDist`](bradfordDist.md) · [`cosineDist`](../c-d/cosineDist.md) · [`generalizedHalfLogisticDist`](../g/generalizedHalfLogisticDist.md)
<!-- END GENERATED -->

ARGUS distribution on `[0, 1]`.

## Details

- The shape `chi > 0` must be positive; `loc` finite and `scale` positive.
- The density is proportional to `x sqrt(1 - x^2) exp(-chi^2 (1 - x^2)/2)`.

## Examples

### Basic Examples

```ts
argusDist(1).mean; // => 0.6187026683551836
```

## See Also

[`betaDist`](../a-b/betaDist.md), [`arcsineDist`](../a-b/arcsineDist.md), [`rayleighDist`](../r/rayleighDist.md), and [`uniformDist`](../t-v/uniformDist.md).
