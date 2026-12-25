# expIntegralEi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/lambert-integrals-airy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/lambert-integrals-airy.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
expIntegralEi(args_0: number): number
expIntegralEi(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
expIntegralEi(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`airy`](../a-1/airy.md) · [`airyAi`](../a-1/airyAi.md) · [`airyAiPrime`](../a-1/airyAiPrime.md) · [`airyBi`](../a-1/airyBi.md) · [`airyBiPrime`](../a-1/airyBiPrime.md) · [`airye`](../a-1/airye.md) · [`cosIntegral`](../c-4/cosIntegral.md) · [`fresnelC`](../f-1/fresnelC.md)
<!-- END GENERATED -->

Exponential integral `Ei(x)`.

## Details

- `x` — Real argument (nonzero).

## Examples

### Basic Examples

```ts
expIntegralEi(0); // => -Infinity
```

## See Also

[`logIntegral`](../l-4/logIntegral.md).
