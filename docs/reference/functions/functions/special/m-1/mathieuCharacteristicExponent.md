# mathieuCharacteristicExponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/mathieu-modified-and-general.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/mathieu-modified-and-general.ts)

**Surfaces:** functions export

**Usage**

```ts
mathieuCharacteristicExponent(a: number, q: number): number | Complex
```

**See Also:** [`mathieuCPrime`](mathieuCPrime.md) · [`mathieuEvenCoef`](mathieuEvenCoef.md) · [`mathieuModcem1`](mathieuModcem1.md) · [`mathieuModcem2`](mathieuModcem2.md) · [`mathieuModsem1`](mathieuModsem1.md) · [`mathieuModsem2`](mathieuModsem2.md) · [`mathieuOddCoef`](mathieuOddCoef.md) · [`mathieuSPrime`](mathieuSPrime.md)
<!-- END GENERATED -->

Characteristic exponent `nu` of the Mathieu equation for a characteristic value `a`.

## Details

- Wolfram `MathieuCharacteristicExponent[a, q]`: the Floquet exponent of `y'' + (a - 2q cos 2z) y = 0`. Stability gives a real `nu`; instability a `Complex`. Parameters up to one million are accepted.

## Examples

### Basic Examples

```ts
mathieuCharacteristicExponent(1, 1).re; // => 1
mathieuCharacteristicExponent(1, 1).im; // => 0.453453534347483
```

## See Also

[`mathieuCPrime`](mathieuCPrime.md).
