# hht

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
hht(imfs: unknown, fs: number = 1, opts?: HhtOptions): HhtResult
```

**See Also:** [`cpt`](../c-2/cpt.md) · [`emd`](../e/emd.md) · [`fsst`](../f-3/fsst.md) · [`icpt`](../i-1/icpt.md) · [`ifsst`](../i-1/ifsst.md) · [`pspectrum`](../p-2/pspectrum.md) · [`stftmag2sig`](../s-2/stftmag2sig.md) · [`vmd`](../u-v/vmd.md)
<!-- END GENERATED -->

Hilbert-Huang Transform of Intrinsic Mode Functions.

## Details

- `hht(imfs, fs?, opts?)` transforms each IMF with its analytic signal, and returns the Hilbert energy spectrum `hs` `[freqBin][time]` with `frequencies` and `times`.
- It also returns the instantaneous `frequency` and squared amplitude (`instantaneousEnergy`) of each IMF, unwrapped from the analytic phase and differentiated.
- `fs` is the sampling frequency in Hz (default 1); `frequencyBins` sets the spectral grid (default 128, centers at `((b + 0.5) · fs / 2) / frequencyBins`).
- The input is a 2-D array `[mode][sample]`, or a 1-D array of one IMF.

## Examples

### Basic Examples

```ts
const e = emd([1, 5, 1, 5, 1, 5, 1]);
const h = hht(e.imf, 3, { frequencyBins: 4 });
h.hs.length; // => 4
h.frequencies; // => [0.1875, 0.5625, 0.9375, 1.3125]
```

## See Also

[`emd`](../e/emd.md) makes the IMFs, and [`hilbert`](hilbert.md) gives the analytic signal of one signal.
