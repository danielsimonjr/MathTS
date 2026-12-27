# groupmeans

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/anova-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/anova-models.ts)

**Surfaces:** functions export

**Usage**

```ts
groupmeans(yInput: Vec | VectorMatrix, groupsInput: readonly FactorLabel[] | readonly (readonly FactorLabel[])[]): GroupMeanEntry[]
```

**See Also:** [`anovan`](../a-c/anovan.md) · [`coeftest`](../a-c/coeftest-2.md) · [`dummyvar`](../d-e/dummyvar.md) · [`margmean`](../m-o/margmean.md) · [`varianceComponent`](../t-x/varianceComponent.md)
<!-- END GENERATED -->

Per-group means of a one-way factor.

## Details

- `groupmeans(y, groupsInput?)` takes the response vector `y` and one factor vector (or one per axis, a row per factor) and returns one `GroupMeanEntry` per group: `{ group, count, mean, std, sem }`, ordered by the group labels.

## Examples

### Basic Examples

```ts
const r = groupmeans([1, 2, 5, 6], [0, 0, 1, 1]);
[r[0].mean, r[1].mean]; // => [1.5, 5.5]
```

## See Also

[`margmean`](../m-o/margmean.md) computes the marginal means of a multi-factor model.
