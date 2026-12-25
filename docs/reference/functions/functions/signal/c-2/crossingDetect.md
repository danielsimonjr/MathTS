# crossingDetect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
crossingDetect(data: RealSeq, delta?: number, opts?: CrossingDetectOptions): number[]
crossingDetect(data: readonly (readonly number[])[], delta?: number, opts?: CrossingDetectOptions): number[][]
crossingDetect(data: RealSeq | readonly (readonly number[])[], delta: number = 0, opts?: CrossingDetectOptions): number[] | number[][]
```

**See Also:** [`binaryReadList`](../b-1/binaryReadList.md) · [`contourDetect`](contourDetect.md) · [`deleteAnomalies`](../d-1/deleteAnomalies.md) · [`deleteMissing`](../d-1/deleteMissing.md) · [`findAnomalies`](../f-1/findAnomalies.md) · [`findFaces`](../f-1/findFaces.md) · [`maxDetect`](../m-1/maxDetect.md) · [`minDetect`](../m-1/minDetect.md)
<!-- END GENERATED -->

Detect zero crossings.

## Details

- `crossingDetect(data, delta?)` returns a binary array of the shape of the data, marking the samples whose sign differs from the previous one by at least `delta`, matching Wolfram `CrossingDetect`.

## Examples

### Basic Examples

```ts
crossingDetect([1, -1, 1, -1]); // => [0, 1, 1, 1]
```

## See Also

[`contourDetect`](../c-2/contourDetect.md) is the 2-D form, and [`zerocrossrate`](../z/zerocrossrate.md) counts the crossings.
