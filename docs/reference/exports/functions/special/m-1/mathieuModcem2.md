# mathieuModcem2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/mathieu-modified-and-general.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/mathieu-modified-and-general.ts)

**Surfaces:** functions export

**Usage**

```ts
mathieuModcem2(m: number, q: number, x: number): ValueAndSlope
```

**See Also:** [`mathieuCPrime`](mathieuCPrime.md) · [`mathieuCharacteristicExponent`](mathieuCharacteristicExponent.md) · [`mathieuEvenCoef`](mathieuEvenCoef.md) · [`mathieuModcem1`](mathieuModcem1.md) · [`mathieuModsem1`](mathieuModsem1.md) · [`mathieuModsem2`](mathieuModsem2.md) · [`mathieuOddCoef`](mathieuOddCoef.md) · [`mathieuSPrime`](mathieuSPrime.md)
<!-- END GENERATED -->

Modified Mathieu function of the second kind `Mc_m^(2)(x, q)` with its derivative.

## Details

- `scipy.special.mathieu_modcem2(m, q, x)` returns `[Mc, Mc']`, DLMF 28.20. Same domain and phase bound as the first kind.

## Examples

### Basic Examples

```ts
mathieuModcem2(0, 1, 1)[0]; // => 0.460137709343638
```

## See Also

[`mathieuModcem1`](mathieuModcem1.md).
