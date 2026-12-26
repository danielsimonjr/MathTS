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

Tests the mean of within-pair differences against a specified value.

## Details

- Pair `x[i]` with `y[i]` in the same order. The pairs should be independent. Use the known population standard deviation of the differences for `sigma`.
- `pairedZTest(x, y, sigma, opts?)` computes `z = (mean(x - y) - mu0) / (sigma / sqrt(n))`; `mu0` (default 0) and `alternative` ('two-sided' default, 'less' or 'greater') shape the null.

## Examples

### Basic Examples

```ts
pairedZTest([1, 2], [0.5, 1.5], 1); // => { statistic: 0.7071067811865476, pValue: 0.4795001221869535 }
```

### Applications

Test for a positive mean change by putting the after measurements first. Assume a known standard deviation of 1 for the changes.

```ts
const before = [7, 9, 11, 9];
const after = [8, 10, 12, 10];
const result = pairedZTest(after, before, 1, { alternative: 'greater' });
result.statistic; // => 2
result.pValue; // => 0.02275013194817932
```

## See Also

[`studentTTestPaired`](../s-t/studentTTestPaired.md) estimates the dispersion; [`ztest`](../../matlab-inference/k-z/ztest.md) is the one-sample MATLAB form.
