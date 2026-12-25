# pitchRecognize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/mathematica-signal-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
pitchRecognize(signal: RealSeq, sampleRate: number = 44100, opts?: PitchRecognizeOptions): PitchRecognizeResult
```

**See Also:** [`binaryReadList`](../b-1/binaryReadList.md) · [`contourDetect`](../c-2/contourDetect.md) · [`crossingDetect`](../c-2/crossingDetect.md) · [`deleteAnomalies`](../d-1/deleteAnomalies.md) · [`deleteMissing`](../d-1/deleteMissing.md) · [`findAnomalies`](../f-1/findAnomalies.md) · [`findFaces`](../f-1/findFaces.md) · [`maxDetect`](../m-1/maxDetect.md)
<!-- END GENERATED -->

Pitch (F0) contour by the YIN algorithm.

## Details

- `pitchRecognize(signal, sampleRate?, opts?)` estimates the fundamental at each frame with the YIN difference function and parabolic lag interpolation, and returns `{ frequencies, times, confidences }`, matching Wolfram `PitchRecognize`.

## Examples

### Basic Examples

```ts
pitchRecognize([0, 1, 0, -1, 0, 1, 0, -1]).frequencies.length; // => 1
```

## See Also

[`instfreq`](../i-3/instfreq.md) estimates the instantaneous frequency of one tone.
