# pbdv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/parabolic-cylinder.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/parabolic-cylinder.ts)

**Surfaces:** functions export

**Usage**

```ts
pbdv(nu: f64, x: f64): [f64, f64]
```

**See Also:** [`parabolicCylinderD`](parabolicCylinderD.md) · [`parabolicCylinderDPrime`](parabolicCylinderDPrime.md)
<!-- END GENERATED -->

Parabolic cylinder function `D_v(x)` with its derivative.

## Details

- `scipy.special.pbdv(v, x)` returns `[D_v(x), D'_v(x)]`.

## Examples

### Basic Examples

```ts
pbdv(0.5, 1)[0]; // => 0.8422032440698394
pbdv(0.5, 1)[1]; // => -0.09456560868523882
```

## See Also

[`parabolicCylinderD`](parabolicCylinderD.md), [`pbdvSeq`](pbdvSeq.md).
