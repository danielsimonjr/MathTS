# xcov

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
xcov(x: NumericSequence, arg2?: NumericSequence | number | XCorrScale | XCorrOptions, arg3?: number | XCorrScale | XCorrOptions, arg4?: XCorrScale): XCorrResult
```

**See Also:** [`AbsoluteCorrelation`](../a-l/AbsoluteCorrelation.md) · [`BlomqvistBeta`](../a-l/BlomqvistBeta.md) · [`cholcov`](../a-l/cholcov.md) · [`corrcov`](../a-l/corrcov.md) · [`mldivide`](../m-w/mldivide.md) · [`mrdivide`](../m-w/mrdivide.md) · [`nearcorr`](../m-w/nearcorr.md) · [`partialcorr`](../m-w/partialcorr.md)
<!-- END GENERATED -->

Cross-covariance: `xcorr` after removing the sample means.

## Details

- `xcov(x, y?, maxlag?, scaleopt?)` de-means each sequence and runs the cross-correlation; the result is `{ values, lags }`.

## Examples

### Basic Examples

```ts
xcov([1, 2, 1]).values; // => [0.11111111111111106, -0.4444444444444444, 0.6666666666666666, -0.4444444444444444, 0.11111111111111106]
```

## See Also

[`xcorr`](xcorr.md) keeps the raw products.
