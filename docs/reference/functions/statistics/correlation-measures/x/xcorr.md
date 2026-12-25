# xcorr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
xcorr(x: NumericSequence, arg2?: NumericSequence | number | XCorrScale | XCorrOptions, arg3?: number | XCorrScale | XCorrOptions, arg4?: XCorrScale): XCorrResult
```

**See Also:** [`AbsoluteCorrelation`](../a-l/AbsoluteCorrelation.md) · [`BlomqvistBeta`](../a-l/BlomqvistBeta.md) · [`cholcov`](../a-l/cholcov.md) · [`corrcov`](../a-l/corrcov.md) · [`mldivide`](../m-w/mldivide.md) · [`mrdivide`](../m-w/mrdivide.md) · [`nearcorr`](../m-w/nearcorr.md) · [`partialcorr`](../m-w/partialcorr.md)
<!-- END GENERATED -->

Cross-correlation over a lag window (MATLAB `xcorr`).

## Details

- `xcorr(x, y?, maxlag?, scaleopt?)` sums `x[n + lag] * y[n]` for each lag, zero-padding the shorter sequence; the result is `{ values, lags }`.

## Examples

### Basic Examples

```ts
xcorr([1, 2, 1]); // => { values: [1, 4, 6, 4, 1], lags: [-2, -1, 0, 1, 2] }
```

## See Also

[`xcov`](xcov.md) removes the means first; [`corrcoef`](../a-l/corrcoef.md) summarizes the relation.
