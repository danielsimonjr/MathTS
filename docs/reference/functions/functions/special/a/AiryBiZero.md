# AiryBiZero

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/airy-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/airy-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
AiryBiZero(k: number, x0?: number): number
```

**See Also:** [`AiryAiZero`](AiryAiZero.md) · [`aiZeros`](aiZeros.md) · [`biZeros`](../b/biZeros.md)
<!-- END GENERATED -->

The `k`-th real zero of the Airy function `Bi`, or the `k`-th real zero below `x0`.

## Details

- Index from 1: `AiryBiZero(1)` is about `-1.1737`; `Bi` also has complex zeros, which these calls do not return.
- With the second argument `x0` the count restarts below that bound, the two-argument form of Mathematica `AiryBiZero[k, x0]`.
- Uses the same asymptotic start and Newton refinement as the `Bi` zero of `aiZeros`.

## Examples

### Basic Examples

```ts
AiryBiZero(1); // => -1.173713222709128
AiryBiZero(2); // => -3.271093302836353
```

## See Also

[`AiryAiZero`](AiryAiZero.md), [`biZeros`](../b/biZeros.md).
