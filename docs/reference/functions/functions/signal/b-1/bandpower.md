# bandpower

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/power-bands.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/power-bands.ts)

**Surfaces:** functions export

**Usage**

```ts
bandpower(x: SignalOrSpectrum, opts?: BandOptions): number
```

**See Also:** [`meanfreq`](../m-1/meanfreq.md) · [`medfreq`](../m-1/medfreq.md) · [`obw`](../n-o/obw.md) · [`powerbw`](../p-2/powerbw.md)
<!-- END GENERATED -->

Average power of a signal or band.

## Details

- `bandpower(x, opts?)` gives `mean(x²)` of a signal, or, with `freqRange`, the power in the band: the integral of the periodogram with a symmetric Hamming window (MATLAB `bandpower`).
- A spectrum object is integrated as it is.
- Options: `fs` and `freqRange`.

## Examples

### Basic Examples

```ts
bandpower([0, 1, 0, -1]); // => 0.5
```

## See Also

[`obw`](../n-o/obw.md) and [`powerbw`](../p-2/powerbw.md) measure the width of the band that holds the power.
