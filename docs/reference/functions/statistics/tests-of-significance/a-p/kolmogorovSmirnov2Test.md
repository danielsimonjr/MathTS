# kolmogorovSmirnov2Test

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/two-sample-ks.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/two-sample-ks.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
kolmogorovSmirnov2Test(first: ScientificVector, second: ScientificVector, opts?: KS2Options): KSTestResult
```

<!-- END GENERATED -->

Two-sample Kolmogorov-Smirnov test: the maximum gap between the two empirical CDFs.

## Details

- By default the p-value is the SciPy `method='auto'` value: the exact lattice-path count when `n1 * n2 <= 10000`, otherwise the large-sample `kstwobign` survival; `{ method: 'asymp' }` or `{ method: 'exact' }` forces one. NaN input gives NaN.

## Examples

### Basic Examples

```ts
kolmogorovSmirnov2Test([0.1, 0.4, 0.6], [0.3, 0.5, 0.9]); // => { statistic: 0.33333333333333337, pValue: 1 }
```

## See Also

[`mmdtest`](../../matlab-two-sample/k-r/mmdtest.md) is a kernel alternative; [`mannWhitneyTest`](mannWhitneyTest.md) is the rank form.
