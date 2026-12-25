# pmcov

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/ar-estimators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/ar-estimators.ts)

**Surfaces:** functions export

**Usage**

```ts
pmcov(x: SignalInput, p: number, opts?: ArSpectrumOptions): PowerSpectrumResult
```

**See Also:** [`arburg`](../a/arburg.md) · [`arcov`](../a/arcov.md) · [`armcov`](../a/armcov.md) · [`burg`](../b-1/burg.md) · [`pburg`](pburg.md) · [`pcov`](pcov.md) · [`pyulear`](../p-2/pyulear.md)
<!-- END GENERATED -->

Power spectral density of the modified-covariance model.

## Details

- `pmcov(x, p, opts?)` fits the modified covariance model of `x` of order `p` (forward and backward errors) and evaluates the density `e / (fs |A(f)|²)` on the DFT grid.
- Options: `fs` (sample rate, default 1), `nfft` (number of DFT points, default 256) and `onesided` (default `true`).
- The result is `{ psd, frequencies }`.

## Examples

### Basic Examples

```ts
const s = pmcov([1, 2, 3, 4], 1, { nfft: 4 });
s.psd; // => [198.2777777777783, 1.0347926935343577, 0.2590361445783132]
```

## See Also

[`armcov`](../a/armcov.md) returns the model itself, and [`pburg`](pburg.md), [`pcov`](pcov.md) and [`pyulear`](../p-2/pyulear.md) are the spectra of the other AR estimators.
