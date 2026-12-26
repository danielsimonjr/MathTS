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
- The result carries `pValue`, `statistic` (the z value) and a `confidenceInterval` for the mean. The decision `h` is true when the test rejects a mean of `m` at the chosen level.

## Examples

### Basic Examples

```ts
ztest([1, 2, 3], 0, 1).statistic; // => 3.4641016151377544
```

### Applications

Test whether the mean fill exceeds 100 g, given a known standard deviation of 2 g. Choose the right tail before examining the sample.

```ts
const test = ztest([101, 102, 103, 102], 100, 2, { tail: 'right' });
test.statistic; // => 2
test.pValue; // => 0.02275013194817932
test.h; // => true
```

## See Also

[`ttest`](../../matlab-procedures/a-t/ttest.md) estimates the standard deviation from the sample. [`proportionZTest`](../../tests-of-significance/a-p/proportionZTest.md) tests a share; [`sampsizepwr`](sampsizepwr.md) sizes the test.
