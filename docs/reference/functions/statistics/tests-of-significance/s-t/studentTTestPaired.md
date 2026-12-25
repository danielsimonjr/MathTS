# studentTTestPaired

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/paired-and-proportions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/paired-and-proportions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
studentTTestPaired(first: ScientificVector, second: ScientificVector): TTestResult
```

**See Also:** [`binomialTest`](../a-p/binomialTest.md) · [`pairedZTest`](../a-p/pairedZTest.md) · [`proportionZTest`](../a-p/proportionZTest.md)
<!-- END GENERATED -->

Paired (dependent-samples) t test of the mean of the differences.

## Details

- `studentTTestPaired(x, y)` requires the same length (at least 2) and tests the differences `x_i - y_i` against 0; the statistic is rescaled by an exact power of 2 when the variance of the differences leaves [2^-400, 2^400].

## Examples

### Basic Examples

```ts
studentTTestPaired([1.2, 2.3, 3.1], [1.0, 2.0, 3.5]); // => { statistic: 0.1524985703326045, pValue: 0.8927887465162205, degreesOfFreedom: 2 }
```

## See Also

[`pairedZTest`](../a-p/pairedZTest.md) fixes the standard deviation; [`studentTTest`](studentTTest.md) is the independent form.
