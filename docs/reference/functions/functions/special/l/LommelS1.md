# LommelS1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/lommel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/lommel.ts)

**Surfaces:** functions export

**Usage**

```ts
LommelS1(mu: number, nu: number, z: number): number
```

**See Also:** [`LommelS2`](LommelS2.md) · [`LommelT1`](LommelT1.md) · [`LommelT2`](LommelT2.md) · [`modfresnelm`](../m-1/modfresnelm.md) · [`modfresnelp`](../m-2/modfresnelp.md)
<!-- END GENERATED -->

Lommel function `s_{mu, nu}(z)`, the series solution of `z^2 w'' + z w' + (z^2 - nu^2) w = z^(mu+1)`.

## Details

- Wolfram `LommelS1`, DLMF 11.9, for a finite positive real `z`. The power series holds wherever it converges.
- Even in `nu`; `NaN` at a NaN argument or where the series has no terms.

## Examples

### Basic Examples

```ts
LommelS1(1, 1, 2); // => 1.0159340886919919
```

## See Also

[`LommelS2`](LommelS2.md), [`LommelT1`](LommelT1.md).
