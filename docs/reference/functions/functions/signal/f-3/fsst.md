# fsst

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-frequency.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-frequency.ts)

**Surfaces:** functions export

**Usage**

```ts
fsst(x: unknown, fs: number = 1, opts?: FsstOptions): FsstResult
```

**See Also:** [`cpt`](../c-2/cpt.md) · [`emd`](../e/emd.md) · [`hht`](../g-h/hht.md) · [`icpt`](../i-1/icpt.md) · [`ifsst`](../i-1/ifsst.md) · [`pspectrum`](../p-2/pspectrum.md) · [`stftmag2sig`](../s-2/stftmag2sig.md) · [`vmd`](../u-v/vmd.md)
<!-- END GENERATED -->

Fourier Synchrosqueezed Transform.

## Details

- `fsst(x, fs?, opts?)` computes the windowed transform of each sample and reassigns each time-frequency coefficient along the frequency axis to its local instantaneous frequency, estimated from the derivative-window transform.
- The result is `{ re, im, frequencies, times, windowCenter }`; `re` and `im` are `[freq][time]`, and `windowCenter` is `g(0)` of the analysis window, which `ifsst` needs.
- Options: `windowLength` (an odd integer, default `min(255, x.length | 1)`) and `kaiserBeta` (default 10).
- `fs` is the sampling frequency in Hz (default 1).

## Examples

### Basic Examples

```ts
const s = fsst([0, 1, 0, -1, 0, 1, 0, -1], 2);
s.frequencies; // => [0, 0.25, 0.5, 0.75, 1]
```

## See Also

[`ifsst`](../i-1/ifsst.md) inverts the transform.
