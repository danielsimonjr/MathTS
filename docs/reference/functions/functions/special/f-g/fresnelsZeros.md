# fresnelsZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/erf-fresnel-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/erf-fresnel-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
fresnelsZeros(nt: number): Complex[]
```

**See Also:** [`FresnelF`](FresnelF.md) · [`FresnelG`](FresnelG.md) · [`erfZeros`](../e/erfZeros.md) · [`fresnelZeros`](fresnelZeros.md) · [`fresnelcZeros`](fresnelcZeros.md)
<!-- END GENERATED -->

First `nt` complex zeros of the Fresnel sine integral `S` in the first quadrant.

## Details

- `scipy.special.fresnels_zeros(nt)`, by increasing modulus.

## Examples

### Basic Examples

```ts
fresnelsZeros(1)[0].re; // => 2.009257011822007
```

## See Also

[`fresnelZeros`](fresnelZeros.md).
