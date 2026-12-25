# udecode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/framing-quantize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/framing-quantize.ts)

**Surfaces:** functions export

**Usage**

```ts
udecode(y: number, n: number, v?: number, overflowModeOrOpts?: 'saturate' | 'wrap' | UdecodeOptions, opts?: UdecodeOptions): number
udecode(y: RealSeq, n: number, v?: number, overflowModeOrOpts?: 'saturate' | 'wrap' | UdecodeOptions, opts?: UdecodeOptions): number[]
udecode(y: readonly (readonly number[])[], n: number, v?: number, overflowModeOrOpts?: 'saturate' | 'wrap' | UdecodeOptions, opts?: UdecodeOptions): number[][]
udecode(y: number | RealSeq | readonly (readonly number[])[], n: number, v: number = 1, overflowModeOrOpts: 'saturate' | 'wrap' | UdecodeOptions = 'saturate', opts?: UdecodeOptions): number | number[] | number[][]
```

**See Also:** [`buffer`](../b-1/buffer.md) · [`framesig`](../f-3/framesig.md) · [`gaussn`](../g-h/gaussn.md) · [`lcorr`](../l/lcorr.md) · [`onefn`](../n-o/onefn.md) · [`plcorr`](../p-1/plcorr.md) · [`quantize`](../q/quantize.md) · [`shiftdata`](../s-1/shiftdata.md)
<!-- END GENERATED -->

Decode n-bit quantized integers back to floating-point values.

## Details

- `udecode(y, n, v?, overflowModeOrOpts?, opts?)` maps the `2^n` levels back to `[-v, v]`, matching MATLAB `udecode`.
- The overflow mode is `'saturate'` (default) or `'wrap'`; the options object carries `signed` (default: `true` when any entry is below 0).
- The bit depth `n` is in `[2, 32]` and `v` the positive peak magnitude (default 1); the shape of the input is kept.

## Examples

### Basic Examples

```ts
udecode(uencode([0.25, -0.25], 3), 3); // => [0.25, -0.25]
```

## See Also

[`uencode`](uencode.md) is the encoder.
