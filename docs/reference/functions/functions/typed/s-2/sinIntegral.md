# sinIntegral

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/lambert-integrals-airy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/lambert-integrals-airy.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sinIntegral(args_0: number): number
sinIntegral(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
sinIntegral(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`airy`](../a-1/airy.md) · [`airyAi`](../a-1/airyAi.md) · [`airyAiPrime`](../a-1/airyAiPrime.md) · [`airyBi`](../a-1/airyBi.md) · [`airyBiPrime`](../a-1/airyBiPrime.md) · [`airye`](../a-1/airye.md) · [`cosIntegral`](../c-4/cosIntegral.md) · [`expIntegralEi`](../e-1/expIntegralEi.md)
<!-- END GENERATED -->

Sine integral `Si(x) = integral of sin(t)/t from 0 to x`.

## Details

- `x` — Real argument.

## Examples

### Basic Examples

```ts
sinIntegral(0); // => 0
```

## See Also

[[`ssinint`](ssinint.md)](ssinint.md) shifts by `pi/2`.
