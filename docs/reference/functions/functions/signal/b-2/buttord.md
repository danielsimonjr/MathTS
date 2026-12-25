# buttord

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-design.ts)

**Surfaces:** functions export

**Usage**

```ts
buttord(wp: number, ws: number, gpass: number, gstop: number, analogOrOpts?: boolean | IirOrdOptions, fs?: number): { N: number; Wn: number }
buttord(wp: readonly [number, number], ws: readonly [number, number], gpass: number, gstop: number, analogOrOpts?: boolean | IirOrdOptions, fs?: number): { N: number; Wn: [number, number] }
buttord(wp: number | readonly [number, number], ws: number | readonly [number, number], gpass: number, gstop: number, analogOrOpts?: boolean | IirOrdOptions, fs?: number): { N: number; Wn: number | [number, number] }
```

**See Also:** [`bilinear`](../b-1/bilinear.md) · [`cheb1ap`](../c-1/cheb1ap.md) · [`cheb1ord`](../c-1/cheb1ord.md) · [`cheb2ap`](../c-1/cheb2ap.md) · [`cheb2ord`](../c-1/cheb2ord.md) · [`cheby1`](../c-1/cheby1.md) · [`cheby2`](../c-1/cheby2.md) · [`ellip`](../e/ellip.md)
<!-- END GENERATED -->

Minimum Butterworth order for a specification.

## Details

- `buttord(wp, ws, gpass, gstop, analogOrOpts?, fs?)` returns `{ N, Wn }`: the smallest order `N` and the natural frequency `Wn` that keep the passband loss at or below `gpass` dB and the stopband attenuation at or above `gstop` dB, matching `scipy.signal.buttord`.
- `wp` and `ws` are one edge or `[low, high]` pairs; with `fs` they lie in Hz, otherwise they are normalized to the Nyquist frequency.
- `analog: true` (or the options object) designs the order for the s-domain.

## Examples

### Basic Examples

```ts
buttord(0.2, 0.4, 3, 20).N; // => 3
```

## See Also

[`butter`](butter.md) designs the filter of that order, and [`cheb1ord`](../c-1/cheb1ord.md), [`cheb2ord`](../c-1/cheb2ord.md) and [`ellipord`](../e/ellipord.md) are the other order estimators.
