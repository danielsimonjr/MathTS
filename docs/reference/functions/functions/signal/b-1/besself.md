# besself

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-advanced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-advanced.ts)

**Surfaces:** functions export

**Usage**

```ts
besself(N: number, Wo: number | readonly number[], btype?: FilterBtype | string, opts?: Omit<BesselDesignOptions, 'output'> & { output?: 'ba' }): BaFilter
besself(N: number, Wo: number | readonly number[], opts: Omit<BesselDesignOptions, 'output'> & { output?: 'ba' }): BaFilter
besself(N: number, Wo: number | readonly number[], opts: Omit<BesselDesignOptions, 'output'> & { output: 'zpk' }): ZpkFilter
besself(N: number, Wo: number | readonly number[], btype: FilterBtype | string, opts: Omit<BesselDesignOptions, 'output'> & { output: 'zpk' }): ZpkFilter
besself(N: number, Wo: number | readonly number[], btypeOrOpts?: FilterBtype | string | BesselDesignOptions, opts?: BesselDesignOptions): IirDesignResult
besself(N: number, Wo: number | readonly number[], btypeOrOpts?: FilterBtype | string | BesselDesignOptions, opts?: BesselDesignOptions): IirDesignResult
```

**See Also:** [`BesselFilterModel`](BesselFilterModel.md) · [`bessel`](bessel.md) · [`besselap`](besselap.md) · [`iirdesign`](../i-1/iirdesign.md) · [`iirfilter`](../i-1/iirfilter.md) · [`impinvar`](../i-3/impinvar.md)
<!-- END GENERATED -->

Analog Bessel filter design.

## Details

- `besself(N, Wo, btype?, opts?)` designs the analog Bessel filter of order `N` at the cutoff `Wo` in rad/s, with `analog: true` and `norm: 'delay'` (unit group delay at `Wo`) by default, matching MATLAB `besself`.
- `Wo` is one cutoff or band edges; `output` is `'ba'` (default) or `'zpk'`.

## Examples

### Basic Examples

```ts
besself(2, [0.2, 0.4], 'bandpass').b.length; // => 3
```

## See Also

[`bessel`](bessel.md) designs the digital filter, and [`besselap`](besselap.md) is the prototype.
