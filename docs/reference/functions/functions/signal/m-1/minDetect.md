# minDetect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
minDetect(data: RealSeq, h?: number, opts?: ExtremaDetectOptions): number[]
minDetect(data: readonly (readonly number[])[], h?: number, opts?: ExtremaDetectOptions): number[][]
minDetect(data: RealSeq | readonly (readonly number[])[], h: number = 0, opts?: ExtremaDetectOptions): number[] | number[][]
```

**See Also:** [`binaryReadList`](../b-1/binaryReadList.md) · [`contourDetect`](../c-2/contourDetect.md) · [`crossingDetect`](../c-2/crossingDetect.md) · [`deleteAnomalies`](../d-1/deleteAnomalies.md) · [`deleteMissing`](../d-1/deleteMissing.md) · [`findAnomalies`](../f-1/findAnomalies.md) · [`findFaces`](../f-1/findFaces.md) · [`maxDetect`](maxDetect.md)
<!-- END GENERATED -->

Detect regional minima.

## Details

- `minDetect(data, h?, opts?)` marks the samples of the regional minima (or h-minima), the dual of `maxDetect`: `minDetect(data, h) = maxDetect(-data, h)`, matching Wolfram `MinDetect`.

## Examples

### Basic Examples

```ts
minDetect([2, 0, 3, 1, 5]); // => [0, 1, 0, 1, 0]
```

## See Also

[`maxDetect`](../m-1/maxDetect.md) is the dual.
