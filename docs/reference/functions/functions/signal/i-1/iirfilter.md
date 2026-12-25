# iirfilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-advanced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-advanced.ts)

**Surfaces:** functions export

**Usage**

```ts
iirfilter(N: number, Wn: number | readonly number[], opts?: Omit<IirFilterOptions, 'output'> & { output?: 'ba' }): BaFilter
iirfilter(N: number, Wn: number | readonly number[], opts: Omit<IirFilterOptions, 'output'> & { output: 'zpk' }): ZpkFilter
iirfilter(N: number, Wn: number | readonly number[], opts: Omit<IirFilterOptions, 'output'> & { output: 'sos' }): number[][]
iirfilter(N: number, Wn: number | readonly number[], opts?: IirFilterOptions): IirDesignResult
iirfilter(N: number, Wn: number | readonly number[], opts: IirFilterOptions = {}): IirDesignResult
```

**See Also:** [`BesselFilterModel`](../b-1/BesselFilterModel.md) · [`bessel`](../b-1/bessel.md) · [`besselap`](../b-1/besselap.md) · [`besself`](../b-1/besself.md) · [`iirdesign`](iirdesign.md) · [`impinvar`](../i-3/impinvar.md)
<!-- END GENERATED -->

General IIR filter design by family.

## Details

- `iirfilter(N, Wn, opts?)` designs the order-`N` digital or analog IIR filter of the family `ftype`, matching `scipy.signal.iirfilter`.
- `ftype` is `'butter'` (default), `'cheby1'`, `'cheby2'`, `'ellip'` or `'bessel'`; the family fixes the roles of `rp` (passband ripple) and `rs` (stopband attenuation), both in dB.
- `btype`, `analog`, `norm` (Bessel), `output` (`'ba'`, `'zpk'` or `'sos'`) and `fs` work as in the specific design functions.

## Examples

### Basic Examples

```ts
iirfilter(2, 0.5, { ftype: 'butter' }).b; // => [0.2928932188134524, 0.5857864376269049, 0.2928932188134524]
```

## See Also

[`butter`](../b-2/butter.md), [`cheby1`](../c-1/cheby1.md), [`cheby2`](../c-1/cheby2.md), [`ellip`](../e/ellip.md) and [`bessel`](../b-1/bessel.md) are the per-family calls, and [`iirdesign`](iirdesign.md) estimates the order itself.
