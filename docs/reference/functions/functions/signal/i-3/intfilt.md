# intfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-design-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-design-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
intfilt(r: number, l: number, alphaOrType: number | 'Lagrange' | 'lagrange' = 0.5): number[]
```

**See Also:** [`cfirpm`](../c-1/cfirpm.md) · [`fir1`](../f-2/fir1.md) · [`fir2`](../f-2/fir2.md) · [`fircls`](../f-2/fircls.md) · [`fircls1`](../f-2/fircls1.md) · [`firpm`](../f-2/firpm.md) · [`firpmord`](../f-2/firpmord.md) · [`firtype`](../f-2/firtype.md)
<!-- END GENERATED -->

Interpolation FIR design.

## Details

- `intfilt(r, l, alpha)` designs the band-limited least-squares interpolation filter for the factor `r` at the bandwidth `alpha` (MATLAB `intfilt`).
- `intfilt(r, n, 'Lagrange')` designs the Lagrange polynomial interpolation filter of `l`-1 order.

## Examples

### Basic Examples

```ts
intfilt(4, 1, 0.5).length; // => 7
```

## See Also

[`interpolateSignal`](interpolateSignal.md) applies the interpolation.
