# mathieuModcem1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/mathieu-modified-and-general.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/mathieu-modified-and-general.ts)

**Surfaces:** functions export

**Usage**

```ts
mathieuModcem1(m: number, q: number, x: number): ValueAndSlope
```

**See Also:** [`mathieuCPrime`](mathieuCPrime.md) · [`mathieuCharacteristicExponent`](mathieuCharacteristicExponent.md) · [`mathieuEvenCoef`](mathieuEvenCoef.md) · [`mathieuModcem2`](mathieuModcem2.md) · [`mathieuModsem1`](mathieuModsem1.md) · [`mathieuModsem2`](mathieuModsem2.md) · [`mathieuOddCoef`](mathieuOddCoef.md) · [`mathieuSPrime`](mathieuSPrime.md)
<!-- END GENERATED -->

Modified Mathieu function of the first kind `Mc_m^(1)(x, q)` with its derivative.

## Details

- `scipy.special.mathieu_modcem1(m, q, x)` returns `[Mc, Mc']`, the solution of `y'' = (a - 2q cosh 2x) y` of the first kind in `x >= 0`. The phase `2 sqrt(q) cosh x` above one billion keeps fewer than six digits.

## Examples

### Basic Examples

```ts
mathieuModcem1(0, 1, 1)[0]; // => -0.10932055554864918
```

## See Also

[`mathieuModcem2`](mathieuModcem2.md), [`mathieuModsem1`](mathieuModsem1.md).
