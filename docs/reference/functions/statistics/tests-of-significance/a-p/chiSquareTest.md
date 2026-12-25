# chiSquareTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/chi-square.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/chi-square.ts)

**Surfaces:** functions export

**Usage**

```ts
function chiSquareTest(
  observed: NativeMatrixInput<f64[] | f64[][]>,
  expected?: f64[] | VectorMatrix,
  opts?: NoBootstrap
): Promise<ChiSquareResult>;
function chiSquareTest(
  observed: NativeMatrixInput<f64[] | f64[][]>,
  expected?: f64[] | VectorMatrix,
  opts?: BootstrapOptions
): Promise<ChiSquareResult | ChiSquareBootstrapResult>;
```

<!-- END GENERATED -->

Chi-square test of a count vector, or of the independence of a contingency table.

## Details

- The one-dimensional form `chiSquareTest(observed, expected)` sums `(o - e)^2 / e`; the two-dimensional form `chiSquareTest(observed)` tests independence with the expected counts from the row and column totals.
- The worker kernel takes the element-wise reduction from 4,096 categories, and `opts.bootstrap > 0` resamples the counts from a multinomial and reports the share of resampled statistics at least as large. The call is asynchronous.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const r = await chiSquareTest([10, 20, 30], [20, 20, 20]);
```

That table gives `{ statistic: 10, pValue: 0.006737946999085475, degreesOfFreedom: 2 }`, and the 2D table [[10, 20], [30, 40]] runs the independence form.

## See Also

[`chi2gof`](../../matlab-procedures/a-t/chi2gof.md) is the MATLAB form with automatic binning; [`chi2inv`](../../named-distributions/b-h/chi2inv.md) reads the critical value.
