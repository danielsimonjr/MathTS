# fresnelcZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/erf-fresnel-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/erf-fresnel-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
fresnelcZeros(nt: number): Complex[]
```

**See Also:** [`FresnelF`](FresnelF.md) · [`FresnelG`](FresnelG.md) · [`erfZeros`](../e/erfZeros.md) · [`fresnelZeros`](fresnelZeros.md) · [`fresnelsZeros`](fresnelsZeros.md)
<!-- END GENERATED -->

First `nt` complex zeros of the Fresnel cosine integral `C` in the first quadrant.

## Details

- `scipy.special.fresnelc_zeros(nt)`, by increasing modulus.

## Examples

### Basic Examples

```ts
fresnelcZeros(1)[0].re; // => 1.743667486182003
```

## See Also

[`fresnelZeros`](fresnelZeros.md).
