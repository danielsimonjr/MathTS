# ztest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-inference/mean-variance-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-inference/mean-variance-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
ztest(x: Sample, m: number, sigma: number, options?: OneSampleTestOptions): ZTestResult
```

**See Also:** [`vartest`](vartest.md)
<!-- END GENERATED -->

z test of a mean with a known standard deviation.

## Details

- `ztest(x, m, sigma, options)` standardizes with the known `sigma`; `tail` is 'both' (default), 'left' or 'right', and `alpha` (default 0.05) is the level; NaN values are left out.
- The result carries `h`, `pValue`, `statistic` (the z value) and the simultaneous `confidenceInterval` of the mean.

## Examples

### Basic Examples

```ts
ztest([1, 2, 3], 0, 1).statistic; // => 3.4641016151377544
```

## See Also

[`ttest2`](../../matlab-procedures/a-t/ttest2.md) estimates the standard deviation instead; [`proportionZTest`](../../tests-of-significance/a-p/proportionZTest.md) tests a share; [`sampsizepwr`](sampsizepwr.md) sizes the test.
