# friedmanTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/friedman.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/friedman.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
friedmanTest(groupsInput: NativeMatrixInput<f64[][]>): { statistic: f64; pValue: f64; degreesOfFreedom: number; }
```

<!-- END GENERATED -->

Friedman test: the nonparametric repeated-measures ANOVA across k related groups.

## Details

- `friedmanTest(groups)` needs at least 3 groups of the same length (blocks); each block's values are ranked (ties averaged) and the statistic is chi-square with `k - 1` degrees of freedom. NaN input gives NaN.

## Examples

### Basic Examples

```ts
friedmanTest([
  [3, 5, 1],
  [2, 4, 6],
  [1, 3, 5],
  [7, 4, 3],
]); // => { statistic: 1.7586206896551753, pValue: 0.6239806617273302, degreesOfFreedom: 3 }
```

## See Also

[`anova2`](anova2.md) is the parametric form; [`multcompare`](../../matlab-inference/k-z/multcompare.md) reads the mean ranks afterwards.
