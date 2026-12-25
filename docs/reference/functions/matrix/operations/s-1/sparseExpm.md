# sparseExpm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-direct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-direct.ts)

**Surfaces:** functions export

**Usage**

```ts
sparseExpm(A: SparseMatrixInput): SparseMatrix
```

**See Also:** [`factorized`](../f-h/factorized.md) · [`sparseInv`](../s-2/sparseInv.md) · [`sparseMatrixPower`](../s-2/sparseMatrixPower.md) · [`spilu`](../s-2/spilu.md) · [`splu`](../s-2/splu.md) · [`spnorm`](../s-2/spnorm.md) · [`spsolve`](../s-2/spsolve.md) · [`spsolveTriangular`](../s-2/spsolveTriangular.md)
<!-- END GENERATED -->

Sparse matrix exponential by Padé scaling-and-squaring.

## Details

- `sparseExpm(A)` computes the exponential of a square sparse matrix with the order-13 Padé approximant, scaling-and-squaring driven by the 1-norm, and a sparse LU for the Padé denominator; the result is a `SparseMatrix`.
- A zero matrix returns the identity and a `NaN` or non-finite norm throws.

## Options

- None.

## Examples

### Basic Examples

```ts
const E = sparseExpm([
  [0, 0],
  [0, 0],
]);
typeof E; // => 'object'
```

## See Also

[`expmMultiply`](../e-f/expmMultiply.md) applies [`exp(A)`](../../../arithmetic/arith-dispatch/a-l/exp.md) without forming it, and `expm` in the bridge category is the dense entry.
