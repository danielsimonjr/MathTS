# powerbw

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/power-bands.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/power-bands.ts)

**Surfaces:** functions export

**Usage**

```ts
powerbw(x: SignalOrSpectrum, opts?: PowerbwOptions): PowerBandwidthResult
```

**See Also:** [`bandpower`](../b-1/bandpower.md) · [`meanfreq`](../m-1/meanfreq.md) · [`medfreq`](../m-1/medfreq.md) · [`obw`](../n-o/obw.md)
<!-- END GENERATED -->

Power bandwidth.

## Details

- `powerbw(x, opts?)` returns the distance between the frequencies where the spectrum falls below a reference level by `dropDb` (default 3), matching MATLAB `powerbw`.
- The reference is the spectrum maximum, or the mean level in `freqRange`; the edges interpolate linearly in dB.
- The result is `{ bandwidth, lo, hi, power }`; options are `fs`, `freqRange` and `dropDb`.

## Examples

### Basic Examples

```ts
const r = powerbw([0, 1, 0, -1], { fs: 8 });
r.bandwidth >= 0; // => true
```

## See Also

[`obw`](../n-o/obw.md) holds a fixed share of the power instead.
