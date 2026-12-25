# brownForsytheTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/variance-homogeneity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/variance-homogeneity.ts)

**Surfaces:** functions export

**Usage**

```ts
brownForsytheTest(groupsInput: NativeMatrixInput<f64[][]>): VarianceTestResult
```

**See Also:** [`bartlettTest`](bartlettTest.md) · [`leveneTest`](leveneTest.md)
<!-- END GENERATED -->

Brown-Forsythe test: the median-centered Levene test.

## Details

- `brownForsytheTest(groups)` is `leveneTest(groups, 'median')`; robust to skewed distributions, with the degrees of freedom `[k - 1, N - k]`.

## Examples

### Basic Examples

```ts
brownForsytheTest([
  [8.1, 8.3, 7.9],
  [9.1, 9.5, 8.9],
]); // => { statistic: 0.24999999999999778, pValue: 0.6433299631818639, degreesOfFreedom: [1, 4] }
```

## See Also

{leveneTest@tests-of-significance} carries the center option.
