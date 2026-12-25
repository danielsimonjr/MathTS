# ellipap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-design.ts)

**Surfaces:** functions export

**Usage**

```ts
ellipap(N: number, rp: number, rs: number): ZpkFilter
```

**See Also:** [`bilinear`](../b-1/bilinear.md) · [`buttord`](../b-2/buttord.md) · [`cheb1ap`](../c-1/cheb1ap.md) · [`cheb1ord`](../c-1/cheb1ord.md) · [`cheb2ap`](../c-1/cheb2ap.md) · [`cheb2ord`](../c-1/cheb2ord.md) · [`cheby1`](../c-1/cheby1.md) · [`cheby2`](../c-1/cheby2.md)
<!-- END GENERATED -->

Analog elliptic (Cauer) prototype.

## Details

- `ellipap(N, rp, rs)` returns `{ z, p, k }` of the order-`N` analog lowpass with `rp` dB of passband ripple and `rs` dB of stopband attenuation, matching `scipy.signal.ellipap`.

## Examples

### Basic Examples

```ts
ellipap(2, 1, 20).p.length; // => 2
```

## See Also

[`ellip`](ellip.md) designs the digital filter.
