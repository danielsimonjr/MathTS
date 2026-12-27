# ranova

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/repeated-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/repeated-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
ranova(rmOrData: RepeatedMeasuresModel | NativeMatrixInput<readonly (readonly number[])[]>, contrast?: readonly (readonly number[])[]): RanovaResult
```

**See Also:** [`fitrm`](../f/fitrm.md) · [`mauchly`](../m-o/mauchly.md) · [`sphericityEpsilon`](../s/sphericityEpsilon.md)
<!-- END GENERATED -->

Repeated-measures ANOVA of a fitted model.

## Details

- `ranova(rmOrData, contrast?)` accepts the `fitrm` model (or the raw subject-observation matrix) and reports the within-subject ANOVA table: one row per within-effect with `sumSq`, `df`, `meanSq`, `pValue` and the sphericity-corrected `pValueGG`, `pValueHF`, `pValueLB`, plus the `Error(Time)` row.
- A `contrast` matrix (one column per repeated measure) defines the measured contrast instead of the raw times.

## Examples

### Basic Examples

```ts
const m = fitrm([
  [1, 2, 3],
  [2, 3, 4],
  [3, 4, 5],
]);
ranova(m).table[0].df; // => 2
```

## See Also

[`mauchly`](../m-o/mauchly.md) and [`sphericityEpsilon`](../s/sphericityEpsilon.md) report the condition the corrections answer.
