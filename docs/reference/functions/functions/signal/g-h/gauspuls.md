# gauspuls

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/modulation-pulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/modulation-pulses.ts)

**Surfaces:** functions export

**Usage**

```ts
gauspuls(t: 'cutoff', fc?: number, bw?: number, bwr?: number, tprOrOpts?: number | GauspulsOptions): number
gauspuls(t: number | RealSeq, fc?: number, bw?: number, bwr?: number, tprOrOpts?: GauspulsOptions): number[] | GauspulsResult
gauspuls(t: 'cutoff' | number | RealSeq, fc: number = 1000, bw: number = 0.5, bwr: number = -6, tprOrOpts?: number | GauspulsOptions): number | number[] | GauspulsResult
```

**See Also:** [`demod`](../d-1/demod.md) · [`diric`](../d-2/diric.md) · [`gmonopuls`](gmonopuls.md) · [`marcumq`](../m-1/marcumq.md) · [`modulate`](../m-1/modulate.md) · [`pulstran`](../p-2/pulstran.md) · [`rectpuls`](../r-1/rectpuls.md) · [`sawtoothWave`](../s-1/sawtoothWave.md)
<!-- END GENERATED -->

Gaussian-modulated RF pulse.

## Details

- `gauspuls(t, fc?, bw?, bwr?, opts?)` multiplies the cosine and, with `retquad: true`, the sine of `2π fc t` with the Gaussian envelope `exp(-a t²)`, which falls to `10^(bwr / 20)` at the fractional bandwidth `bw`.
- `fc` is the center frequency in Hz (default 1000), `bw` the fractional bandwidth (default 0.5) and `bwr` the reference level in dB (default -6).
- `gauspuls('cutoff', fc?, bw?, bwr?, tprOrOpts?)` returns the cutoff time `tc` at which the envelope falls to `tpr` dB below the peak (default -60).
- With `retenv: true` the result includes the envelope as `yenv`, as `{ yi, yq?, yenv? }`.

## Examples

### Basic Examples

```ts
gauspuls('cutoff', 1000, 0.5, -6, -60); // => 0.0027812950448142565
```

### Scope

```ts
const g = gauspuls([0], 0, 0.5, -6, { retenv: true });
g.yenv; // => [1]
```

## See Also

[`gaussPulse`](gaussPulse.md) is the plain vector form of the pulse.
