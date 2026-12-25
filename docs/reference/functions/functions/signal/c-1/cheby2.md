# cheby2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-design.ts)

**Surfaces:** functions export

**Usage**

```ts
cheby2(N: number, rs: number, Wn: number | readonly number[], btype?: FilterBtype | string, opts?: (Omit<IirDesignOptions, 'output'> & { output?: 'ba' }) | 's' | 'z'): BaFilter
cheby2(N: number, rs: number, Wn: number | readonly number[], opts: Omit<IirDesignOptions, 'output'> & { output?: 'ba' }): BaFilter
cheby2(N: number, rs: number, Wn: number | readonly number[], opts: Omit<IirDesignOptions, 'output'> & { output: 'zpk' }): ZpkFilter
cheby2(N: number, rs: number, Wn: number | readonly number[], btype: FilterBtype | string, opts: Omit<IirDesignOptions, 'output'> & { output: 'zpk' }): ZpkFilter
cheby2(N: number, rs: number, Wn: number | readonly number[], opts: Omit<IirDesignOptions, 'output'> & { output: 'sos' }): number[][]
cheby2(N: number, rs: number, Wn: number | readonly number[], btype: FilterBtype | string, opts: Omit<IirDesignOptions, 'output'> & { output: 'sos' }): number[][]
cheby2(N: number, rs: number, Wn: number | readonly number[], btypeOrOpts?: FilterBtype | string | IirDesignOptions, optsOrDomain?: IirDesignOptions | 's' | 'z'): IirDesignResult
cheby2(N: number, rs: number, Wn: number | readonly number[], btypeOrOpts?: FilterBtype | string | IirDesignOptions, optsOrDomain?: IirDesignOptions | 's' | 'z'): IirDesignResult
```

**See Also:** [`bilinear`](../b-1/bilinear.md) · [`buttord`](../b-2/buttord.md) · [`cheb1ap`](cheb1ap.md) · [`cheb1ord`](cheb1ord.md) · [`cheb2ap`](cheb2ap.md) · [`cheb2ord`](cheb2ord.md) · [`cheby1`](cheby1.md) · [`ellip`](../e/ellip.md)
<!-- END GENERATED -->

Chebyshev Type II IIR filter design.

## Details

- `cheby2(N, rs, Wn, btypeOrOpts?, optsOrDomain?)` designs the order-`N` filter with `rs` dB of equiripple in the stopband and a monotone passband, matching `scipy.signal.cheby2`.
- `Wn` is the stopband edge (one scalar or band edges), normalized to the Nyquist frequency unless `fs` says otherwise.
- `btype` and `output` work as for `cheby1`.

## Examples

### Basic Examples

```ts
cheby2(2, 20, 0.5).a; // => [1, -0.8888888888888892, 0.3333333333333335]
```

## See Also

[`cheb2ap`](cheb2ap.md) is the analog prototype, and [`cheb2ord`](cheb2ord.md) gives the minimum order.
