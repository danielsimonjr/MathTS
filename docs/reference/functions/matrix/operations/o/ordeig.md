# ordeig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/schur-reorder.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/schur-reorder.ts)

**Surfaces:** functions export

**Usage**

```ts
ordeig(T: LinalgMatrixInput, BB?: LinalgMatrixInput): SchurEigenvalue[]
```

**See Also:** [`cdf2rdf`](../c-1/cdf2rdf.md) · [`ordqz`](ordqz.md) · [`ordschur`](ordschur.md) · [`rsf2csf`](../q-r/rsf2csf.md)
<!-- END GENERATED -->

Eigenvalues of a (quasi-)triangular matrix pair from the diagonal blocks.

## Details

- `ordeig(T, BB?)` reads the eigenvalues straight off the (quasi-)triangular blocks of `T` (and `BB` for the generalized problem), without an iteration; a 2 × 2 block contributes its complex pair and a generalized zero diagonal entry gives `Infinity` or `NaN` as the pair convention requires.
- Returns `{ re, im }` values in block order.

## Options

- None.

## Examples

### Basic Examples

```ts
ordeig([
  [2, 1],
  [0, 3],
])[0].re; // => 2
```

## See Also

[`ordschur`](ordschur.md) applies the reordering, and [`eigvals`](../e-f/eigvals.md) computes unstructured eigenvalues.
