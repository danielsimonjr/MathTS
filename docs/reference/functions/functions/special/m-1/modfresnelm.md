# modfresnelm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/lommel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/lommel.ts)

**Surfaces:** functions export

**Usage**

```ts
modfresnelm(x: number): [Complex, Complex]
```

**See Also:** [`LommelS1`](../l/LommelS1.md) · [`LommelS2`](../l/LommelS2.md) · [`LommelT1`](../l/LommelT1.md) · [`LommelT2`](../l/LommelT2.md) · [`modfresnelp`](../m-2/modfresnelp.md)
<!-- END GENERATED -->

Modified Fresnel integrals with the negative sign: `[F-(x), K-(x)]`.

## Details

- `scipy.special.modfresnelm(x)`; the values are the complex conjugates of the ones of `modfresnelp`.

## Examples

### Basic Examples

```ts
modfresnelm(0)[0].re; // => 0.6266570686577502
modfresnelm(0)[0].im; // => -0.6266570686577502
```

## See Also

[`modfresnelp`](../m-2/modfresnelp.md).
