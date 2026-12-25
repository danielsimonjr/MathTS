# studentTTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/student.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/student.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
studentTTest(first: ScientificVector | Float64Array, sample2?: ScientificVector | Float64Array | number | null, opts?: StudentTTestOptions): TTestResult
```

**See Also:** [`ttestIndFromStats`](ttestIndFromStats.md)
<!-- END GENERATED -->

Student's t test: one-sample, Welch two-sample, pooled two-sample or Yuen trimmed.

## Details

- One-sample: `studentTTest(x, popmean?)` tests the mean against `popmean` (0 when the second argument is omitted or `null`).
- Two-sample: `studentTTest(x, y, opts?)` is the Welch test by default (`equalVar: false`), the pooled Student test with `equalVar: true`, and `trim` in [0, 0.5) gives the Yuen trimmed form; `alternative` is 'two-sided', 'less' or 'greater'.

## Examples

### Basic Examples

```ts
studentTTest([1, 2, 3, 4, 5]); // => { statistic: 4.242640687119285, pValue: 0.01323559956368272, degreesOfFreedom: 4 }
studentTTest([1, 2, 3], [4, 5, 6], { equalVar: true }); // => { statistic: -3.6742346141747673, pValue: 0.021311641128756775, degreesOfFreedom: 4 }
```

## See Also

[`ttest`](../../matlab-procedures/a-t/ttest.md) is the MATLAB form; [`studentTTestPaired`](studentTTestPaired.md) pairs the samples; [`meanCI`](../a-p/meanCI.md) gives the interval.
