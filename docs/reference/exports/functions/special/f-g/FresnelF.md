# FresnelF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/erf-fresnel-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/erf-fresnel-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
FresnelF(z: number): number
FresnelF(z: Complex): Complex
FresnelF(z: number | Complex): number | Complex
FresnelF(z: number | Complex): number | Complex
```

**See Also:** [`FresnelG`](FresnelG.md) · [`erfZeros`](../e/erfZeros.md) · [`fresnelZeros`](fresnelZeros.md) · [`fresnelcZeros`](fresnelcZeros.md) · [`fresnelsZeros`](fresnelsZeros.md)
<!-- END GENERATED -->

Auxiliary Fresnel function `f(z)`.

## Details

- `f(z) = (1/2 - C(z)) cos(pi z^2 / 2) -(1/2 - S(z)) sin(pi z^2 / 2)` (Mathematica `FresnelF`, DLMF 7.2.10). `f(0) = 1/2`.
- For a large `|z|` the value comes from the asymptotic series of DLMF 7.12.2-3 within `|arg z| <= pi/4`.

## Examples

### Basic Examples

```ts
FresnelF(0); // => 0.5
FresnelF(1); // => 0.27989340037682287
```

## See Also

[`FresnelG`](FresnelG.md).
