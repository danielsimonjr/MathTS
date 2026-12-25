# orderwaveform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/vibration/order-waveforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/vibration/order-waveforms.ts)

**Surfaces:** functions export

**Usage**

```ts
orderwaveform(x: SignalInput, fs: number, rpm: SignalInput | number, orders: SignalInput, opts?: VoldKalmanOptions): number[][]
```

<!-- END GENERATED -->

Time-domain waveforms of single orders.

## Details

- `orderwaveform(x, fs, rpm, orderlist, opts?)` returns the reconstructed signal of each order in the list, from the second-generation Vold-Kalman filter that enforces a smooth envelope (Tůma 2005, MATLAB `orderwaveform`).
- The result holds one entry per requested order.

## Examples

### Basic Examples

```ts
const w = orderwaveform([0, 1, 0, -1], 8, 8, [1]);
w[0].length; // => 4
```

## See Also

[`ordertrack`](../n-o/ordertrack.md) gives the magnitude that this waveform carries.
