# parabolicCylinderDPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/parabolic-cylinder.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/parabolic-cylinder.ts)

**Surfaces:** functions export

**Usage**

```ts
parabolicCylinderDPrime(nu: f64, x: f64): f64
```

**See Also:** [`parabolicCylinderD`](parabolicCylinderD.md) · [`pbdv`](pbdv.md)
<!-- END GENERATED -->

Derivative `D'_nu(x)`.

## Details

- `nu D_{nu-1}(x) - 0.5 x D_nu(x)` for `x >= 0`, and `0.5 x D_nu(x) - D_{nu+1}(x)` for `x < 0`, the form without the cancellation.

## Examples

### Basic Examples

```ts
parabolicCylinderDPrime(0.5, 1); // => -0.09456560868523882
```

## See Also

[`parabolicCylinderD`](parabolicCylinderD.md).
