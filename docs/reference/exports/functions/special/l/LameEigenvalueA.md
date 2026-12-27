# LameEigenvalueA

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/heun-lame/lame.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/heun-lame/lame.ts)

**Surfaces:** functions export

**Usage**

```ts
LameEigenvalueA(nu: number, j: number, m: number): number
```

**See Also:** [`LameC`](LameC.md) · [`LameCPrime`](LameCPrime.md) · [`LameEigenvalueB`](LameEigenvalueB.md) · [`LameS`](LameS.md) · [`LameSPrime`](LameSPrime.md)
<!-- END GENERATED -->

Eigenvalue `a_nu^j(m)` of the even Lame function `Ec_nu^j`.

## Details

- Wolfram `LameEigenvalueA[nu, j, m]`; `j` runs from 1 to 400 and `m = k^2 < 1`. The value comes from Hill's infinite-matrix Fourier method; at `m = 0` it is `j^2` in the A-family indexing used here.

## Examples

### Basic Examples

```ts
LameEigenvalueA(1, 1, 0.5); // => 1.5000000000000002
```

## See Also

[`LameEigenvalueB`](LameEigenvalueB.md), [`LameC`](LameC.md).
