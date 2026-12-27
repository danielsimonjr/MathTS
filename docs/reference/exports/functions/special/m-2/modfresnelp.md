# modfresnelp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/lommel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/lommel.ts)

**Surfaces:** functions export

**Usage**

```ts
modfresnelp(x: number): [Complex, Complex]
```

**See Also:** [`LommelS1`](../l/LommelS1.md) · [`LommelS2`](../l/LommelS2.md) · [`LommelT1`](../l/LommelT1.md) · [`LommelT2`](../l/LommelT2.md) · [`modfresnelm`](../m-1/modfresnelm.md)
<!-- END GENERATED -->

Modified Fresnel integrals with the positive sign: `[F+(x), K+(x)]`.

## Details

- `scipy.special.modfresnelp(x)`: `F+(x)` from `wofz` of `e^(i pi/4) x`, and `K+ = F+ sqrt(pi) e^{-i(x^2 + pi/4)}`.

## Examples

### Basic Examples

```ts
modfresnelp(0)[0].re; // => 0.6266570686577502
modfresnelp(0)[0].im; // => 0.6266570686577502
```

### Properties and Relations

```ts
modfresnelp(0)[0].im === -modfresnelm(0)[0].im; // => true
```

## See Also

[`modfresnelm`](../m-1/modfresnelm.md).
