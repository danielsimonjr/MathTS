# dummyvar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/anova-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/anova-models.ts)

**Surfaces:** functions export

**Usage**

```ts
dummyvar(group: readonly FactorLabel[] | readonly (readonly FactorLabel[])[]): number[][]
```

**See Also:** [`anovan`](../a-c/anovan.md) · [`coeftest`](../a-c/coeftest-2.md) · [`groupmeans`](../g-k/groupmeans.md) · [`margmean`](../m-o/margmean.md) · [`varianceComponent`](../t-x/varianceComponent.md)
<!-- END GENERATED -->

Dummy (indicator) coding of group labels.

## Details

- `dummyvar(group)` maps each label of the factor vector `group` to a row of the indicator matrix: one column per distinct level, `1` where the label equals that level. A list of factor vectors is accepted as well (columns per vector).

## Examples

### Basic Examples

```ts
dummyvar([0, 1, 1, 2]); // => [[1, 0, 0], [0, 1, 0], [0, 1, 0], [0, 0, 1]]
```

## See Also

[`anovan`](../a-c/anovan.md) uses this coding internally, and [`designMatrix`](designMatrix-2.md) offers it per column.
