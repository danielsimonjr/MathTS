# fresnelS

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/lambert-integrals-airy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/lambert-integrals-airy.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fresnelS(args_0: number): number
fresnelS(args_0: bigint): number
fresnelS(args_0: Complex): Complex
fresnelS(args_0: BigNumber): number
fresnelS(args_0: Fraction): number
fresnelS(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
fresnelS(...args: unknown[]): number | Float64Array<ArrayBufferLike> | Complex
```

**See Also:** [`airy`](../a-1/airy.md) · [`airyAi`](../a-1/airyAi.md) · [`airyAiPrime`](../a-1/airyAiPrime.md) · [`airyBi`](../a-1/airyBi.md) · [`airyBiPrime`](../a-1/airyBiPrime.md) · [`airye`](../a-1/airye.md) · [`cosIntegral`](../c-4/cosIntegral.md) · [`expIntegralEi`](../e-1/expIntegralEi.md)
<!-- END GENERATED -->

Fresnel sine integral `S(x)`.

## Details

- `x` — Real argument.

## Examples

### Basic Examples

```ts
fresnelS(1); // => 0.43825914739035476
```

## See Also

[`fresnelC`](fresnelC.md).
