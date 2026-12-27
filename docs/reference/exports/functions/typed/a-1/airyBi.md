# airyBi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/lambert-integrals-airy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/lambert-integrals-airy.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
airyBi(args_0: number): number
airyBi(args_0: bigint): number
airyBi(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
airyBi(args_0: Complex): Complex
airyBi(args_0: Fraction): number
airyBi(args_0: BigNumber): number
airyBi(...args: unknown[]): number | Float64Array<ArrayBufferLike> | Complex
```

**See Also:** [`airy`](airy.md) · [`airyAi`](airyAi.md) · [`airyAiPrime`](airyAiPrime.md) · [`airyBiPrime`](airyBiPrime.md) · [`airye`](airye.md) · [`cosIntegral`](../c-4/cosIntegral.md) · [`expIntegralEi`](../e-1/expIntegralEi.md) · [`fresnelC`](../f-1/fresnelC.md)
<!-- END GENERATED -->

Airy function of the second kind `Bi(x)`.

## Details

- This solution of `y″ = x y` grows rapidly for positive `x`. On the negative real axis it oscillates.

## Examples

### Basic Examples

```ts
airyBi(0); // => 0.6149266274460007
```

## See Also

[`airyAi`](airyAi.md).
