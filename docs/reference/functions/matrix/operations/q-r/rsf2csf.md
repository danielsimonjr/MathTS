# rsf2csf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/schur-reorder.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/schur-reorder.ts)

**Surfaces:** functions export

**Usage**

```ts
rsf2csf(U: LinalgMatrixInput, T?: LinalgMatrixInput): Rsf2CsfResult
```

**See Also:** [`cdf2rdf`](../c-1/cdf2rdf.md) · [`ordeig`](../n-o/ordeig.md) · [`ordqz`](../n-o/ordqz.md) · [`ordschur`](../n-o/ordschur.md)
<!-- END GENERATED -->

Convert a real Schur form to its complex Schur form.

## Details

- `rsf2csf(U, T?)` converts the real quasi-triangular Schur matrix `T` (and the orthogonal factor `U`) so the complex conjugate 2 × 2 blocks become plain complex diagonal entries; returns `{ U, UIm, T, TIm }` with the real and imaginary parts of the unitary factor and the upper triangular matrix.
- A single-matrix call reads `U = I`; both matrices must be square of one order.

## Options

- None.

## Examples

### Basic Examples

```ts
const r = rsf2csf(
  [
    [1, 0],
    [0, 1],
  ],
  [
    [1, 2],
    [0, 3],
  ]
);
r.T[0][0]; // => 1
```

## See Also

[`cdf2rdf`](../c-1/cdf2rdf.md) is the inverse conversion, and [`ordschur`](../n-o/ordschur.md) reorders the real form.
