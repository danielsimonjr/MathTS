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

The permutation-and-scaling balance of a matrix before its eigendecomposition.

## Details

- `balanceForEig(a)` returns `{ perm, low, high, scale }`: the balanced matrix `B[i][j] = a[perm[i]][perm[j]] · scale[j] / scale[i]` is similar to `A`, so it keeps `A`'s eigenvalues.
- The permutation moves a row with no nonzero off-diagonal entry to the bottom and such a column to the top, which peels isolated eigenvalues out of the active block `low..high` so a coupling entry cannot mix into the QR steps.
- The scaling multiplies each row and column of the active block by exact powers of 2 until its off-diagonal row and column sums agree within a factor of 2. Every scale stays in `[2^-200, 2^200]`, so a squared scaled entry stays finite.
- The input is a square nested array of finite numbers; this is the EISPACK `balanc` step (LAPACK `dgebal` job `B`) that [`eig`](../e/eig.md) runs first.

## Examples

### Basic Examples

```ts
balanceForEig([
  [0, 0, 1],
  [0, 0, 0],
  [1, 0, 0],
]).high; // => 1
balanceForEig([
  [0, 0, 1],
  [0, 0, 0],
  [1, 0, 0],
]).low; // => 0
balanceForEig([
  [0, 1],
  [1, 0],
]).perm; // => [0, 1]
```

## See Also

[`eig`](../e/eig.md) is the decomposition this step prepares.
