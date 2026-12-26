# LameCPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/heun-lame/lame.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/heun-lame/lame.ts)

**Surfaces:** functions export

**Usage**

```ts
LameCPrime(nu: number, j: number, z: number, m: number): number
```

**See Also:** [`LameC`](LameC.md) · [`LameEigenvalueA`](LameEigenvalueA.md) · [`LameEigenvalueB`](LameEigenvalueB.md) · [`LameS`](LameS.md) · [`LameSPrime`](LameSPrime.md)
<!-- END GENERATED -->

Derivative with respect to `z` of the Lame function `LameC`.

## Details

- Wolfram `LameCPrime[nu, j, z, m]`.

## Examples

### Basic Examples

```ts
LameCPrime(2, 0, 0.5, 0.5); // => -0.48846948903353143
```

## See Also

[`LameC`](LameC.md).
