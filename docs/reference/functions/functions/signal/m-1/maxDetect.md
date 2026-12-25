# maxDetect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
maxDetect(data: RealSeq, h?: number, opts?: ExtremaDetectOptions): number[]
maxDetect(data: readonly (readonly number[])[], h?: number, opts?: ExtremaDetectOptions): number[][]
maxDetect(data: RealSeq | readonly (readonly number[])[], h: number = 0, opts?: ExtremaDetectOptions): number[] | number[][]
```

**See Also:** [`binaryReadList`](../b-1/binaryReadList.md) · [`contourDetect`](../c-2/contourDetect.md) · [`crossingDetect`](../c-2/crossingDetect.md) · [`deleteAnomalies`](../d-1/deleteAnomalies.md) · [`deleteMissing`](../d-1/deleteMissing.md) · [`findAnomalies`](../f-1/findAnomalies.md) · [`findFaces`](../f-1/findFaces.md) · [`minDetect`](minDetect.md)
<!-- END GENERATED -->

Detect regional maxima.

## Details

- `maxDetect(data, h?, opts?)` marks the samples of the regional maxima, or of the h-maxima that rise at least `h` above their deepest connecting col, matching Wolfram `MaxDetect`.

## Examples

### Basic Examples

```ts
maxDetect([0, 3, 1, 4, 0]); // => [0, 1, 0, 1, 0]
```

## See Also

[`minDetect`](../m-1/minDetect.md) is the dual.
