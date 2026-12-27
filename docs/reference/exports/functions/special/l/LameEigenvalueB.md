# LameEigenvalueB

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/heun-lame/lame.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/heun-lame/lame.ts)

**Surfaces:** functions export

**Usage**

```ts
LameEigenvalueB(nu: number, j: number, m: number): number
```

**See Also:** [`LameC`](LameC.md) · [`LameCPrime`](LameCPrime.md) · [`LameEigenvalueA`](LameEigenvalueA.md) · [`LameS`](LameS.md) · [`LameSPrime`](LameSPrime.md)
<!-- END GENERATED -->

Eigenvalue `b_nu^j(m)` of the odd Lame function `Es_nu^j`.

## Details

- Wolfram `LameEigenvalueB[nu, j, m]`, `j` from 1 to 400. At `m = 0` the eigenvalue is `j^2`.

## Examples

### Basic Examples

```ts
LameEigenvalueB(1, 1, 0.5); // => 1.0000000000000002
```

## See Also

[`LameEigenvalueA`](LameEigenvalueA.md), [`LameS`](LameS.md).
