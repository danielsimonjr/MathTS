# LommelT2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/lommel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/lommel.ts)

**Surfaces:** functions export

**Usage**

```ts
LommelT2(mu: number, nu: number, z: number): number
```

**See Also:** [`LommelS1`](LommelS1.md) · [`LommelS2`](LommelS2.md) · [`LommelT1`](LommelT1.md) · [`modfresnelm`](../m-1/modfresnelm.md) · [`modfresnelp`](../m-2/modfresnelp.md)
<!-- END GENERATED -->

Modified Lommel function `T2_{mu, nu}(z)`.

## Details

- Wolfram `LommelT2`: the complementary solution of the modified Lommel equation, carried from a decaying `K`-type tail integral.

## Examples

### Basic Examples

```ts
LommelT2(1, 1, 2); // => -0.7663555051945773
```

## See Also

[`LommelT1`](LommelT1.md).
