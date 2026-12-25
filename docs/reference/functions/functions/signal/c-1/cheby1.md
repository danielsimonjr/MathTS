# cheby1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-design.ts)

**Surfaces:** functions export

**Usage**

```ts
cheby1(N: number, rp: number, Wn: number | readonly number[], btype?: FilterBtype | string, opts?: (Omit<IirDesignOptions, 'output'> & { output?: 'ba' }) | 's' | 'z'): BaFilter
cheby1(N: number, rp: number, Wn: number | readonly number[], opts: Omit<IirDesignOptions, 'output'> & { output?: 'ba' }): BaFilter
cheby1(N: number, rp: number, Wn: number | readonly number[], opts: Omit<IirDesignOptions, 'output'> & { output: 'zpk' }): ZpkFilter
cheby1(N: number, rp: number, Wn: number | readonly number[], btype: FilterBtype | string, opts: Omit<IirDesignOptions, 'output'> & { output: 'zpk' }): ZpkFilter
cheby1(N: number, rp: number, Wn: number | readonly number[], opts: Omit<IirDesignOptions, 'output'> & { output: 'sos' }): number[][]
cheby1(N: number, rp: number, Wn: number | readonly number[], btype: FilterBtype | string, opts: Omit<IirDesignOptions, 'output'> & { output: 'sos' }): number[][]
cheby1(N: number, rp: number, Wn: number | readonly number[], btypeOrOpts?: FilterBtype | string | IirDesignOptions, optsOrDomain?: IirDesignOptions | 's' | 'z'): IirDesignResult
cheby1(N: number, rp: number, Wn: number | readonly number[], btypeOrOpts?: FilterBtype | string | IirDesignOptions, optsOrDomain?: IirDesignOptions | 's' | 'z'): IirDesignResult
```

**See Also:** [`bilinear`](../b-1/bilinear.md) · [`buttord`](../b-2/buttord.md) · [`cheb1ap`](cheb1ap.md) · [`cheb1ord`](cheb1ord.md) · [`cheb2ap`](cheb2ap.md) · [`cheb2ord`](cheb2ord.md) · [`cheby2`](cheby2.md) · [`ellip`](../e/ellip.md)
<!-- END GENERATED -->

Chebyshev Type I IIR filter design.

## Details

- `cheby1(N, rp, Wn, btypeOrOpts?, optsOrDomain?)` designs the order-`N` filter with `rp` dB of equiripple in the passband, matching `scipy.signal.cheby1`.
- `Wn` is one cutoff or the `[low, high]` band edges, normalized to the Nyquist frequency unless `fs` says otherwise.
- `btype` is `'low'` (default), `'high'`, `'bandpass'` or `'bandstop'`; `analog: true` (or `'s'`) designs in the s-domain.
- `output` is `'ba'` (default, `{ b, a }`), `'zpk'` or `'sos'`.

## Examples

### Basic Examples

```ts
cheby1(2, 1, 0.5).b; // => [0.3070432012590639, 0.6140864025181278, 0.3070432012590639]
```

## See Also

[`cheb1ap`](cheb1ap.md) is the analog prototype, [`cheby2`](cheby2.md) ripples in the stopband, and [`cheb1ord`](cheb1ord.md) gives the minimum order.
