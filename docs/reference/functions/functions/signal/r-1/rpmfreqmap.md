# rpmfreqmap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/vibration/order-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/vibration/order-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
rpmfreqmap(x: SignalInput, fs: number, rpm: SignalInput | number, opts?: RpmMapOptions): RpmFrequencyMap
```

**See Also:** [`orderspectrum`](../n-o/orderspectrum.md) · [`ordertrack`](../n-o/ordertrack.md) · [`rpmordermap`](rpmordermap.md)
<!-- END GENERATED -->

Frequency-RPM map.

## Details

- `rpmfreqmap(x, fs, rpm, res?, opts?)` returns `{ map, frequencies, rpm, time, resolution }`: the short-time spectra of the signal along the measured speed, with `res` the frequency resolution of each segment (MATLAB `rpmfreqmap`).

## Examples

### Basic Examples

```ts
const m = rpmfreqmap([0, 1, 0, -1], 8, 8);
m.frequencies.length; // => 3
```

## See Also

[`rpmordermap`](../r-1/rpmordermap.md) re-references the same map to the orders of the shaft.
