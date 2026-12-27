# aiZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/airy-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/airy-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
aiZeros(nt: number): AiZeros
```

**See Also:** [`AiryAiZero`](AiryAiZero.md) · [`AiryBiZero`](AiryBiZero.md) · [`biZeros`](../b/biZeros.md)
<!-- END GENERATED -->

First `nt` zeros of the Airy function `Ai` and of its derivative, with crossed values.

## Details

- Returns `{ a, ap, ai, aip }`: `a` the first `nt` zeros of `Ai` (nearest to 0 first), `ap` the first `nt` zeros of `Ai'`, `ai[i]` the value of `Ai` at the zero `ap[i]` of `Ai'`, and `aip[i]` the value of `Ai'` at the zero `a[i]`.
- This is the SciPy `ai_zeros(nt)` tuple `(a, ap, ai, aip)` expressed as an object.
- `nt` must be an integer from 1 to one million; anything else throws.

## Examples

### Basic Examples

```ts
aiZeros(2).a; // => [-2.338107410459767, -4.08794944413097]
aiZeros(2).ap[0]; // => -1.018792971647471
aiZeros(2).ai[0]; // => 0.5356566560156999
aiZeros(2).aip[0]; // => 0.7012108227206914
```

## See Also

[`AiryAiZero`](AiryAiZero.md), [`biZeros`](../b/biZeros.md).
