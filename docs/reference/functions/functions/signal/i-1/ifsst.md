# ifsst

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
ifsst(s: { re: number[][]; im: number[][]; frequencies?: number[]; windowCenter?: number }, freqRange?: readonly [number, number]): number[]
```

**See Also:** [`cpt`](../c-2/cpt.md) · [`emd`](../e/emd.md) · [`fsst`](../f-3/fsst.md) · [`hht`](../g-h/hht.md) · [`icpt`](icpt.md) · [`pspectrum`](../p-2/pspectrum.md) · [`stftmag2sig`](../s-2/stftmag2sig.md) · [`vmd`](../u-v/vmd.md)
<!-- END GENERATED -->

Inverse Fourier Synchrosqueezed Transform.

## Details

- `ifsst(s, freqRange?)` integrates the synchrosqueezed coefficients of the `fsst` result `s` across the frequency bins and normalizes by the window center and the FFT length.
- `freqRange` is an optional `[fMin, fMax]` band in Hz: the bins outside it drop out of the reconstruction.
- The result is the real time-domain signal.

## Examples

### Basic Examples

```ts
const s = fsst([0, 1, 0, -1, 0, 1, 0, -1], 2);
ifsst(s); // => [0, 1, 0, -1, 0, 1, 0, -1]
```

## See Also

[`fsst`](../f-3/fsst.md) is the forward transform.
