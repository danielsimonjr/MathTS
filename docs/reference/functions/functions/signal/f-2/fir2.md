# fir2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-design-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-design-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
fir2(n: number, f: RealVec, m: RealVec, optsOrWindow?: Fir2Options | FirWindowSpec): number[]
```

**See Also:** [`cfirpm`](../c-1/cfirpm.md) · [`fir1`](fir1.md) · [`fircls`](fircls.md) · [`fircls1`](fircls1.md) · [`firpm`](firpm.md) · [`firpmord`](firpmord.md) · [`firtype`](firtype.md) · [`firwin2`](firwin2.md)
<!-- END GENERATED -->

Frequency-sampling FIR design (MATLAB form).

## Details

- `fir2(n, f, m, opts?)` designs the order-`n` filter (`n + 1` taps) that matches the piecewise-linear magnitude response `(f, m)` on `[0, 1]` (1 = Nyquist), with the Hamming window by default.
- `npt` sets the grid and `lap` the width of the ramp at a discontinuity.

## Examples

### Basic Examples

```ts
fir2(30, [0, 0.5, 0.5, 1], [1, 1, 0, 0]).length; // => 31
```

## See Also

[`firwin2`](firwin2.md) is the SciPy form of the same method.
