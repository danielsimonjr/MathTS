# deleteAnomalies

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
deleteAnomalies(data: RealSeq, opts?: AnomalyOptions): number[]
```

**See Also:** [`binaryReadList`](../b-1/binaryReadList.md) · [`contourDetect`](../c-2/contourDetect.md) · [`crossingDetect`](../c-2/crossingDetect.md) · [`deleteMissing`](deleteMissing.md) · [`findAnomalies`](../f-1/findAnomalies.md) · [`findFaces`](../f-1/findFaces.md) · [`maxDetect`](../m-1/maxDetect.md) · [`minDetect`](../m-1/minDetect.md)
<!-- END GENERATED -->

Remove anomalous samples.

## Details

- `deleteAnomalies(data, opts?)` removes the samples that `findAnomalies` flags and returns the compacted list (Wolfram `DeleteAnomalies`).

## Examples

### Basic Examples

```ts
deleteAnomalies([1, 1, 1, 50, 1]); // => [1, 1, 1, 1]
```

## See Also

[`findAnomalies`](../f-1/findAnomalies.md) reports the flags.
