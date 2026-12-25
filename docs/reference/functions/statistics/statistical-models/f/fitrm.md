# fitrm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/repeated-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/repeated-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
fitrm(responsesInput: NativeMatrixInput<readonly (readonly number[])[]>, opts?: FitrmOptions): RepeatedMeasuresModel
```

**See Also:** [`mauchly`](../m-o/mauchly.md) · [`ranova`](../p-r/ranova.md) · [`sphericityEpsilon`](../s/sphericityEpsilon.md)
<!-- END GENERATED -->

Fits a repeated-measures model to subject-observation rows.

## Details

- `fitrm(responsesInput, opts?)` treats each row of the numeric matrix as one subject (its ordered repeated measurements) and returns the `RepeatedMeasuresModel` with `responses`, the between-subject design `betweenDesign` (`betweenNames`, `betweenTermRanges`), the `withinName`, the fitted `coefficients`, `residuals`, the pooled `covariance`, `numSubjects`, `numMeasures` and `dfError`.
- Feed the model (or the raw data again) to [`ranova`](../p-r/ranova.md), [`mauchly`](../m-o/mauchly.md) and [`sphericityEpsilon`](../s/sphericityEpsilon.md).

## Examples

### Basic Examples

```ts
const m = fitrm([
  [1, 2, 3],
  [2, 3, 4],
  [3, 4, 5],
]);
[m.numSubjects, m.numMeasures]; // => [3, 3]
```

## See Also

[`ranova`](../p-r/ranova.md) reports the within-factor ANOVA of the model.
