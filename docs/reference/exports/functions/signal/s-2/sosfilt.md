# sosfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filters/iir-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filters/iir-design.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sosfilt(sos: readonly (readonly number[])[], x: Vec): number[]
sosfilt(sos: NativeMatrixInput<readonly (readonly number[])[]>, x: VectorMatrix): OutputMatrix
sosfilt(sos: VectorMatrix, x: Vec): OutputMatrix
sosfilt(sos: NativeMatrixInput<readonly (readonly number[])[]>, x: Vec | VectorMatrix): number[] | OutputMatrix
```

**See Also:** [`bilinear`](../b-1/bilinear.md) · [`buttord`](../b-2/buttord.md) · [`cheb1ap`](../c-1/cheb1ap.md) · [`cheb1ord`](../c-1/cheb1ord.md) · [`cheb2ap`](../c-1/cheb2ap.md) · [`cheb2ord`](../c-1/cheb2ord.md) · [`cheby1`](../c-1/cheby1.md) · [`cheby2`](../c-1/cheby2.md)
<!-- END GENERATED -->

Filter with cascaded second-order sections.

## Details

- `sosfilt(sos, x)` applies each section `[b0, b1, b2, a0, a1, a2]` of the matrix in direct-form II transposed, matching `scipy.signal.sosfilt`.
- Vectors, matrices and N-D arrays filter along their last axis; typed arrays of the sections count as matrices.

## Examples

### Basic Examples

With one pole at 0.5 the response to a unit impulse halves at each step.

```ts
const section = [[1, 0, 0, 1, -0.5, 0]];
sosfilt(section, [1, 0, 0, 0]); // => [1, 0.5, 0.25, 0.125]
```

## See Also

[`zpk2sos`](../z/zpk2sos.md) builds the sections and [`sosfiltZi`](sosfiltZi.md) their initial state.
