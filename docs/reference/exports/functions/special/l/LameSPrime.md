# LameSPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/heun-lame/lame.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/heun-lame/lame.ts)

**Surfaces:** functions export

**Usage**

```ts
LameSPrime(nu: number, j: number, z: number, m: number): number
```

**See Also:** [`LameC`](LameC.md) · [`LameCPrime`](LameCPrime.md) · [`LameEigenvalueA`](LameEigenvalueA.md) · [`LameEigenvalueB`](LameEigenvalueB.md) · [`LameS`](LameS.md)
<!-- END GENERATED -->

Derivative with respect to `z` of the Lame function `LameS`.

## Details

- Wolfram `LameSPrime[nu, j, z, m]`.

## Examples

### Basic Examples

```ts
LameSPrime(2, 1, 0.5, 0.5); // => -0.6433561545954218
```

## See Also

[`LameS`](LameS.md).
