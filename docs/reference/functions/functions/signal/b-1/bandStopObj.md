# bandStopObj

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-comb-gammatone.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-comb-gammatone.ts)

**Surfaces:** functions export

**Usage**

```ts
bandStopObj(wp: number, ind: 0 | 1, passb: RealVec, stopb: RealVec, gpass: number, gstop: number, type: BandStopFamily): number
```

**See Also:** [`gammatone`](../g-h/gammatone.md) · [`iircomb`](../i-1/iircomb.md)
<!-- END GENERATED -->

Bandstop order objective of the order estimators.

## Details

- `bandStopObj(wp, ind, passb, stopb, gpass, gstop, type)` measures the filter order that the trial passband edge `wp` (replacing `passb[ind]`) would give, matching `scipy.signal.band_stop_obj`.
- The edges are `passb` and `stopb`, the losses `gpass` (passband, dB) and `gstop` (stopband, dB), and `type` is `'butter'`, `'cheby'` or `'ellip'`.
- The result is the order as a real number; its negative means a lower-order fit, and `NaN` when `wp` puts a passband edge inside the stopband.

## Examples

### Basic Examples

```ts
bandStopObj(0.4, 1, [0.1, 0.5], [0.3, 0.8], 3, 20, 'butter'); // => -2.5100487397489273
```

## See Also

[`buttord`](../b-2/buttord.md) minimizes this objective on the way to its order.
