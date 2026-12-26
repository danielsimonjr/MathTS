# fresnelZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/erf-fresnel-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/erf-fresnel-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
fresnelZeros(nt: number): FresnelZeros
```

**See Also:** [`FresnelF`](FresnelF.md) · [`FresnelG`](FresnelG.md) · [`erfZeros`](../e/erfZeros.md) · [`fresnelcZeros`](fresnelcZeros.md) · [`fresnelsZeros`](fresnelsZeros.md)
<!-- END GENERATED -->

First `nt` complex zeros of both Fresnel integrals in the first quadrant.

## Details

- Returns `{ zerosSine, zerosCosine }`, the SciPy `fresnel_zeros(nt)` tuple expressed as an object; each list is in increasing modulus.

## Examples

### Basic Examples

```ts
fresnelZeros(1).zerosSine[0].re; // => 2.009257011822007
fresnelZeros(1).zerosCosine[0].re; // => 1.743667486182003
```

## See Also

[`fresnelsZeros`](fresnelsZeros.md), [`fresnelcZeros`](fresnelcZeros.md).
