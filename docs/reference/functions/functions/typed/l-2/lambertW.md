# lambertW

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/lambert-integrals-airy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/lambert-integrals-airy.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lambertW(args_0: BigNumber): number
lambertW(args_0: Complex): Complex
lambertW(args_0: Complex, args_1: number): Complex
lambertW(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
lambertW(args_0: Fraction): number
lambertW(args_0: bigint): number
lambertW(args_0: number): number
lambertW(args_0: number, args_1: number): number
lambertW(...args: unknown[]): number | Complex | Float64Array<ArrayBufferLike>
```

**See Also:** [`airy`](../a-1/airy.md) · [`airyAi`](../a-1/airyAi.md) · [`airyAiPrime`](../a-1/airyAiPrime.md) · [`airyBi`](../a-1/airyBi.md) · [`airyBiPrime`](../a-1/airyBiPrime.md) · [`airye`](../a-1/airye.md) · [`cosIntegral`](../c-4/cosIntegral.md) · [`expIntegralEi`](../e-1/expIntegralEi.md)
<!-- END GENERATED -->

Lambert W function: the principal branch solving `W e^W = x`.

## Details

- `x` — Real argument.

## Examples

### Basic Examples

```ts
lambertW(1); // => 0.5671432904097838
```

## See Also

[`expIntegralEi`](../e-1/expIntegralEi.md).
