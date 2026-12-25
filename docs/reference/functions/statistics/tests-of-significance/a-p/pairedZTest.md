# pairedZTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/paired-and-proportions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/paired-and-proportions.ts)

**Surfaces:** functions export

**Usage**

```ts
pairedZTest(sample1: ScientificVector | Float64Array, sample2: ScientificVector | Float64Array, sigma: number, opts?: PairedZTestOptions): ProportionZResult
```

**See Also:** [`binomialTest`](binomialTest.md) · [`proportionZTest`](proportionZTest.md) · [`studentTTestPaired`](../s-t/studentTTestPaired.md)
<!-- END GENERATED -->

Paired z test of the differences with a known standard deviation.

## Details

- `pairedZTest(x, y, sigma, opts?)` computes `z = (mean(x - y) - mu0) / (sigma / sqrt(n))`; `mu0` (default 0) and `alternative` ('two-sided' default, 'less' or 'greater') shape the null.

## Examples

### Basic Examples

```ts
pairedZTest([1, 2], [0.5, 1.5], 1); // => { statistic: 0.7071067811865476, pValue: 0.4795001221869535 }
```

## See Also

[`studentTTestPaired`](../s-t/studentTTestPaired.md) estimates the dispersion; [`ztest`](../../matlab-inference/k-z/ztest.md) is the one-sample MATLAB form.
