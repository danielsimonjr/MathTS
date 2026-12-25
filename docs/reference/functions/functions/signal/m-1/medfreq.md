# medfreq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/power-bands.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/power-bands.ts)

**Surfaces:** functions export

**Usage**

```ts
medfreq(x: SignalOrSpectrum, opts?: BandOptions): BandFrequencyResult
```

**See Also:** [`bandpower`](../b-1/bandpower.md) · [`meanfreq`](meanfreq.md) · [`obw`](../n-o/obw.md) · [`powerbw`](../p-2/powerbw.md)
<!-- END GENERATED -->

Median frequency of a power spectrum.

## Details

- `medfreq(x, opts?)` returns the frequency that splits the power in half, matching MATLAB `medfreq`.
- A signal is measured on its periodogram with a rectangular window; options are `fs` and `freqRange`.

## Examples

### Basic Examples

```ts
medfreq([0, 1, 0, -1, 0, 1, 0, -1], { fs: 8 }).frequency; // => 2
```

## See Also

[`meanfreq`](meanfreq.md) is the power-weighted mean.
