# toi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/harmonic-distortion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/harmonic-distortion.ts)

**Surfaces:** functions export

**Usage**

```ts
toi(x: SignalOrSpectrum, opts?: ToneOptions): ToiResult
```

**See Also:** [`sfdr`](../s-1/sfdr.md) · [`sinad`](../s-1/sinad.md) · [`snr`](../s-1/snr.md) · [`thd`](thd.md)
<!-- END GENERATED -->

Third-order intercept point.

## Details

- `toi(x, opts?)` returns `{ oip3, fundamentalPower, fundamentalFrequency, intermodPower, intermodFrequency }` for the two strongest tones of the signal: `P + (P - P3) / 2` from their mean powers and the powers of the products at `2 f1 - f2` and `2 f2 - f1` (MATLAB `toi`).
- A product outside `[0, fs/2]` gives `NaN` entries.

## Examples

### Basic Examples

```ts
const x = [];
for (let k = 0; k < 64; k++)
  x.push(Math.cos((2 * Math.PI * 8 * k) / 64) + 0.1 * Math.sin((2 * Math.PI * 5 * k) / 64));
const t = toi(x, { fs: 64 });
t.fundamentalFrequency.length; // => 2
```

## See Also

[`sfdr`](../s-1/sfdr.md) measures the largest spur alone.
