# cheb1ord

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-design.ts)

**Surfaces:** functions export

**Usage**

```ts
cheb1ord(wp: number, ws: number, gpass: number, gstop: number, analogOrOpts?: boolean | IirOrdOptions, fs?: number): { N: number; Wn: number }
cheb1ord(wp: readonly [number, number], ws: readonly [number, number], gpass: number, gstop: number, analogOrOpts?: boolean | IirOrdOptions, fs?: number): { N: number; Wn: [number, number] }
cheb1ord(wp: number | readonly [number, number], ws: number | readonly [number, number], gpass: number, gstop: number, analogOrOpts?: boolean | IirOrdOptions, fs?: number): { N: number; Wn: number | [number, number] }
```

**See Also:** [`bilinear`](../b-1/bilinear.md) · [`buttord`](../b-2/buttord.md) · [`cheb1ap`](cheb1ap.md) · [`cheb2ap`](cheb2ap.md) · [`cheb2ord`](cheb2ord.md) · [`cheby1`](cheby1.md) · [`cheby2`](cheby2.md) · [`ellip`](../e/ellip.md)
<!-- END GENERATED -->

Minimum Chebyshev Type I order for a specification.

## Details

- `cheb1ord(wp, ws, gpass, gstop, analogOrOpts?, fs?)` returns `{ N, Wn }` for the smallest Chebyshev Type I filter that meets the `gpass` and `gstop` dB specification, matching `scipy.signal.cheb1ord`.
- The edges and options follow those of `buttord`.

## Examples

### Basic Examples

```ts
cheb1ord(0.2, 0.4, 3, 20).N; // => 3
```

## See Also

[`cheby1`](cheby1.md) designs the filter, and [`cheb2ord`](cheb2ord.md) estimates the Type II order.
