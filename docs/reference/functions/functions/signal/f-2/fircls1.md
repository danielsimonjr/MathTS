# fircls1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-design-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-design-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
fircls1(n: number, wo: number, dp: number, ds: number, wpOrType?: number | 'low' | 'high', ws?: number, ftypeArg?: 'low' | 'high'): number[]
```

**See Also:** [`cfirpm`](../c-1/cfirpm.md) · [`fir1`](fir1.md) · [`fir2`](fir2.md) · [`fircls`](fircls.md) · [`firpm`](firpm.md) · [`firpmord`](firpmord.md) · [`firtype`](firtype.md) · [`firwin2`](firwin2.md)
<!-- END GENERATED -->

Constrained least-squares lowpass or highpass FIR design.

## Details

- `fircls1(n, wo, dp, ds, wp?, ws?, ftype?)` designs the order-`n` lowpass (or highpass with the type) whose passband ripple stays under `dp` and stopband ripple under `ds` (MATLAB `fircls1`).

## Examples

### Basic Examples

```ts
fircls1(20, 0.4, 0.02, 0.01).length; // => 21
```

## See Also

[`fircls`](fircls.md) designs several bands.
