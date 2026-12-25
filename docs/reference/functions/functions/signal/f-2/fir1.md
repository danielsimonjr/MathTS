# fir1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-design-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-design-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
fir1(n: number, Wn: number | readonly number[], ftypeOrOpts?: Fir1Type | Fir1Options | FirWindowSpec, windowOrScale?: FirWindowSpec | boolean | 'scale' | 'noscale', scaleArg?: boolean | 'scale' | 'noscale'): number[]
```

**See Also:** [`cfirpm`](../c-1/cfirpm.md) · [`fir2`](fir2.md) · [`fircls`](fircls.md) · [`fircls1`](fircls1.md) · [`firpm`](firpm.md) · [`firpmord`](firpmord.md) · [`firtype`](firtype.md) · [`firwin2`](firwin2.md)
<!-- END GENERATED -->

Window-method FIR design (MATLAB form).

## Details

- `fir1(n, Wn, ftype?, window?, scale?)` designs the order-`n` filter of `n + 1` taps; when the filter passes Nyquist and `n` is odd, the order bumps to `n + 1`, matching MATLAB `fir1`.
- `ftype` is `'low'`, `'high'`, `'bandpass'`, `'stop'`, `'DC-0'` or `'DC-1'`; `window` is a name or samples, and `'noscale'` removes the passband-center scaling.

## Examples

### Basic Examples

```ts
fir1(10, 0.4).length; // => 11
```

## See Also

[`firwin`](firwin.md) is the SciPy form of the same method.
