# LameC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/heun-lame/lame.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/heun-lame/lame.ts)

**Surfaces:** functions export

**Usage**

```ts
LameC(nu: number, j: number, z: number, m: number): number
```

**See Also:** [`LameCPrime`](LameCPrime.md) · [`LameEigenvalueA`](LameEigenvalueA.md) · [`LameEigenvalueB`](LameEigenvalueB.md) · [`LameS`](LameS.md) · [`LameSPrime`](LameSPrime.md)
<!-- END GENERATED -->

Lame function `Ec_nu^j(z, m)` of order `j`, even about `z = K(m)`.

## Details

- Wolfram `LameC[nu, j, z, m]`, DLMF section 29.3. Normalisation as in DLMF 29.3.18: `integral_0^K dn Ec^2 dz = pi/4` and `Ec(K) > 0`. The period is `2K` for an even `j` and the function flips sign over `2K` for an odd `j`.

## Examples

### Basic Examples

```ts
LameC(2, 0, 0.5, 0.5); // => 0.8454651764124202
```

### Scope

```ts
LameCPrime(2, 0, 0.5, 0.5); // => -0.48846948903353143
```

## See Also

[`LameS`](LameS.md), [`LameEigenvalueA`](LameEigenvalueA.md).
