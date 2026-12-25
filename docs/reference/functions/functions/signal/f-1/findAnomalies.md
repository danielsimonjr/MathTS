# findAnomalies

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
findAnomalies(data: RealSeq, opts?: AnomalyOptions): AnomalyResult
```

**See Also:** [`binaryReadList`](../b-1/binaryReadList.md) · [`contourDetect`](../c-2/contourDetect.md) · [`crossingDetect`](../c-2/crossingDetect.md) · [`deleteAnomalies`](../d-1/deleteAnomalies.md) · [`deleteMissing`](../d-1/deleteMissing.md) · [`findFaces`](findFaces.md) · [`maxDetect`](../m-1/maxDetect.md) · [`minDetect`](../m-1/minDetect.md)
<!-- END GENERATED -->

Find anomalous samples.

## Details

- `findAnomalies(data, opts?)` flags the outlier samples; the test is the robust modified Z-score (`'mad'`, default), the standard Z-score (`'zscore'`) or the Tukey fence (`'iqr'`), with the `acceptanceThreshold` and `thresholdCorrection` options (Wolfram `FindAnomalies`).

## Examples

### Basic Examples

```ts
findAnomalies([1, 1, 1, 50, 1]).values; // => [50]
```

## See Also

[`deleteAnomalies`](../d-1/deleteAnomalies.md) removes what this flags.
