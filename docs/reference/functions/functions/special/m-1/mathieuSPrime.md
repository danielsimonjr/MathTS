# mathieuSPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/mathieu-modified-and-general.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/mathieu-modified-and-general.ts)

**Surfaces:** functions export

**Usage**

```ts
mathieuSPrime(a: number, q: number, z: number | Complex): number | Complex
```

**See Also:** [`mathieuCPrime`](mathieuCPrime.md) · [`mathieuCharacteristicExponent`](mathieuCharacteristicExponent.md) · [`mathieuEvenCoef`](mathieuEvenCoef.md) · [`mathieuModcem1`](mathieuModcem1.md) · [`mathieuModcem2`](mathieuModcem2.md) · [`mathieuModsem1`](mathieuModsem1.md) · [`mathieuModsem2`](mathieuModsem2.md) · [`mathieuOddCoef`](mathieuOddCoef.md)
<!-- END GENERATED -->

Derivative with respect to `z` of the odd Mathieu function of a general characteristic value.

## Details

- Wolfram `MathieuSPrime[a, q, z]`: `i S` is the odd part of the Floquet solution, with `S(a, 0, z) = sin(sqrt(a) z)` and the sign chosen so `S'(0)` is positive.

## Examples

### Basic Examples

```ts
mathieuSPrime(1, 1, 0.5).re; // => 0
mathieuSPrime(1, 1, 0.5).im; // => 2.0938395484347554
```

## See Also

[`mathieuCPrime`](mathieuCPrime.md).
