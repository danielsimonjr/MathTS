# vartest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-inference/mean-variance-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-inference/mean-variance-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
vartest(x: Sample, v: number, options?: OneSampleTestOptions): VarTestResult
```

**See Also:** [`ztest`](ztest.md)
<!-- END GENERATED -->

Chi-square test of a variance.

## Details

- `vartest(x, v, options)` tests the variance of `x` against `v`; `tail` is 'both' (default), 'left' or 'right', `alpha` (default 0.05) the level; NaN values are left out.
- The result carries `h`, `pValue`, `statistic`, `df` and `confidenceInterval`; the two-sample form is the variance-ratio test.

## Examples

### Basic Examples

```ts
vartest([1, 2, 3, 4, 5], 2.5).statistic; // => 4
vartest([1, 2, 3, 4, 5], 2.5).confidenceInterval; // => [0.8974012960218245, 20.643304955356687]
```

## See Also

`vartest2` is the two-sample name without a page; [`sampsizepwr`](sampsizepwr.md) sizes the same test; [`bartlettTest`](../../tests-of-significance/a-p/bartlettTest.md) compares k variances.
