# logIntegral

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/lambert-integrals-airy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/lambert-integrals-airy.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
logIntegral(args_0: number): number
logIntegral(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
logIntegral(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`airy`](../a-1/airy.md) · [`airyAi`](../a-1/airyAi.md) · [`airyAiPrime`](../a-1/airyAiPrime.md) · [`airyBi`](../a-1/airyBi.md) · [`airyBiPrime`](../a-1/airyBiPrime.md) · [`airye`](../a-1/airye.md) · [`cosIntegral`](../c-4/cosIntegral.md) · [`expIntegralEi`](../e-1/expIntegralEi.md)
<!-- END GENERATED -->

Offset logarithmic integral `li(x)` as the Cauchy principal value.

## Details

- `x` — Real argument; the singular at 1 carries the principal value.

## Examples

### Basic Examples

```ts
logIntegral(1); // => -Infinity
```

## See Also

[`expIntegralEi`](../e-1/expIntegralEi.md) relates by substitution.
