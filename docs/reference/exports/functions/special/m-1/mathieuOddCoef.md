# mathieuOddCoef

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/mathieu-modified-and-general.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/mathieu-modified-and-general.ts)

**Surfaces:** functions export

**Usage**

```ts
mathieuOddCoef(m: number, q: number): number[]
```

**See Also:** [`mathieuCPrime`](mathieuCPrime.md) · [`mathieuCharacteristicExponent`](mathieuCharacteristicExponent.md) · [`mathieuEvenCoef`](mathieuEvenCoef.md) · [`mathieuModcem1`](mathieuModcem1.md) · [`mathieuModcem2`](mathieuModcem2.md) · [`mathieuModsem1`](mathieuModsem1.md) · [`mathieuModsem2`](mathieuModsem2.md) · [`mathieuSPrime`](mathieuSPrime.md)
<!-- END GENERATED -->

Fourier coefficients of the odd Mathieu function `se_m(z, q)`.

## Details

- `scipy.special.mathieu_odd_coef(m, q)`: `B_2, B_4, ...` for an even `m` and `B_1, B_3, ...` for an odd one, with `se_m = sum B_k sin(k z)`. Order limit 99.

## Examples

### Basic Examples

```ts
mathieuOddCoef(1, 1)[0]; // => 0.9939679613989343
```

## See Also

[`mathieuEvenCoef`](mathieuEvenCoef.md).
