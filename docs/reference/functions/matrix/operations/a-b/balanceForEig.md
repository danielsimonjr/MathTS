# balanceForEig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/eigen/eig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/eigen/eig.ts)

**Surfaces:** package root

**Usage**

```ts
balanceForEig(a: number[][]): EigBalance
```

**See Also:** [`eig`](../e/eig.md) · [`eigvals`](../e/eigvals.md) · [`powerIteration`](../p-2/powerIteration.md)
<!-- END GENERATED -->

Balance a square matrix before its eigendecomposition (EISPACK `balanc`).

## Details

- Returns `{ perm, low, high, scale }`. The balanced matrix `B[i][j] = A[perm[i]][perm[j]] * scale[j] / scale[i]` is similar to `A`, so it keeps the eigenvalues.
- Step 1 permutes: a row with no off-diagonal entry moves to the bottom and a column with no off-diagonal entry moves to the top, which leaves a block upper-triangular matrix; rows and columns `low..high` are the active block and each other diagonal entry is one eigenvalue.
- Step 2 scales: each row and column pair of the active block is scaled by an exact power of 2 until the off-diagonal sums agree within a factor of 2; each scale stays inside `2^±200`.
- A diagonal-heavy input keeps the identity permutation and the scale of `1` everywhere:

## Examples

### Basic Examples

```ts
const b = balanceForEig([
  [4, 3],
  [8, 9],
]);
b.perm; // => [0, 1]
b.low; // => 0
b.scale; // => [0.5, 1]
```

## See Also

[`eig`](../e/eig.md), [`powerIteration`](../p-2/powerIteration.md).
