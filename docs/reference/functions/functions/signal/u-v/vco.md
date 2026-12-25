# vco

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/modulation-pulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/modulation-pulses.ts)

**Surfaces:** functions export

**Usage**

```ts
vco(x: RealSeq, fRange?: number | readonly [number, number], fs: number = 1): number[]
```

**See Also:** [`demod`](../d-1/demod.md) · [`diric`](../d-2/diric.md) · [`gauspuls`](../g-h/gauspuls.md) · [`gmonopuls`](../g-h/gmonopuls.md) · [`marcumq`](../m-1/marcumq.md) · [`modulate`](../m-1/modulate.md) · [`pulstran`](../p-2/pulstran.md) · [`rectpuls`](../r-1/rectpuls.md)
<!-- END GENERATED -->

Voltage-controlled oscillator.

## Details

- `vco(x, fRange?, fs?)` produces the frequency-modulated cosine whose instantaneous frequency follows the control signal `x` (nominally in `[-1, 1]`), matching MATLAB `vco`.
- A `[fmin, fmax]` range maps `x = -1` to `fmin` and `x = +1` to `fmax`; a scalar `fc` makes `x = 0` the carrier `fc` and `x = ±1` the frequencies `fc ± fc`.
- Defaults are `fs = 1` and `fRange = [0, fs / 2]`.

## Examples

### Basic Examples

```ts
const v = vco([0, 1]);
v.length; // => 2
```

## See Also

[`modulate`](../m-1/modulate.md) moves the amplitude or the phase instead of the carrier frequency.
