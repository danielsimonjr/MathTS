# xcov

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
xcov(x: NumericSequence, arg2?: NumericSequence | number | XCorrScale | XCorrOptions, arg3?: number | XCorrScale | XCorrOptions, arg4?: XCorrScale): XCorrResult
```

**See Also:** [`AbsoluteCorrelation`](../a-n/AbsoluteCorrelation.md) · [`BlomqvistBeta`](../a-n/BlomqvistBeta.md) · [`cholcov`](../a-n/cholcov.md) · [`corrcov`](../a-n/corrcov.md) · [`nearcorr`](../a-n/nearcorr.md) · [`partialcorr`](partialcorr.md) · [`partialcorri`](partialcorri.md) · [`robustcov`](robustcov.md)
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

{xcorr@correlation-measures} keeps the raw products.
