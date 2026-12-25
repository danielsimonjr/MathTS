# meanfreq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/power-bands.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/power-bands.ts)

**Surfaces:** functions export

**Usage**

```ts
meanfreq(x: SignalOrSpectrum, opts?: BandOptions): BandFrequencyResult
```

**See Also:** [`bandpower`](../b-1/bandpower.md) · [`medfreq`](medfreq.md) · [`obw`](../n-o/obw.md) · [`powerbw`](../p-2/powerbw.md)
<!-- END GENERATED -->

Mean frequency of a power spectrum.

## Details

- `meanfreq(x, opts?)` computes `sum(f P) / sum(P)`, the power-weighted mean of the frequencies, matching MATLAB `meanfreq`.
- A signal is measured on its periodogram with a rectangular window; options are `fs` and `freqRange`.

## Examples

### Basic Examples

```ts
meanfreq([0, 1, 0, -1, 0, 1, 0, -1], { fs: 8 }).frequency; // => 2
```

## See Also

[`medfreq`](medfreq.md) splits the power in half instead of averaging it.
