# LameS

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/heun-lame/lame.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/heun-lame/lame.ts)

**Surfaces:** functions export

**Usage**

```ts
LameS(nu: number, j: number, z: number, m: number): number
```

**See Also:** [`LameC`](LameC.md) · [`LameCPrime`](LameCPrime.md) · [`LameEigenvalueA`](LameEigenvalueA.md) · [`LameEigenvalueB`](LameEigenvalueB.md) · [`LameSPrime`](LameSPrime.md)
<!-- END GENERATED -->

Lame function `Es_nu^j(z, m)` of order `j`, odd about `z = K(m)`.

## Details

- Wolfram `LameS[nu, j, z, m]`; `j` runs from 1 to 400. Normalisation as in DLMF 29.3.19: `integral_0^K dn Es^2 dz = pi/4` and `Es'(K) < 0`.

## Examples

### Basic Examples

```ts
LameS(2, 1, 0.5, 0.5); // => 0.8893950424349435
```

### Scope

```ts
LameSPrime(2, 1, 0.5, 0.5); // => -0.6433561545954218
```

## See Also

[`LameC`](LameC.md), [`LameEigenvalueB`](LameEigenvalueB.md).
