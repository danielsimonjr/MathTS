# biZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/airy-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/airy-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
biZeros(nt: number): BiZeros
```

**See Also:** [`AiryAiZero`](../a/AiryAiZero.md) · [`AiryBiZero`](../a/AiryBiZero.md) · [`aiZeros`](../a/aiZeros.md)
<!-- END GENERATED -->

First `nt` real zeros of the Airy function `Bi` and of its derivative, with crossed values.

## Details

- Returns `{ b, bp, bi, bip }`: `b` the first `nt` real zeros of `Bi`, `bp` the zeros of `Bi'`, `bi[i]` the value of `Bi` at `bp[i]`, and `bip[i]` the value of `Bi'` at `b[i]`.
- This is the SciPy `bi_zeros(nt)` tuple `(b, bp, bi, bip)` expressed as an object. `Bi` has complex zeros too; the result holds only the real ones.
- `nt` must be an integer from 1 to one million.

## Examples

### Basic Examples

```ts
biZeros(2).b[0]; // => -1.173713222709128
biZeros(2).bp[1]; // => -4.073155089071828
biZeros(2).bi[1]; // => 0.39652283609446465
biZeros(2).bip[1]; // => -0.7603101414928011
```

## See Also

[`AiryBiZero`](../a/AiryBiZero.md), [`aiZeros`](../a/aiZeros.md).
