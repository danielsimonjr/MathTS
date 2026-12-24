# summary

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/group-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/group-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
summary(data: Record<string, readonly unknown[] | Float64Array> | readonly Record<string, unknown>[] | readonly (readonly unknown[])[] | readonly unknown[] | Float64Array): TableSummary
```

**See Also:** [`accumarray`](../a-c/accumarray.md) · [`discretize`](../d-h/discretize.md) · [`findgroups`](../d-h/findgroups.md) · [`groupcounts`](../d-h/groupcounts.md) · [`groupfilter`](../d-h/groupfilter.md) · [`groupsummary`](../d-h/groupsummary.md) · [`grouptransform`](../d-h/grouptransform.md) · [`normalize`](../m-o/normalize.md)
<!-- END GENERATED -->

Per-variable summary statistics of a table-like input (`summary` parity).

## Details

- Accepts a 1-D vector, a 2-D matrix (columns become `Var1..VarK`), a column record, or an array of row records; the result is `{ numRows, numVariables, variables }`.
- Numeric variables report `size`, `numMissing`, `min`, `q25`, `median`, `mean`, `q75`, `max`, and sample `std`, omitting missing values.
- String, boolean, and mixed variables report `size`, `numMissing`, `numUnique`, and category `counts`.

## Examples

### Basic Examples

```ts
summary([1, 2, NaN, 4]).variables.Var1.mean; // => 2.3333333333333335
summary([
  [1, 2],
  [3, 4],
]).numVariables; // => 2
```

## See Also

[`describe`](../d-h/describe.md) summarizes one numeric sample.
