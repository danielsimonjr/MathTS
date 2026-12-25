# ttestIndFromStats

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/student.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/student.ts)

**Surfaces:** functions export

**Usage**

```ts
ttestIndFromStats(mean1: number, std1: number, nobs1: number, mean2: number, std2: number, nobs2: number, opts?: TTestFromStatsOptions): TTestResult
```

**See Also:** [`studentTTest`](studentTTest.md)
<!-- END GENERATED -->

Two-sample independent t test from descriptive statistics.

## Details

- `ttestIndFromStats(mean1, std1, n1, mean2, std2, n2, opts?)` takes the sample means, the sample standard deviations (ddof=1) and the sizes; it pools the variances by default (`equalVar: true`), unlike the raw-sample test.

## Examples

### Basic Examples

```ts
ttestIndFromStats(2, 1, 5, 4, 1, 5); // => { statistic: -3.162277660168379, pValue: 0.013349063426018734, degreesOfFreedom: 8 }
```

## See Also

{studentTTest@tests-of-significance} takes samples instead of statistics.
