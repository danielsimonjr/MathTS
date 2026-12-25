# cheb2ap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-design.ts)

**Surfaces:** functions export

**Usage**

```ts
cheb2ap(N: number, rs: number): ZpkFilter
```

**See Also:** [`bilinear`](../b-1/bilinear.md) · [`buttord`](../b-2/buttord.md) · [`cheb1ap`](cheb1ap.md) · [`cheb1ord`](cheb1ord.md) · [`cheb2ord`](cheb2ord.md) · [`cheby1`](cheby1.md) · [`cheby2`](cheby2.md) · [`ellip`](../e/ellip.md)
<!-- END GENERATED -->

Analog Chebyshev Type II prototype.

## Details

- `cheb2ap(N, rs)` returns `{ z, p, k }` of the order-`N` analog lowpass with `rs` dB of stopband attenuation and a monotone passband, matching `scipy.signal.cheb2ap`.
- `N` is a non-negative integer and `rs` is positive.

## Examples

### Basic Examples

```ts
cheb2ap(2, 20).p.length; // => 2
```

## See Also

[`cheby2`](cheby2.md) designs the digital filter.
