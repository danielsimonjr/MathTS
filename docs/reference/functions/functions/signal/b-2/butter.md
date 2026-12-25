# butter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-design.ts)

**Surfaces:** functions export

**Usage**

```ts
butter(N: number, Wn: number | readonly number[], btype?: FilterBtype | string, opts?: (Omit<IirDesignOptions, 'output'> & { output?: 'ba' }) | 's' | 'z'): BaFilter
butter(N: number, Wn: number | readonly number[], opts: Omit<IirDesignOptions, 'output'> & { output?: 'ba' }): BaFilter
butter(N: number, Wn: number | readonly number[], opts: Omit<IirDesignOptions, 'output'> & { output: 'zpk' }): ZpkFilter
butter(N: number, Wn: number | readonly number[], btype: FilterBtype | string, opts: Omit<IirDesignOptions, 'output'> & { output: 'zpk' }): ZpkFilter
butter(N: number, Wn: number | readonly number[], opts: Omit<IirDesignOptions, 'output'> & { output: 'sos' }): number[][]
butter(N: number, Wn: number | readonly number[], btype: FilterBtype | string, opts: Omit<IirDesignOptions, 'output'> & { output: 'sos' }): number[][]
butter(N: number, Wn: number | readonly number[], btypeOrOpts?: FilterBtype | string | IirDesignOptions, optsOrDomain?: IirDesignOptions | 's' | 'z'): IirDesignResult
butter(N: number, Wn: number | readonly number[], btypeOrOpts?: FilterBtype | string | IirDesignOptions, optsOrDomain?: IirDesignOptions | 's' | 'z'): IirDesignResult
```

**See Also:** [`buttap`](buttap.md) · [`filtic`](../f-1/filtic.md) · [`firwin`](../f-2/firwin.md) · [`kaiserAtten`](../k/kaiserAtten.md) · [`kaiserBeta`](../k/kaiserBeta.md) · [`lfilter`](../l/lfilter.md) · [`lfiltic`](../l/lfiltic.md) · [`sinc`](../s-1/sinc.md)
<!-- END GENERATED -->

Butterworth IIR filter design.

## Details

- `butter(N, Wn, btypeOrOpts?, optsOrDomain?)` designs a digital or analog Butterworth filter of order `N` at the critical frequencies `Wn`, matching `scipy.signal.butter` and MATLAB `butter`.
- `Wn` is one cutoff or the `[low, high]` edges of a band filter, normalized to the Nyquist frequency unless `fs` says otherwise.
- `btype` is `'low'` (default for one cutoff), `'high'`, `'bandpass'`, `'bandstop'` or an alias; `analog: true` (or `'s'`) designs the filter in the s-domain.
- `output` is `'ba'` (default, `{ b, a }`), `'zpk'` (`{ z, p, k }`) or `'sos'` (a second-order-section matrix).
- The order must be a positive integer.

## Examples

### Basic Examples

```ts
const f = butter(2, 0.5);
f.b; // => [0.2928932188134524, 0.5857864376269049, 0.2928932188134524]
f.a; // => [1, 0, 0.17157287525380985]
```

### Scope

```ts
butter(2, 0.4, 'high').a; // => [1, -0.36952737735124147, 0.1958157126558331]
```

## See Also

[`buttap`](buttap.md) is the analog prototype, and [`bilinearZpk`](../b-1/bilinearZpk.md) is the transform the digital design runs through.
