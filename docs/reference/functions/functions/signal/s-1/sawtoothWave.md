# sawtoothWave

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/modulation-pulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/modulation-pulses.ts)

**Surfaces:** functions export

**Usage**

```ts
sawtoothWave(x: number, rangeOrOpts?: readonly [number, number] | PeriodicWaveOptions): number
sawtoothWave(x: RealSeq, rangeOrOpts?: readonly [number, number] | PeriodicWaveOptions): number[]
sawtoothWave(x: number | RealSeq, rangeOrOpts?: readonly [number, number] | PeriodicWaveOptions): number | number[]
```

**See Also:** [`demod`](../d-1/demod.md) · [`diric`](../d-2/diric.md) · [`gauspuls`](../g-h/gauspuls.md) · [`gmonopuls`](../g-h/gmonopuls.md) · [`marcumq`](../m-1/marcumq.md) · [`modulate`](../m-1/modulate.md) · [`pulstran`](../p-2/pulstran.md) · [`rectpuls`](../r-1/rectpuls.md)
<!-- END GENERATED -->

Sawtooth wave on the Wolfram convention.

## Details

- `sawtoothWave(x, rangeOrOpts?)` returns the fractional part `x - floor(x)` in `[0, 1)`, matching the Wolfram `SawtoothWave[x]`.
- A second argument is a `[min, max]` range or an options object `{ min, max, period, phase }` (default period 1, phase 0, range `[0, 1)`).

## Examples

### Basic Examples

```ts
sawtoothWave([0, 0.25, 0.5, 0.75]); // => [0, 0.25, 0.5, 0.75]
```

## See Also

[`triangleWave`](../t/triangleWave.md) folds the same fractional part into a triangle, and [`sawtooth`](sawtooth.md) is the SciPy form.
