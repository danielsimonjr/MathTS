# solveBanded

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/structured-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/structured-solvers.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
solveBanded(l: number, u: number, a: number[][], b: number[]): number[]
solveBanded(l: number, u: number, a: NativeMatrixInput<number[][]>, b: VectorMatrix): OutputMatrix
solveBanded(l: number, u: number, a: VectorMatrix, b: number[]): OutputMatrix
solveBanded(l: number, u: number, a: NativeMatrixInput<number[][]>, b: ScientificVector): number[] | OutputMatrix
```

**See Also:** [`ldl`](../l-1/ldl.md) · [`thomasSolve`](../t-w/thomasSolve.md) · [`toeplitzSolve`](../t-w/toeplitzSolve.md)
<!-- END GENERATED -->

Banded Gaussian elimination with partial pivoting.

## Details

- `solveBanded(l, u, A, b)` solves `A x = b` touching only the `O(n (l + u))` entries inside the band; `A` passes as a full dense matrix but every entry outside the band is assumed zero.
- Partial pivoting keeps a zero or small pivot from stopping the solve; `thomasSolve` is the pivot-free tridiagonal shortcut.

## Examples

### Basic Examples

```ts
solveBanded(
  1,
  1,
  [
    [2, -1, 0],
    [-1, 2, -1],
    [0, -1, 2],
  ],
  [1, 0, 1]
); // => [1, 1, 1]
```

## See Also

[`thomasSolve`](../t-w/thomasSolve.md) is the tridiagonal special case, [`toeplitzSolve`](../t-w/toeplitzSolve.md) the Toeplitz one, and [`linsolve`](../../typed/l-3/linsolve.md) of the typed layer the dense general form.
