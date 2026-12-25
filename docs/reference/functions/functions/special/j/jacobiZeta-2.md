# jacobiZeta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-elliptic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-elliptic.ts)

**Surfaces:** functions export

**Usage**

```ts
jacobiZeta(u: number, m: number): number
```

**See Also:** [`JacobiAmplitude`](JacobiAmplitude.md) · [`jacobiAM`](jacobiAM.md) · [`jacobiCD`](jacobiCD.md) · [`jacobiCN`](jacobiCN.md) · [`jacobiCS`](jacobiCS.md) · [`jacobiDC`](jacobiDC.md) · [`jacobiDN`](jacobiDN.md) · [`jacobiDS`](jacobiDS.md)
<!-- END GENERATED -->

Jacobi zeta function `Z(u | m)`, the MATLAB name.

## Details

- MATLAB `jacobiZeta(u, m)` with `m = k^2`: the AGM Landen series of DLMF 22.16.33, which preserves full precision even for large `|u|`. This page holds the `jacobiZeta` spelling; [`JacobiZeta`](JacobiZeta.md) holds the Wolfram amplitude form.

## Examples

### Basic Examples

```ts
jacobiZeta(0.5, 0.3); // => 0.0666080512158658
```

### Properties & Relations

```ts
JacobiZeta(jacobiAM(0.5, 0.3), 0.3); // => 0.06660805121586583
```

## See Also

[`JacobiZeta`](JacobiZeta.md), [`JacobiZN`](JacobiZN.md).
