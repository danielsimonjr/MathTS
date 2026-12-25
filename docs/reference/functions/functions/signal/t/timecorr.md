# timecorr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/framing-quantize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/framing-quantize.ts)

**Surfaces:** functions export

**Usage**

```ts
timecorr(v: RealSeq, type: TimecorrType = 'wigner', lags?: number, step: number = 1, d?: number | readonly (readonly number[])[]): number[][]
```

**See Also:** [`buffer`](../b-1/buffer.md) · [`framesig`](../f-3/framesig.md) · [`gaussn`](../g-h/gaussn.md) · [`lcorr`](../l/lcorr.md) · [`onefn`](../n-o/onefn.md) · [`plcorr`](../p-1/plcorr.md) · [`quantize`](../q/quantize.md) · [`shiftdata`](../s-1/shiftdata.md)
<!-- END GENERATED -->

Time-dependent local autocorrelation matrix.

## Details

- `timecorr(v, type?, lags?, step?, d?)` returns the `lags x numSteps` matrix whose row `tau` and column `m` (time `m · step`) hold the local bilinear autocorrelation under the chosen Cohen-class time-lag kernel.
- The kernel `type` is `'wigner'` (default), `'bornjordan'`, `'marghill'`, `'choiwill'` or `'custom'`, with `d` the custom kernel.
- `lags` (default `min(32, v.length)`) and `step` (default 1) set the size of the matrix.

## Examples

### Basic Examples

```ts
timecorr([0, 1, 0, -1], 'wigner', 2, 1); // => [[0, 1, 0, 1], [0, 0, -1, 0]]
```

## See Also

[`wvd`](../w-y/wvd.md) transforms this lag representation along the frequency axis.
