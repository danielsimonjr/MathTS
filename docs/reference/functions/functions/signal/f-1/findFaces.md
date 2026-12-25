# findFaces

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
findFaces(image: readonly (readonly number[])[], opts?: FindFacesOptions): FaceBoundingBox[]
```

**See Also:** [`binaryReadList`](../b-1/binaryReadList.md) · [`contourDetect`](../c-2/contourDetect.md) · [`crossingDetect`](../c-2/crossingDetect.md) · [`deleteAnomalies`](../d-1/deleteAnomalies.md) · [`deleteMissing`](../d-1/deleteMissing.md) · [`findAnomalies`](findAnomalies.md) · [`maxDetect`](../m-1/maxDetect.md) · [`minDetect`](../m-1/minDetect.md)
<!-- END GENERATED -->

Detect faces with Haar-like features.

## Details

- `findFaces(image, opts?)` runs the Viola-Jones forehead/eye-band, eye/nose-bridge and cheek/mouth Haar contrast features over the integral image of a grayscale intensity matrix and returns the bounding boxes of the candidates, matching Wolfram `FindFaces`.

## Examples

### Basic Examples

```ts
findFaces([
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0],
]).length; // => 0
```

## See Also

[`maxDetect`](../m-1/maxDetect.md) is the generic extrema detector.
