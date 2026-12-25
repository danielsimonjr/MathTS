# varianceComponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/anova-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/anova-models.ts)

**Surfaces:** functions export

**Usage**

```ts
varianceComponent(groupsOrY: readonly Vec[] | Vec | VectorMatrix, groupLabelsOrOpts?: readonly FactorLabel[] | VarianceComponentOptions, optsArg?: VarianceComponentOptions): VarianceComponentResult
```

**See Also:** [`anovan`](../a-c/anovan.md) · [`coeftest`](../a-c/coeftest-2.md) · [`dummyvar`](../d-e/dummyvar.md) · [`groupmeans`](../g-k/groupmeans.md) · [`margmean`](../m-o/margmean.md)
<!-- END GENERATED -->

Variance components of a one-way grouping.

## Details

- `varianceComponent(groups, ...)` accepts the responses with their group labels (a list of response vectors, or `y` plus labels) and returns `{ between, within, total, icc, effectiveGroupSize, method }`: the between-group, within-group and total variance estimates, the intra-class correlation `icc` and the method (`'anova'` default, `'ml'` and `'reml'` also available).

## Examples

### Basic Examples

```ts
const r = varianceComponent([1, 1, 2, 2], [0, 0, 1, 1]);
[r.icc, r.between]; // => [1, 0.5]
```

## See Also

[`anovan`](../a-c/anovan.md) tests the fixed-factor version of the same model.
