# cosIntegral

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/lambert-integrals-airy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/lambert-integrals-airy.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cosIntegral(args_0: number): number
cosIntegral(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
cosIntegral(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`airy`](../a-1/airy.md) · [`airyAi`](../a-1/airyAi.md) · [`airyAiPrime`](../a-1/airyAiPrime.md) · [`airyBi`](../a-1/airyBi.md) · [`airyBiPrime`](../a-1/airyBiPrime.md) · [`airye`](../a-1/airye.md) · [`expIntegralEi`](../e-1/expIntegralEi.md) · [`fresnelC`](../f-1/fresnelC.md)
<!-- END GENERATED -->

Cosine integral `Ci(x)` (DLMF §6.2 convention).

## Details

- `x` — Positive real argument.

## Examples

### Basic Examples

```ts
cosIntegral(1); // => 0.33740392290096816
```

## See Also

[`sinIntegral`](../s-2/sinIntegral.md).
