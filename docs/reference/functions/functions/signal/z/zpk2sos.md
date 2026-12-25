# zpk2sos

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-design.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
zpk2sos(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number): number[][]
zpk2sos(z: VectorMatrix, p: readonly ComplexRootInput[] | VectorMatrix, k: number): OutputMatrix
zpk2sos(z: readonly ComplexRootInput[], p: VectorMatrix, k: number): OutputMatrix
zpk2sos(z: readonly ComplexRootInput[] | VectorMatrix, p: readonly ComplexRootInput[] | VectorMatrix, k: number): number[][] | OutputMatrix
```

**See Also:** [`bilinear`](../b-1/bilinear.md) · [`buttord`](../b-2/buttord.md) · [`cheb1ap`](../c-1/cheb1ap.md) · [`cheb1ord`](../c-1/cheb1ord.md) · [`cheb2ap`](../c-1/cheb2ap.md) · [`cheb2ord`](../c-1/cheb2ord.md) · [`cheby1`](../c-1/cheby1.md) · [`cheby2`](../c-1/cheby2.md)
<!-- END GENERATED -->

Second-order sections of a zero-pole-gain filter.

## Details

- `zpk2sos(z, p, k)` pairs the zeros and poles by nearest neighbors and returns the second-order-section matrix `[[b0, b1, b2, a0, a1, a2], ...]`, matching `scipy.signal.zpk2sos`.
- Every section carries a normalized `a0` of 1.

## Examples

### Basic Examples

```ts
const s = zpk2sos([1], [-0.5, -0.6], 1);
s.length; // => 1
s[0].length; // => 6
```

## See Also

[`sosfilt`](../s-2/sosfilt.md) applies the sections, and [`sosfiltZi`](../s-2/sosfiltZi.md) gives their steady state.
