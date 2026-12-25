# jacobiAM

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/jacobi-elliptic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/jacobi-elliptic.ts)

**Surfaces:** functions export

**Usage**

```ts
jacobiAM(u: number, m: number): number
```

**See Also:** [`JacobiAmplitude`](JacobiAmplitude.md) · [`jacobiCD`](jacobiCD.md) · [`jacobiCN`](jacobiCN.md) · [`jacobiCS`](jacobiCS.md) · [`jacobiDC`](jacobiDC.md) · [`jacobiDN`](jacobiDN.md) · [`jacobiDS`](jacobiDS.md) · [`jacobiNC`](jacobiNC.md)
<!-- END GENERATED -->

Jacobi amplitude `am(u | m)`.

## Details

- MATLAB `jacobiAM`, Mathematica `JacobiAmplitude`, DLMF 22.16: `F(am(u|m), m) = u` and `sn(u|m) = sin(am(u|m))`. All real `u` and `m`, with the imaginary-modulus transformation for `m < 0` and the reciprocal-modulus one for `m > 1`.

## Examples

### Basic Examples

```ts
jacobiAM(0.5, 0.3); // => 0.49407289371104723
```

### Properties & Relations

```ts
jacobiSN(0.5, 0.3) === Math.sin(jacobiAM(0.5, 0.3)); // => true
```

## See Also

[`jacobiSN`](jacobiSN.md), [`JacobiZeta`](JacobiZeta.md).
