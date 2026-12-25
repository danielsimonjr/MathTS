# rpmordermap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/vibration/order-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/vibration/order-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
rpmordermap(x: SignalInput, fs: number, rpm: SignalInput | number, opts?: RpmMapOptions): RpmOrderMap
```

**See Also:** [`orderspectrum`](../n-o/orderspectrum.md) · [`ordertrack`](../n-o/ordertrack.md) · [`rpmfreqmap`](rpmfreqmap.md)
<!-- END GENERATED -->

Order-RPM map.

## Details

- `rpmordermap(x, fs, rpm, res?, opts?)` resamples the signal to a constant number of samples per revolution and returns `{ map, orders, rpm, time, resolution }`: a vibration locked to the shaft holds a fixed order across the map (MATLAB `rpmordermap`).

## Examples

### Basic Examples

```ts
const m = rpmordermap([0, 1, 0, -1], 8, 8);
m.orders.length; // => 3
```

## See Also

[`rpmfreqmap`](../r-1/rpmfreqmap.md) keeps the frequency axis instead.
