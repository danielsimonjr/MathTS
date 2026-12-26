# fresnelC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/lambert-integrals-airy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/lambert-integrals-airy.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fresnelC(args_0: number): number
fresnelC(args_0: bigint): number
fresnelC(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
fresnelC(args_0: Complex): Complex
fresnelC(args_0: Fraction): number
fresnelC(args_0: BigNumber): number
fresnelC(...args: unknown[]): number | Float64Array<ArrayBufferLike> | Complex
```

**See Also:** [`airy`](../a-1/airy.md) · [`airyAi`](../a-1/airyAi.md) · [`airyAiPrime`](../a-1/airyAiPrime.md) · [`airyBi`](../a-1/airyBi.md) · [`airyBiPrime`](../a-1/airyBiPrime.md) · [`airye`](../a-1/airye.md) · [`cosIntegral`](../c-4/cosIntegral.md) · [`expIntegralEi`](../e-1/expIntegralEi.md)
<!-- END GENERATED -->

Fresnel cosine integral `C(x)`.

## Details

- `x` — Real argument.

## Examples

### Basic Examples

```ts
fresnelC(0); // => 0
fresnelC(1); // => 0.7798934003768226
```

## See Also

[`fresnelS`](fresnelS.md).
