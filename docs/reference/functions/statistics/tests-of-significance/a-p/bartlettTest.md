# bartlettTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/variance-homogeneity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/variance-homogeneity.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bartlettTest(groupsInput: NativeMatrixInput<f64[][]>): VarianceTestResult
```

**See Also:** [`brownForsytheTest`](brownForsytheTest.md) · [`leveneTest`](leveneTest.md)
<!-- END GENERATED -->

Bartlett's test of equal variances across at least two groups.

## Details

- `bartlettTest(groups)` is more powerful than Levene under normality but sensitive to departures from it; the statistic is chi-square with `k - 1` degrees of freedom, each group needs at least 2 observations.
- Each group whose variance leaves [2^-400, 2^400] gets its own exact power-of-2 scale, so one extreme group cannot drift the statistic.

## Examples

### Basic Examples

```ts
bartlettTest([
  [8.1, 8.3, 7.9],
  [9.1, 9.5, 8.9],
]); // => { statistic: 0.27896541943164277, pValue: 0.5973801205246079, degreesOfFreedom: 1 }
```

## See Also

[`leveneTest`](leveneTest.md) is the robust form; [`barttest`](../../matlab-procedures/a-t/barttest.md) is the dimensionality test of a different kind.
