# pulstran

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/modulation-pulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/modulation-pulses.ts)

**Surfaces:** functions export

**Usage**

```ts
pulstran(t: RealSeq, d: PulstranDelays, func: PulsePrototype, ...args: readonly unknown[]): number[]
```

**See Also:** [`demod`](../d-1/demod.md) · [`diric`](../d-2/diric.md) · [`gauspuls`](../g-h/gauspuls.md) · [`gmonopuls`](../g-h/gmonopuls.md) · [`marcumq`](../m-1/marcumq.md) · [`modulate`](../m-1/modulate.md) · [`rectpuls`](../r-1/rectpuls.md) · [`sawtoothWave`](../s-1/sawtoothWave.md)
<!-- END GENERATED -->

Pulse train generator.

## Details

- `pulstran(t, d, func, ...args)` superposes `Σ a_k · pulse(t - d_k)`, where `d` gives the delays, optionally paired with gains as `[delay, gain]` rows, matching MATLAB `pulstran`.
- `func` is a pulse generator function, a sampled prototype vector, or a built-in name: `'rectpuls'`, `'tripuls'`, `'gauspuls'` or `'gmonopuls'`.
- Extra arguments go to `func`, or as `[fs?, 'linear' | 'nearest']` behind a sampled prototype.

## Examples

### Basic Examples

```ts
pulstran([0, 1, 2], [0, 2], 'rectpuls'); // => [1, 0, 1]
```

## See Also

[`rectpuls`](../r-1/rectpuls.md) and [`tripuls`](../t/tripuls.md) are the built-in prototypes.
