# airyAiPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/lambert-integrals-airy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/lambert-integrals-airy.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
airyAiPrime(args_0: number): number
airyAiPrime(args_0: bigint): number
airyAiPrime(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
airyAiPrime(args_0: Complex): Complex
airyAiPrime(args_0: Fraction): number
airyAiPrime(args_0: BigNumber): number
airyAiPrime(...args: unknown[]): number | Float64Array<ArrayBufferLike> | Complex
```

**See Also:** [`airy`](airy.md) · [`airyAi`](airyAi.md) · [`airyBi`](airyBi.md) · [`airyBiPrime`](airyBiPrime.md) · [`airye`](airye.md) · [`cosIntegral`](../c-4/cosIntegral.md) · [`expIntegralEi`](../e-1/expIntegralEi.md) · [`fresnelC`](../f-1/fresnelC.md)
<!-- END GENERATED -->

Derivative of `Ai` (SciPy [`airy`](airy.md) prime column).

## Details

- The result is the slope of `Ai(x)` with respect to the real argument `x`. Its zeros locate extrema of `Ai`.

## Examples

### Basic Examples

```ts
airyAiPrime(0); // => -0.2588194037928068
```

## See Also

[`DAi`](../d-1/DAi.md) is the Mathcad alias.
