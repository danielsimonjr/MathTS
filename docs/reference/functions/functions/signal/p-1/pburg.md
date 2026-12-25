# pburg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/ar-estimators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/ar-estimators.ts)

**Surfaces:** functions export

**Usage**

```ts
pburg(x: SignalInput, p: number, opts?: ArSpectrumOptions): PowerSpectrumResult
```

**See Also:** [`arburg`](../a/arburg.md) · [`arcov`](../a/arcov.md) · [`armcov`](../a/armcov.md) · [`burg`](../b-1/burg.md) · [`pcov`](pcov.md) · [`pmcov`](pmcov.md) · [`pyulear`](../p-2/pyulear.md)
<!-- END GENERATED -->

Power spectral density of the Burg model.

## Details

- `pburg(x, p, opts?)` fits the Burg model of `x` of order `p` and evaluates the density `e / (fs |A(f)|²)` on the DFT grid.
- Options: `fs` (sample rate, default 1), `nfft` (number of DFT points, default 256) and `onesided` (default `true`).
- The result is `{ psd, frequencies }`, in units of power per Hz with a `fs`.

## Examples

### Basic Examples

```ts
const s = pburg([1, 2, 3, 4], 1, { nfft: 4 });
s.psd; // => [207.5, 1.0829225862568865, 0.27108433734939774]
s.frequencies; // => [0, 0.25, 0.5]
```

## See Also

[`arburg`](../a/arburg.md) returns the model itself, [`pcov`](pcov.md), [`pmcov`](pmcov.md) and [`pyulear`](../p-2/pyulear.md) are the spectra of the other AR estimators.
