# moodMedianTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-tests.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
moodMedianTest(groups: NativeMatrixInput<readonly (Vec | VectorMatrix)[]>): { statistic: number; pValue: number; grandMedian: number; }
```

**See Also:** [`gTest`](gTest.md) · [`jackknife`](jackknife.md) · [`powerDivergence`](powerDivergence.md) · [`runsTest`](../r-w/runsTest.md) · [`signTest`](../r-w/signTest.md)
<!-- END GENERATED -->

Mood's median test on several groups.

## Details

- `moodMedianTest(groups)` splits every group at the grand median and computes the Pearson chi-square statistic of the above/at-or-below table: `statistic`, `pValue` from the upper chi-square tail at `groups - 1` degrees of freedom, and `grandMedian` back in the result.
- A `NaN` in any group makes all three fields `NaN`, matching SciPy's `median_test` behavior.

## Examples

### Basic Examples

```ts
moodMedianTest([
  [1, 2, 3, 4],
  [3, 4, 5, 6],
]); // => { statistic: 2, pValue: 0.15729920705028455, grandMedian: 3.5 }
```

## See Also

[`etaSquared`](../a-e/etaSquared.md) reports the effect size of a group design; [`runsTest`](../r-w/runsTest.md) tests sequence structure instead.
