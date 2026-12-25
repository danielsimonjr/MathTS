# contourDetect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
contourDetect(data: readonly (readonly number[])[], delta: number = 0, opts?: CrossingDetectOptions): number[][]
```

**See Also:** [`binaryReadList`](../b-1/binaryReadList.md) · [`crossingDetect`](crossingDetect.md) · [`deleteAnomalies`](../d-1/deleteAnomalies.md) · [`deleteMissing`](../d-1/deleteMissing.md) · [`findAnomalies`](../f-1/findAnomalies.md) · [`findFaces`](../f-1/findFaces.md) · [`maxDetect`](../m-1/maxDetect.md) · [`minDetect`](../m-1/minDetect.md)
<!-- END GENERATED -->

Detect zero-crossing contours of a 2-D array.

## Details

- `contourDetect(array, delta?)` marks the pixels where the data crosses zero (or the level `-delta`) between neighbours, matching Wolfram `ContourDetect`.

## Examples

### Basic Examples

```ts
contourDetect([
  [0, 0, 0],
  [0, 1, 0],
  [0, 0, 0],
]); // => [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
```

## See Also

[`crossingDetect`](../c-2/crossingDetect.md) is the one-dimensional form.
