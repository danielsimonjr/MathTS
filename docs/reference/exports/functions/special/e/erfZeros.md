# erfZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/erf-fresnel-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/erf-fresnel-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
erfZeros(nt: number): Complex[]
```

**See Also:** [`FresnelF`](../f-g/FresnelF.md) · [`FresnelG`](../f-g/FresnelG.md) · [`fresnelZeros`](../f-g/fresnelZeros.md) · [`fresnelcZeros`](../f-g/fresnelcZeros.md) · [`fresnelsZeros`](../f-g/fresnelsZeros.md)
<!-- END GENERATED -->

Complex zeros of the error function in the first quadrant.

## Details

- Returns the first `nt` zeros of `erf` with a positive real and imaginary part, by increasing modulus (DLMF chapter 7). The zeros lie near the diagonal `1 + i ~1.88` region.

## Examples

### Basic Examples

```ts
erfZeros(1)[0].re; // => 1.4506161632436756
erfZeros(1)[0].im; // => 1.8809430001533154
```

## See Also

[`fresnelZeros`](../f-g/fresnelZeros.md).
