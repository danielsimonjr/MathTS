# LommelT1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/lommel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/lommel.ts)

**Surfaces:** functions export

**Usage**

```ts
LommelT1(mu: number, nu: number, z: number): number
```

**See Also:** [`LommelS1`](LommelS1.md) · [`LommelS2`](LommelS2.md) · [`LommelT2`](LommelT2.md) · [`modfresnelm`](../m-1/modfresnelm.md) · [`modfresnelp`](../m-2/modfresnelp.md)
<!-- END GENERATED -->

Modified Lommel function `T1_{mu, nu}(z)`.

## Details

- Wolfram `LommelT1`: the power-series solution `z^(mu+1)/((mu+1)^2 - nu^2) 1F2(1; (mu-nu+3)/2, (mu+nu+3)/2; z^2/4)` of the modified equation `z^2 w'' + z w' - (z^2 + nu^2) w = z^(mu+1)`.

## Examples

### Basic Examples

```ts
LommelT1(1, 1, 2); // => 1.7322110233343293
```

## See Also

[`LommelT2`](LommelT2.md).
