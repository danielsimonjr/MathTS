# iirdesign

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-advanced.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-advanced.ts)

**Surfaces:** functions export

**Usage**

```ts
iirdesign(wp: number | readonly [number, number], ws: number | readonly [number, number], gpass: number, gstop: number, opts?: Omit<IirDesignSpecOptions, 'output'> & { output?: 'ba' }): BaFilter
iirdesign(wp: number | readonly [number, number], ws: number | readonly [number, number], gpass: number, gstop: number, opts: Omit<IirDesignSpecOptions, 'output'> & { output: 'zpk' }): ZpkFilter
iirdesign(wp: number | readonly [number, number], ws: number | readonly [number, number], gpass: number, gstop: number, opts: Omit<IirDesignSpecOptions, 'output'> & { output: 'sos' }): number[][]
iirdesign(wp: number | readonly [number, number], ws: number | readonly [number, number], gpass: number, gstop: number, opts?: IirDesignSpecOptions): IirDesignResult
iirdesign(wp: number | readonly [number, number], ws: number | readonly [number, number], gpass: number, gstop: number, opts: IirDesignSpecOptions = {}): IirDesignResult
```

**See Also:** [`BesselFilterModel`](../b-1/BesselFilterModel.md) · [`bessel`](../b-1/bessel.md) · [`besselap`](../b-1/besselap.md) · [`besself`](../b-1/besself.md) · [`iirfilter`](iirfilter.md) · [`impinvar`](../i-3/impinvar.md)
<!-- END GENERATED -->

Complete IIR design from passband and stopband specifications.

## Details

- `iirdesign(wp, ws, gpass, gstop, opts?)` estimates the minimum order and the critical frequencies with the order estimator of the family, then designs the filter with `iirfilter`, matching `scipy.signal.iirdesign`.
- `wp` and `ws` are one edge or `[low, high]` pairs, `gpass` the maximum passband loss in dB and `gstop` the minimum stopband attenuation (above `gpass`).
- Options: `ftype` (default `'ellip'`), `analog`, `output` (`'ba'` default, `'zpk'` or `'sos'`) and `fs`.

## Examples

### Basic Examples

```ts
iirdesign(0.2, 0.4, 3, 20).b.length; // => 3
```

## See Also

[`iirfilter`](iirfilter.md) designs at a given order, and [`buttord`](../b-2/buttord.md) and the other order estimators run inside.
