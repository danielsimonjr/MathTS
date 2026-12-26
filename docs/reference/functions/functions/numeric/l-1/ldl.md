# ldl

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/structured-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/structured-solvers.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ldl(AInput: NativeMatrixInput<number[][]>, options?: { upper?: false }): LDLResult
ldl(AInput: NativeMatrixInput<number[][]>, options: { upper: true }): LDLUpperResult
ldl(AInput: NativeMatrixInput<number[][]>, options?: LDLOptions): LDLResult | LDLUpperResult
ldl(AInput: NativeMatrixInput<number[][]>, options?: LDLOptions): LDLResult | LDLUpperResult
```

**See Also:** [`solveBanded`](../s-2/solveBanded.md) · [`thomasSolve`](../t-w/thomasSolve.md) · [`toeplitzSolve`](../t-w/toeplitzSolve.md)
<!-- END GENERATED -->

LDL^T decomposition of a symmetric matrix.

## Details

- `ldl(A)` factors the square symmetric `A` as `P L D L^T P^T` and returns `{ L, D, perm }` — unit lower triangular `L`, block-diagonal `D` (here scalar diagonal), and the permutation.
- The factorization never takes square roots, so it suits integer or unit-bearing symmetric data.
- A singular `A` still factors, with a zero block in `D`.

## Examples

### Basic Examples

```ts
ldl([
  [4, 1],
  [1, 3],
]);
// => { L: [[1, 0], [0.25, 1]], D: [[4, 0], [0, 2.75]], perm: [0, 1] }
```

## See Also

[`cholesky`](../../../matrix/bridge/c/cholesky.md) of the matrix package is the positive-definite square-root variant, and [`lu`](../../cas/j-l/lu.md) carries the general pivots.
