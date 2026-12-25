# bessel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-advanced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-advanced.ts)

**Surfaces:** functions export

**Usage**

```ts
bessel(N: number, Wn: number | readonly number[], btype?: FilterBtype | string, opts?: (Omit<BesselDesignOptions, 'output'> & { output?: 'ba' }) | 's' | 'z'): BaFilter
bessel(N: number, Wn: number | readonly number[], opts: Omit<BesselDesignOptions, 'output'> & { output?: 'ba' }): BaFilter
bessel(N: number, Wn: number | readonly number[], opts: Omit<BesselDesignOptions, 'output'> & { output: 'zpk' }): ZpkFilter
bessel(N: number, Wn: number | readonly number[], btype: FilterBtype | string, opts: Omit<BesselDesignOptions, 'output'> & { output: 'zpk' }): ZpkFilter
bessel(N: number, Wn: number | readonly number[], opts: Omit<BesselDesignOptions, 'output'> & { output: 'sos' }): number[][]
bessel(N: number, Wn: number | readonly number[], btype: FilterBtype | string, opts: Omit<BesselDesignOptions, 'output'> & { output: 'sos' }): number[][]
bessel(N: number, Wn: number | readonly number[], btypeOrOpts?: FilterBtype | string | BesselDesignOptions, optsOrDomain?: BesselDesignOptions | 's' | 'z'): IirDesignResult
bessel(N: number, Wn: number | readonly number[], btypeOrOpts?: FilterBtype | string | BesselDesignOptions, optsOrDomain?: BesselDesignOptions | 's' | 'z'): IirDesignResult
```

**See Also:** [`BesselFilterModel`](BesselFilterModel.md) · [`besselap`](besselap.md) · [`besself`](besself.md) · [`iirdesign`](../i-1/iirdesign.md) · [`iirfilter`](../i-1/iirfilter.md) · [`impinvar`](../i-3/impinvar.md)
<!-- END GENERATED -->

Bessel/Thomson IIR filter design.

## Details

- `bessel(N, Wn, btype?, opts?)` designs the Bessel filter of order `N`, which is maximally flat in group delay, matching `scipy.signal.bessel`.
- `Wn` is one cutoff or band edges, normalized to the Nyquist frequency unless `fs` says otherwise; `btype` and `output` work as for `butter`.
- `norm` selects the normalization: `'phase'` (default), `'delay'` (unit group delay) or `'mag'` (-3 dB at the cutoff).

## Examples

### Basic Examples

```ts
bessel(2, 0.5).b; // => [0.2679491924311226, 0.5358983848622452, 0.2679491924311226]
```

## See Also

[`besselap`](besselap.md) is the analog prototype, and [`besself`](besself.md) designs the analog filter.
