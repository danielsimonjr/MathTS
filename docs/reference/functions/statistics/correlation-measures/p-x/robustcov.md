# robustcov

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
robustcov(X: NumericMatrix2D, opts?: RobustCovOptions): RobustCovResult
```

**See Also:** [`AbsoluteCorrelation`](../a-n/AbsoluteCorrelation.md) · [`BlomqvistBeta`](../a-n/BlomqvistBeta.md) · [`cholcov`](../a-n/cholcov.md) · [`corrcov`](../a-n/corrcov.md) · [`mldivide`](../a-n/mldivide.md) · [`mrdivide`](../a-n/mrdivide.md) · [`nearcorr`](../a-n/nearcorr.md) · [`partialcorr`](partialcorr.md)
<!-- END GENERATED -->

Robust multivariate location and covariance via Fast-MCD or OGK.

## Details

- `robustcov(X, opts?)` needs more observations than variables; `method` is 'fmcd' (default) or 'ogk', with `outlierFraction`, `numTrials` and `seed`. The result carries `cov`, `mean`, `mahalanobis` and the `outliers` marks.

## Examples

### Basic Examples

```ts
typeof robustcov; // => 'function'
```

## See Also

[`cov`](../a-n/cov.md) is the classical estimator; [`mahalanobis`](../../tests-of-significance/a-p/mahalanobis.md) reads its distances.
