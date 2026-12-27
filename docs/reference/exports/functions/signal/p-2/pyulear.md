# pyulear

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/linear-prediction/ar-estimators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/linear-prediction/ar-estimators.ts)

**Surfaces:** functions export

**Usage**

```ts
pyulear(x: SignalInput, p: number, opts?: ArSpectrumOptions): PowerSpectrumResult
```

**See Also:** [`arburg`](../a/arburg.md) · [`arcov`](../a/arcov.md) · [`armcov`](../a/armcov.md) · [`burg`](../b-1/burg.md) · [`pburg`](../p-1/pburg.md) · [`pcov`](../p-1/pcov.md) · [`pmcov`](../p-1/pmcov.md)
<!-- END GENERATED -->

Power spectral density of the Yule–Walker model.

## Details

- `pyulear(x, p, opts?)` fits the Yule–Walker (autocorrelation) model of `x` of order `p` and evaluates the density `e / (fs |A(f)|²)` on the DFT grid.
- The order can be 0 or more.
- Options: `fs` (sample rate, default 1), `nfft` (number of DFT points, default 256) and `onesided` (default `true`).
- The result is `{ psd, frequencies }`.

## Examples

### Basic Examples

```ts
const s = pyulear([1, 2, 3, 4], 1, { nfft: 4 });
s.psd; // => [37.49999999999999, 5.76923076923077, 1.5000000000000004]
```

## See Also

[`aryule`](../a/aryule.md) returns the model itself, and [`pburg`](../p-1/pburg.md), [`pcov`](../p-1/pcov.md) and [`pmcov`](../p-1/pmcov.md) are the spectra of the other AR estimators.
