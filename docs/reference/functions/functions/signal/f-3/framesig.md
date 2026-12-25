# framesig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/framing-quantize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/framing-quantize.ts)

**Surfaces:** functions export

**Usage**

```ts
framesig(sig: RealSeq, frameLen: number, frameStep: number, winFunc?: RealSeq | ((n: number) => number[]) | WindowSpec): number[][]
```

**See Also:** [`buffer`](../b-1/buffer.md) · [`gaussn`](../g-h/gaussn.md) · [`lcorr`](../l/lcorr.md) · [`onefn`](../n-o/onefn.md) · [`plcorr`](../p-1/plcorr.md) · [`quantize`](../q/quantize.md) · [`shiftdata`](../s-1/shiftdata.md) · [`standardize`](../s-2/standardize.md)
<!-- END GENERATED -->

Frame a signal into overlapping windowed frames.

## Details

- `framesig(sig, frameLen, frameStep, winFunc?)` cuts the signal into frames of length `frameLen` every `frameStep` samples and returns them as `[numFrames][frameLen]`.
- The final partial frame is zero-padded, so every row has the exact length.
- `winFunc` is a window weights array, a generator `(n) => number[]`, or a window spec such as `'hann'`; its length must equal the frame length.

## Examples

### Basic Examples

```ts
framesig([1, 2, 3, 4], 2, 2); // => [[1, 2], [3, 4]]
```

## See Also

[`buffer`](../b-1/buffer.md) frames without a window, and [`getWindow`](../g-h/getWindow.md) builds the window weights.
