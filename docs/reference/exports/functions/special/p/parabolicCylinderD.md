# parabolicCylinderD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/parabolic-cylinder.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/parabolic-cylinder.ts)

**Surfaces:** functions export

**Usage**

```ts
parabolicCylinderD(nu: f64, x: f64): f64
```

**See Also:** [`parabolicCylinderDPrime`](parabolicCylinderDPrime.md) · [`pbdv`](pbdv.md)
<!-- END GENERATED -->

Parabolic cylinder function `D_nu(x)`.

## Details

- DLMF chapter 12. Three regimes: the DLMF 12.5.1 integral for `nu < -1`, the upward recurrence in `nu` where `D_nu` is dominant, and the series with the recursive scaling otherwise.

## Examples

### Basic Examples

```ts
parabolicCylinderD(0.5, 1); // => 0.8422032440698394
```

## See Also

[`parabolicCylinderDPrime`](parabolicCylinderDPrime.md), [`pbdv`](pbdv.md).
