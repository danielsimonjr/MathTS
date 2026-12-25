# cheb1ap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-design.ts)

**Surfaces:** functions export

**Usage**

```ts
cheb1ap(N: number, rp: number): ZpkFilter
```

**See Also:** [`bilinear`](../b-1/bilinear.md) · [`buttord`](../b-2/buttord.md) · [`cheb1ord`](cheb1ord.md) · [`cheb2ap`](cheb2ap.md) · [`cheb2ord`](cheb2ord.md) · [`cheby1`](cheby1.md) · [`cheby2`](cheby2.md) · [`ellip`](../e/ellip.md)
<!-- END GENERATED -->

Analog Chebyshev Type I prototype.

## Details

- `cheb1ap(N, rp)` returns `{ z, p, k }` of the order-`N` analog lowpass with `rp` dB of equiripple in the passband, matching `scipy.signal.cheb1ap`.
- `N` is a non-negative integer and `rp` is positive.

## Examples

### Basic Examples

```ts
cheb1ap(2, 1).p.length; // => 2
```

## See Also

[`cheby1`](cheby1.md) designs the digital filter, and [`cheb2ap`](cheb2ap.md) ripples in the stopband.
