# mathieuModsem1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/mathieu-modified-and-general.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/mathieu-modified-and-general.ts)

**Surfaces:** functions export

**Usage**

```ts
mathieuModsem1(m: number, q: number, x: number): ValueAndSlope
```

**See Also:** [`mathieuCPrime`](mathieuCPrime.md) · [`mathieuCharacteristicExponent`](mathieuCharacteristicExponent.md) · [`mathieuEvenCoef`](mathieuEvenCoef.md) · [`mathieuModcem1`](mathieuModcem1.md) · [`mathieuModcem2`](mathieuModcem2.md) · [`mathieuModsem2`](mathieuModsem2.md) · [`mathieuOddCoef`](mathieuOddCoef.md) · [`mathieuSPrime`](mathieuSPrime.md)
<!-- END GENERATED -->

Odd modified Mathieu function of the first kind with its derivative.

## Details

- `scipy.special.mathieu_modsem1(m, q, x)` returns `[Ms, Ms']`, DLMF 28.20; order `m` from 1 to 99.

## Examples

### Basic Examples

```ts
mathieuModsem1(1, 1, 1)[0]; // => 0.45715696649855064
```

## See Also

[`mathieuModsem2`](mathieuModsem2.md), [`mathieuModcem1`](mathieuModcem1.md).
