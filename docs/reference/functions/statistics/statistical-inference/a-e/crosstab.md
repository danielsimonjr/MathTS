# crosstab

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/contingency-tables.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/contingency-tables.ts)

**Surfaces:** functions export

**Usage**

```ts
crosstab<TR extends number | string, TC extends number | string>(x: readonly TR[] | Float64Array, y: readonly TC[] | Float64Array): TwoWayCrosstabResult<TR, TC>
crosstab(sequences: readonly (readonly CrosstabValue[])[], opts?: CrosstabOptions): CrosstabResult
```

**See Also:** [`contingencyAssociation`](contingencyAssociation.md) · [`contingencyMargins`](contingencyMargins.md) · [`expectedFreq`](expectedFreq.md) · [`oddsRatio`](../f-q/oddsRatio.md) · [`relativeRisk`](../r-w/relativeRisk.md)
<!-- END GENERATED -->
