# orderspectrum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/vibration/order-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/vibration/order-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
orderspectrum(x: SignalInput, fs: number, rpm: SignalInput | number, opts?: RpmMapOptions): { spectrum: number[]; orders: number[] }
```

**See Also:** [`ordertrack`](ordertrack.md) · [`rpmfreqmap`](../r-1/rpmfreqmap.md) · [`rpmordermap`](../r-1/rpmordermap.md)
<!-- END GENERATED -->

Average spectrum over the orders.

## Details

- `orderspectrum(x, fs, rpm, opts?)` resamples each revolution of the signal and averages the squared order spectra over time, returning `{ spectrum, orders }` (MATLAB `orderspectrum`).

## Examples

### Basic Examples

```ts
const s = orderspectrum([0, 1, 0, -1], 8, 8);
s.spectrum.length; // => 3
```

## See Also

[`ordertrack`](../n-o/ordertrack.md) follows one order over time.
