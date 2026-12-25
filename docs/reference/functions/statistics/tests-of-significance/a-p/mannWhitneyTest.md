# mannWhitneyTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/mann-whitney.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/mann-whitney.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function mannWhitneyTest(
  sample1: f64[],
  sample2: f64[],
  opts?: MannWhitneyOptions & NoBootstrap
): Promise<MannWhitneyResult>;
function mannWhitneyTest(
  sample1: f64[],
  sample2: f64[],
  opts?: MannWhitneyOptions
): Promise<MannWhitneyResult | MWBootstrapResult>;
```

<!-- END GENERATED -->

Mann-Whitney U test of two independent samples (the SciPy form).

## Details

- `mannWhitneyTest(x, y, opts?)` supports `alternative` ('two-sided' default, 'less', 'greater'), `method` ('auto', 'exact', 'asymptotic') and `useContinuity` (default true); for the two-sided alternative the reported `uStatistic` is `min(U1, U2)`, and for one-sided it is `U1`.
- From 4,096 values the rank sum dispatches through the pool, and `opts.bootstrap > 0` resamples; the call is asynchronous.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const r = await mannWhitneyTest([1, 2, 3], [4, 5, 6], { alternative: 'less', method: 'exact' });
```

The MATLAB name with tie-exact subsets is `ranksum`.

## See Also

[`ranksum`](../../matlab-inference/k-z/ranksum.md) is the MATLAB form; [`kolmogorovSmirnov2Test`](kolmogorovSmirnov2Test.md) compares the CDFs.
