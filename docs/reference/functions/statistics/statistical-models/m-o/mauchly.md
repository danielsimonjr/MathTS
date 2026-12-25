# mauchly

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/repeated-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/repeated-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
mauchly(rmOrData: RepeatedMeasuresModel | NativeMatrixInput<readonly (readonly number[])[]>, contrast?: readonly (readonly number[])[]): MauchlyResult
```

**See Also:** [`fitrm`](../f/fitrm.md) · [`ranova`](../p-r/ranova.md) · [`sphericityEpsilon`](../s/sphericityEpsilon.md)
<!-- END GENERATED -->

Mauchly's sphericity test of a repeated-measures model.

## Details

- `mauchly(rmOrData, contrast?)` accepts the `fitrm` model (or the raw subject-observation matrix) and returns `{ W, chiStat, df, pValue }`: Mauchly's `W` statistic, the chi-squared statistic (`null` when `W` is degenerate), its degrees of freedom and the p-value against sphericity.

## Examples

### Basic Examples

```ts
const m = fitrm([
  [1, 2, 3],
  [2, 3, 4],
  [3, 4, 5],
]);
mauchly(m).W; // => 0
```

## See Also

[`sphericityEpsilon`](../s/sphericityEpsilon.md) reports the correction factors, and [`ranova`](../p-r/ranova.md) applies them.
