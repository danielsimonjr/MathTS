# wvd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/time-frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/time-frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
wvd(x: unknown, opts?: WvdOptions): WvdResult
```

**See Also:** [`cpt`](../c-2/cpt.md) · [`emd`](../e/emd.md) · [`fsst`](../f-3/fsst.md) · [`hht`](../g-h/hht.md) · [`icpt`](../i-1/icpt.md) · [`ifsst`](../i-1/ifsst.md) · [`pspectrum`](../p-2/pspectrum.md) · [`stftmag2sig`](../s-2/stftmag2sig.md)
<!-- END GENERATED -->

Discrete Wigner-Ville distribution of a real signal.

## Details

- `wvd(x, opts?)` transforms the analytic signal of the real signal `x` and returns `{ wvd, frequencies, times }`: the real time-frequency energy distribution `[time][freq]`, the frequencies in Hz from 0 to `fs / 2`, and the sample times in seconds.
- Options: `fs` (sampling frequency in Hz, default 1) and `nfft` (number of frequency bins, default `x.length`).
- Cross-terms of multi-component signals appear as oscillations between the components; a smoothed transform such as `pspectrum` reduces them.

## Examples

### Basic Examples

```ts
const w = wvd([0, 1, 0, -1]);
w.times; // => [0, 1, 2, 3]
w.wvd[0].length; // => 4
```

## See Also

[`xwvd`](xwvd.md) cross-correlates two signals in the same form, [`hht`](../g-h/hht.md) accumulates the analytic-signal energy in a spectrum, and [`pspectrum`](../p-2/pspectrum.md) is the smoothed form.
