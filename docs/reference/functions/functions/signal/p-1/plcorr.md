# plcorr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/framing-quantize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/framing-quantize.ts)

**Surfaces:** functions export

**Usage**

```ts
plcorr(vx: RealSeq, vy?: RealSeq): number[]
```

**See Also:** [`buffer`](../b-1/buffer.md) · [`framesig`](../f-3/framesig.md) · [`gaussn`](../g-h/gaussn.md) · [`lcorr`](../l/lcorr.md) · [`onefn`](../n-o/onefn.md) · [`quantize`](../q/quantize.md) · [`shiftdata`](../s-1/shiftdata.md) · [`standardize`](../s-2/standardize.md)
<!-- END GENERATED -->

Periodic (circular) cross-correlation.

## Details

- `plcorr(vx, vy?)` computes `R[k] = Σ vx[j] · vy[(j + k) mod N]` for `k = 0 … N - 1`, via the FFT; without `vy` it is the autocorrelation (PTC Mathcad `plcorr`).
- Both inputs must have the same length.

## Examples

### Basic Examples

```ts
plcorr([1, 2, 3]); // => [14, 11, 11]
```

## See Also

[`lcorr`](../l/lcorr.md) is the non-circular form.
