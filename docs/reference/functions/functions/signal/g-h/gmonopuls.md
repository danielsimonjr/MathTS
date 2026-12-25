# gmonopuls

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/modulation-pulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/modulation-pulses.ts)

**Surfaces:** functions export

**Usage**

```ts
gmonopuls(t: 'cutoff', fc?: number): number
gmonopuls(t: number | RealSeq, fc?: number): number[]
gmonopuls(t: 'cutoff' | number | RealSeq, fc: number = 1000): number | number[]
```

**See Also:** [`demod`](../d-1/demod.md) · [`diric`](../d-2/diric.md) · [`gauspuls`](gauspuls.md) · [`marcumq`](../m-1/marcumq.md) · [`modulate`](../m-1/modulate.md) · [`pulstran`](../p-2/pulstran.md) · [`rectpuls`](../r-1/rectpuls.md) · [`sawtoothWave`](../s-1/sawtoothWave.md)
<!-- END GENERATED -->

Unit-amplitude Gaussian monopulse.

## Details

- `gmonopuls(t, fc?)` builds `e^(1/2) · (t / σ) exp(-0.5 (t / σ)²)` with `σ = 1 / (2π fc)`.
- `gmonopuls('cutoff', fc?)` returns the time duration between the maximum and minimum amplitude, `1 / (π fc)`.
- `fc` is the center frequency in Hz (default 1000) and must be positive.

## Examples

### Basic Examples

```ts
gmonopuls('cutoff'); // => 0.0003183098861837907
```

### Scope

```ts
gmonopuls([0, 0.001]).length; // => 2
```

## See Also

[`gauspuls`](gauspuls.md) is the two-sided Gaussian pulse.
