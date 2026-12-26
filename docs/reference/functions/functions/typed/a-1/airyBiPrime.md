# airyBiPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/lambert-integrals-airy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/lambert-integrals-airy.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
airyBiPrime(args_0: number): number
airyBiPrime(args_0: bigint): number
airyBiPrime(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
airyBiPrime(args_0: Complex): Complex
airyBiPrime(args_0: Fraction): number
airyBiPrime(args_0: BigNumber): number
airyBiPrime(...args: unknown[]): number | Float64Array<ArrayBufferLike> | Complex
```

**See Also:** [`airy`](airy.md) · [`airyAi`](airyAi.md) · [`airyAiPrime`](airyAiPrime.md) · [`airyBi`](airyBi.md) · [`airye`](airye.md) · [`cosIntegral`](../c-4/cosIntegral.md) · [`expIntegralEi`](../e-1/expIntegralEi.md) · [`fresnelC`](../f-1/fresnelC.md)
<!-- END GENERATED -->

Derivative of `Bi`.

## Details

- The result is the slope of `Bi(x)` with respect to the real argument `x`. Its zeros locate extrema of `Bi`.

## Examples

### Basic Examples

```ts
airyBiPrime(0); // => 0.4482883573538264
```

## See Also

[`DBi`](../d-1/DBi.md).
