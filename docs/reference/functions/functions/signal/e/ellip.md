# ellip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-design.ts)

**Surfaces:** functions export

**Usage**

```ts
ellip(N: number, rp: number, rs: number, Wn: number | readonly number[], btype?: FilterBtype | string, opts?: (Omit<IirDesignOptions, 'output'> & { output?: 'ba' }) | 's' | 'z'): BaFilter
ellip(N: number, rp: number, rs: number, Wn: number | readonly number[], opts: Omit<IirDesignOptions, 'output'> & { output?: 'ba' }): BaFilter
ellip(N: number, rp: number, rs: number, Wn: number | readonly number[], opts: Omit<IirDesignOptions, 'output'> & { output: 'zpk' }): ZpkFilter
ellip(N: number, rp: number, rs: number, Wn: number | readonly number[], btype: FilterBtype | string, opts: Omit<IirDesignOptions, 'output'> & { output: 'zpk' }): ZpkFilter
ellip(N: number, rp: number, rs: number, Wn: number | readonly number[], opts: Omit<IirDesignOptions, 'output'> & { output: 'sos' }): number[][]
ellip(N: number, rp: number, rs: number, Wn: number | readonly number[], btype: FilterBtype | string, opts: Omit<IirDesignOptions, 'output'> & { output: 'sos' }): number[][]
ellip(N: number, rp: number, rs: number, Wn: number | readonly number[], btypeOrOpts?: FilterBtype | string | IirDesignOptions, optsOrDomain?: IirDesignOptions | 's' | 'z'): IirDesignResult
ellip(N: number, rp: number, rs: number, Wn: number | readonly number[], btypeOrOpts?: FilterBtype | string | IirDesignOptions, optsOrDomain?: IirDesignOptions | 's' | 'z'): IirDesignResult
```

**See Also:** [`bilinear`](../b-1/bilinear.md) · [`buttord`](../b-2/buttord.md) · [`cheb1ap`](../c-1/cheb1ap.md) · [`cheb1ord`](../c-1/cheb1ord.md) · [`cheb2ap`](../c-1/cheb2ap.md) · [`cheb2ord`](../c-1/cheb2ord.md) · [`cheby1`](../c-1/cheby1.md) · [`cheby2`](../c-1/cheby2.md)
<!-- END GENERATED -->

Elliptic (Cauer) IIR filter design.

## Details

- `ellip(N, rp, rs, Wn, btypeOrOpts?, optsOrDomain?)` designs the order-`N` filter with equiripple `rp` dB in the passband and `rs` dB in the stopband, matching `scipy.signal.ellip`.
- `Wn` is one cutoff or band edges, normalized to the Nyquist frequency unless `fs` says otherwise.
- `btype` and `output` work as for `butter`.

## Examples

### Basic Examples

```ts
ellip(2, 1, 20, 0.5).b.length; // => 3
```

## See Also

[`ellipap`](ellipap.md) is the analog prototype, and [`ellipord`](ellipord.md) gives the minimum order.
