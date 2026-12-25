# obw

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/power-bands.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/power-bands.ts)

**Surfaces:** functions export

**Usage**

```ts
obw(x: SignalOrSpectrum, opts?: ObwOptions): PowerBandwidthResult
```

**See Also:** [`bandpower`](../b-1/bandpower.md) · [`meanfreq`](../m-1/meanfreq.md) · [`medfreq`](../m-1/medfreq.md) · [`powerbw`](../p-2/powerbw.md)
<!-- END GENERATED -->

Occupied bandwidth.

## Details

- `obw(x, opts?)` returns the band that leaves `(100 - percent) / 2` percent of the power on each side, matching MATLAB `obw` (percent default 99).
- The result is `{ bandwidth, lo, hi, power }` for the edges that hold the power; a signal is measured on its periodogram with a rectangular window.
- Options: `fs`, `freqRange` and `percent`.

## Examples

### Basic Examples

```ts
const r = obw([0, 1, 0, -1], { fs: 8 });
r.lo >= 0; // => true
```

## See Also

[`powerbw`](../p-2/powerbw.md) measures the band below a reference level instead.
