# airyAi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/lambert-integrals-airy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/lambert-integrals-airy.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
airyAi(args_0: number): number
airyAi(args_0: bigint): number
airyAi(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
airyAi(args_0: Complex): Complex
airyAi(args_0: Fraction): number
airyAi(args_0: BigNumber): number
airyAi(...args: unknown[]): number | Float64Array<ArrayBufferLike> | Complex
```

**See Also:** [`airy`](airy.md) · [`airyAiPrime`](airyAiPrime.md) · [`airyBi`](airyBi.md) · [`airyBiPrime`](airyBiPrime.md) · [`airye`](airye.md) · [`cosIntegral`](../c-4/cosIntegral.md) · [`expIntegralEi`](../e-1/expIntegralEi.md) · [`fresnelC`](../f-1/fresnelC.md)
<!-- END GENERATED -->

Airy function of the first kind `Ai(x)`.

## Details

- For positive `x`, this solution of `y″ = x y` decays toward zero. On the negative real axis it oscillates.

## Examples

### Basic Examples

```ts
airyAi(0); // => 0.3550280538878172
```

## See Also

[`airyBi`](airyBi.md) and [`DAi`](../d-1/DAi.md).
