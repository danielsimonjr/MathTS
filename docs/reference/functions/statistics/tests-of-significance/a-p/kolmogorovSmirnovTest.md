# kolmogorovSmirnovTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/kolmogorov-smirnov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/kolmogorov-smirnov.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function kolmogorovSmirnovTest(
  sample: f64[],
  cdfFn?: ((x: f64) => f64) | string,
  opts?: NoBootstrap
): Promise<KSTestResult>;
function kolmogorovSmirnovTest(
  sample: f64[],
  cdfFn?: ((x: f64) => f64) | string,
  opts?: BootstrapOptions
): Promise<KSTestResult | KSBootstrapResult>;
```

<!-- END GENERATED -->

One-sample Kolmogorov-Smirnov test against a CDF function (the SciPy form).

## Details

- `kolmogorovSmirnovTest(sample, cdfFn?, opts?)` tests the sample against the standard normal by default, or against a given CDF function; from 4,096 values the CDF evaluation dispatches through the pool (a custom closure stays on the main thread).
- `opts.bootstrap > 0` resamples the empirical distribution and reports the share of resampled statistics at least as large. The call is asynchronous.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const r = await kolmogorovSmirnovTest([0.1, 0.5, 0.9], (x) => x);
```

That tests the sample against the uniform (0, 1) law; the MATLAB name with exact critical values is `kstest`.

## See Also

[`kstest`](../../matlab-inference/k-z/kstest.md) is the MATLAB form; [`kolmogorovSmirnov2Test`](kolmogorovSmirnov2Test.md) compares two samples.
