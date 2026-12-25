# lcorr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/framing-quantize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/framing-quantize.ts)

**Surfaces:** functions export

**Usage**

```ts
lcorr(vx: RealSeq, vy?: RealSeq): number[]
```

**See Also:** [`buffer`](../b-1/buffer.md) · [`framesig`](../f-3/framesig.md) · [`gaussn`](../g-h/gaussn.md) · [`onefn`](../n-o/onefn.md) · [`plcorr`](../p-1/plcorr.md) · [`quantize`](../q/quantize.md) · [`shiftdata`](../s-1/shiftdata.md) · [`standardize`](../s-2/standardize.md)
<!-- END GENERATED -->

Linear (non-circular) cross-correlation.

## Details

- `lcorr(vx, vy?)` computes `R[k] = Σ vx[j] · vy[j + lag]` across the lags `-(len(vx) - 1) … (len(vy) - 1)`; without `vy` it is the autocorrelation (PTC Mathcad `lcorr`).
- The result has the length `len(vx) + len(vy) - 1`, ordered from the most negative lag up.
- Small inputs sum directly; large ones go through the FFT.

## Examples

### Basic Examples

```ts
lcorr([1, 2, 3], [1, 1]); // => [3, 5, 3, 1]
```

### Scope

```ts
lcorr([1, 2, 1]); // => [1, 4, 6, 4, 1]
```

## See Also

[`plcorr`](../p-1/plcorr.md) is the periodic form.
