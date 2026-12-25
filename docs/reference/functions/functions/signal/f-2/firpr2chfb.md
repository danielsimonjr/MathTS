# firpr2chfb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/equiripple/nyquist-fir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/equiripple/nyquist-fir.ts)

**Surfaces:** functions export

**Usage**

```ts
firpr2chfb(n: number | 'minorder', fp: number, ripple?: number): TwoChannelBank
```

**See Also:** [`fireqint`](fireqint.md) · [`firhalfband`](firhalfband.md) · [`firnyquist`](firnyquist.md)
<!-- END GENERATED -->

Perfect-reconstruction two-channel FIR filter bank.

## Details

- `firpr2chfb(n, fp)` designs `{ h0, h1, g0, g1 }`: the analysis lowpass `h0` is the minimum-phase factor of a half-band filter with an equiripple stopband (Smith and Barnwell), `h1` its alternated-sign flip, and `g0`, `g1` the synthesis filters (MATLAB `firpr2chfb`).
- The order `n` must be odd; `'minorder'` takes the ripple instead.

## Examples

### Basic Examples

```ts
const b = firpr2chfb(7, 0.4);
b.h0.length; // => 8
```

## See Also

[`firhalfband`](../f-2/firhalfband.md) designs the half-band parent.
