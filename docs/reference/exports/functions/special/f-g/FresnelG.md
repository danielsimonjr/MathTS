# FresnelG

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/erf-fresnel-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/erf-fresnel-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
FresnelG(z: number): number
FresnelG(z: Complex): Complex
FresnelG(z: number | Complex): number | Complex
FresnelG(z: number | Complex): number | Complex
```

**See Also:** [`FresnelF`](FresnelF.md) · [`erfZeros`](../e/erfZeros.md) · [`fresnelZeros`](fresnelZeros.md) · [`fresnelcZeros`](fresnelcZeros.md) · [`fresnelsZeros`](fresnelsZeros.md)
<!-- END GENERATED -->

Auxiliary Fresnel function `g(z)`.

## Details

- `g(z) = (1/2 - C(z)) cos(pi z^2 / 2) + (1/2 - S(z)) sin(pi z^2 / 2)` (Mathematica `FresnelG`, DLMF 7.2.11). `g(0) = 1/2`.

## Examples

### Basic Examples

```ts
FresnelG(0); // => 0.5
FresnelG(1); // => 0.061740852609645264
```

## See Also

[`FresnelF`](FresnelF.md).
