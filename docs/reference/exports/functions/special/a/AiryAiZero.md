# AiryAiZero

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/airy-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/airy-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
AiryAiZero(k: number, x0?: number): number
```

**See Also:** [`AiryBiZero`](AiryBiZero.md) · [`aiZeros`](aiZeros.md) · [`biZeros`](../b/biZeros.md)
<!-- END GENERATED -->

The `k`-th zero of the Airy function `Ai`, or the `k`-th zero below `x0`.

## Details

- Index from 1: `AiryAiZero(1)` is the zero nearest to 0, about `-2.3381`; the zeros are all negative.
- With the second argument `x0` the count restarts below that bound - `AiryAiZero(k, x0)` is the `k`-th zero of `Ai` strictly lower than `x0`, the two-argument form of Mathematica `AiryAiZero[k, x0]`.
- The value starts from the DLMF 9.9.6 asymptotic expansion and is refined by Newton steps on `Ai` for `k < 40`; from `k = 40` on the expansion itself is accurate to about one ulp.

## Examples

### Basic Examples

```ts
AiryAiZero(1); // => -2.338107410459767
AiryAiZero(2); // => -4.08794944413097
AiryAiZero(1, -3); // => -4.08794944413097
```

## See Also

[`AiryBiZero`](AiryBiZero.md), [`aiZeros`](aiZeros.md).
