# mathieuEvenCoef

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/mathieu-modified-and-general.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/mathieu-modified-and-general.ts)

**Surfaces:** functions export

**Usage**

```ts
mathieuEvenCoef(m: number, q: number): number[]
```

**See Also:** [`mathieuCPrime`](mathieuCPrime.md) · [`mathieuCharacteristicExponent`](mathieuCharacteristicExponent.md) · [`mathieuModcem1`](mathieuModcem1.md) · [`mathieuModcem2`](mathieuModcem2.md) · [`mathieuModsem1`](mathieuModsem1.md) · [`mathieuModsem2`](mathieuModsem2.md) · [`mathieuOddCoef`](mathieuOddCoef.md) · [`mathieuSPrime`](mathieuSPrime.md)
<!-- END GENERATED -->

Fourier coefficients of the even Mathieu function `ce_m(z, q)`.

## Details

- `scipy.special.mathieu_even_coef(m, q)`: `A_0, A_2, ...` for an even `m` and `A_1, A_3, ...` for an odd one, with `ce_m = sum A_k cos(k z)`. Order limit 99.

## Examples

### Basic Examples

```ts
mathieuEvenCoef(2, 1)[0]; // => 0.2169279467522646
mathieuEvenCoef(2, 1).length; // => 10
```

## See Also

[`mathieuOddCoef`](mathieuOddCoef.md).
