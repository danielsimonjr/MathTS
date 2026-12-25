# demod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/modulation-pulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/modulation-pulses.ts)

**Surfaces:** functions export

**Usage**

```ts
demod(y: RealSeq, fc: number, fs: number, method?: Exclude<ModulationMethod, 'qam'>, opt?: number): number[]
demod(y: RealSeq, fc: number, fs: number, method: 'qam'): QamDemodResult
demod(y: RealSeq, fc: number, fs: number, method: ModulationMethod = 'am', opt?: number): number[] | QamDemodResult
```

**See Also:** [`diric`](../d-2/diric.md) · [`gauspuls`](../g-h/gauspuls.md) · [`gmonopuls`](../g-h/gmonopuls.md) · [`marcumq`](../m-1/marcumq.md) · [`modulate`](../m-1/modulate.md) · [`pulstran`](../p-2/pulstran.md) · [`rectpuls`](../r-1/rectpuls.md) · [`sawtoothWave`](../s-1/sawtoothWave.md)
<!-- END GENERATED -->

Analog demodulation of a modulated signal.

## Details

- `demod(y, fc, fs, method?, opt?)` inverts `modulate` for `'am'` and `'amdsb-sc'`, `'amdsb-tc'`, `'amssb'`, `'fm'`, `'pm'`, `'pwm'` and `'ppm'`; `'qam'` returns `{ i, q }` with the two baseband components.
- `'amdsb-sc'` recovers the message behind a lowpass of a 5th-order Butterworth at `2 fc`, so a short signal keeps a filter transient.
- The methods and their `opt` parameters are those of `modulate`.

## Examples

### Basic Examples

```ts
const y = modulate([1, 0, -1], 2, 8, 'am');
demod(y, 2, 8, 'am')[0]; // => 0.5816114610024392
```

## See Also

[`modulate`](../m-1/modulate.md) is the forward transform.
