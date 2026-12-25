# ordertrack

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/vibration/order-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/vibration/order-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
ordertrack(x: SignalInput, fs: number, rpm: SignalInput | number, orders: SignalInput, opts?: OrdertrackOptions): OrdertrackResult
```

**See Also:** [`orderspectrum`](orderspectrum.md) · [`rpmfreqmap`](../r-1/rpmfreqmap.md) · [`rpmordermap`](../r-1/rpmordermap.md)
<!-- END GENERATED -->

Magnitudes of single orders over time.

## Details

- `ordertrack(x, fs, rpm, orderlist, opts?)` returns `{ magnitude, rpm, time }` for each order of the list (MATLAB `ordertrack`).
- With `method: 'map'` the magnitude is that of the nearest row of the order map, and the Vold-Kalman filter separates close or crossing orders otherwise.

## Examples

### Basic Examples

```ts
const t = ordertrack([0, 1, 0, -1], 8, 8, [1]);
t.magnitude.length; // => 1
```

## See Also

[`orderwaveform`](../n-o/orderwaveform.md) reconstructs the time-domain waveform of the order.
