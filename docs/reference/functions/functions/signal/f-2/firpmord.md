# firpmord

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-design-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-design-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
firpmord(f: RealVec, a: RealVec, dev: RealVec, fs = 2): FirpmordResult
```

**See Also:** [`cfirpm`](../c-1/cfirpm.md) · [`fir1`](fir1.md) · [`fir2`](fir2.md) · [`fircls`](fircls.md) · [`fircls1`](fircls1.md) · [`firpm`](firpm.md) · [`firtype`](firtype.md) · [`firwin2`](firwin2.md)
<!-- END GENERATED -->

Order estimate for a Parks-McClellan design.

## Details

- `firpmord(f, a, dev, fs?)` returns the Herrmann-Rabiner-Chan order estimate `{ n, fo, ao, w }` for the equiripple design of the bands `f` at the amplitudes `a` with the deviations `dev` (MATLAB `firpmord`).

## Examples

### Basic Examples

```ts
firpmord([200, 300], [1, 0], [0.02, 0.05], 2000).n; // => 27
```

## See Also

[`firpm`](firpm.md) designs the filter of that order.
