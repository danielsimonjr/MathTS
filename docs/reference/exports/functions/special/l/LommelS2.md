# LommelS2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/lommel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/lommel.ts)

**Surfaces:** functions export

**Usage**

```ts
LommelS2(mu: number, nu: number, z: number): number
```

**See Also:** [`LommelS1`](LommelS1.md) · [`LommelT1`](LommelT1.md) · [`LommelT2`](LommelT2.md) · [`modfresnelm`](../m-1/modfresnelm.md) · [`modfresnelp`](../m-2/modfresnelp.md)
<!-- END GENERATED -->

Lommel function `S_{mu, nu}(z)`, the large-`z` solution.

## Details

- Wolfram `LommelS2`, DLMF 11.9.5: the solution whose expansion is `z^(mu-1)` at large `z`; it stays finite where `LommelS1` has its pole.

## Examples

### Basic Examples

```ts
LommelS2(1, 1, 2); // => 1.1840602390044226
```

## See Also

[`LommelS1`](LommelS1.md).
