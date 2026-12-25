# xwvd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
xwvd(x: unknown, y: unknown, opts?: WvdOptions): XwvdResult
```

**See Also:** [`cpt`](../c-2/cpt.md) · [`emd`](../e/emd.md) · [`fsst`](../f-3/fsst.md) · [`hht`](../g-h/hht.md) · [`icpt`](../i-1/icpt.md) · [`ifsst`](../i-1/ifsst.md) · [`pspectrum`](../p-2/pspectrum.md) · [`stftmag2sig`](../s-2/stftmag2sig.md)
<!-- END GENERATED -->

Cross Wigner-Ville distribution of two real signals.

## Details

- `xwvd(x, y, opts?)` transforms the analytic signals of the real signals `x` and `y` and returns `{ re, im, frequencies, times }` for the complex cross distribution `[time][freq]`.
- `x` and `y` must be 1-D real signals of the same length.
- Options: `fs` (sampling frequency in Hz, default 1) and `nfft` (default `x.length`).

## Examples

### Basic Examples

```ts
const r = xwvd([0, 1], [1, 0]);
r.re; // => [[0, 0], [0, 0]]
```

## See Also

[`wvd`](wvd.md) is the self-distribution of one signal.
