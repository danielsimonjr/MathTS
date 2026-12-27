# mathieuCPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/mathieu-modified-and-general.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/mathieu-modified-and-general.ts)

**Surfaces:** functions export

**Usage**

```ts
mathieuCPrime(a: number, q: number, z: number | Complex): number | Complex
```

**See Also:** [`mathieuCharacteristicExponent`](mathieuCharacteristicExponent.md) · [`mathieuEvenCoef`](mathieuEvenCoef.md) · [`mathieuModcem1`](mathieuModcem1.md) · [`mathieuModcem2`](mathieuModcem2.md) · [`mathieuModsem1`](mathieuModsem1.md) · [`mathieuModsem2`](mathieuModsem2.md) · [`mathieuOddCoef`](mathieuOddCoef.md) · [`mathieuSPrime`](mathieuSPrime.md)
<!-- END GENERATED -->

Derivative with respect to `z` of the Mathieu function of a general characteristic value.

## Details

- Wolfram `MathieuCPrime[a, q, z]`: `i C` is the even part of the Floquet solution with exponent `nu(a, q)`, and `C(a, 0, z) = cos(sqrt(a) z)`. In an instability interval the value is complex.

## Examples

### Basic Examples

```ts
mathieuCPrime(1, 1, 0.5); // => 0.6009386576112316
```

## See Also

[`mathieuSPrime`](mathieuSPrime.md), [`mathieuCharacteristicExponent`](mathieuCharacteristicExponent.md).
