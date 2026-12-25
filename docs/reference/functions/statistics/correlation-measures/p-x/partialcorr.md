# partialcorr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
partialcorr(x: NumericSequence, y: NumericSequence, z: NumericSequence | NumericMatrix2D, opts?: PartialCorrOptions): PartialCorrResult<number>
partialcorr(X: NumericMatrix2D, opts?: PartialCorrOptions): PartialCorrResult<number[][]>
partialcorr(X: NumericMatrix2D, Z: NumericSequence | NumericMatrix2D, opts?: PartialCorrOptions): PartialCorrResult<number[][]>
partialcorr(X: NumericSequence | NumericMatrix2D, Y: NumericSequence | NumericMatrix2D, Z: NumericSequence | NumericMatrix2D, opts?: PartialCorrOptions): PartialCorrResult<number | number[][]>
```

**See Also:** [`AbsoluteCorrelation`](../a-n/AbsoluteCorrelation.md) · [`BlomqvistBeta`](../a-n/BlomqvistBeta.md) · [`cholcov`](../a-n/cholcov.md) · [`corrcov`](../a-n/corrcov.md) · [`nearcorr`](../a-n/nearcorr.md) · [`partialcorri`](partialcorri.md) · [`robustcov`](robustcov.md) · [`xcorr`](xcorr.md)
<!-- END GENERATED -->
