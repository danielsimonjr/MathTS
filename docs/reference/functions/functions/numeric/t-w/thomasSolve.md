# thomasSolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/structured-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/structured-solvers.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
thomasSolve(sub: number[], diag: number[], sup: number[], d: number[]): number[]
thomasSolve(sub: VectorMatrix, diag: ScientificVector, sup: ScientificVector, d: ScientificVector): OutputMatrix
thomasSolve(sub: ScientificVector, diag: VectorMatrix, sup: ScientificVector, d: ScientificVector): OutputMatrix
thomasSolve(sub: ScientificVector, diag: ScientificVector, sup: VectorMatrix, d: ScientificVector): OutputMatrix
thomasSolve(sub: ScientificVector, diag: ScientificVector, sup: ScientificVector, d: VectorMatrix): OutputMatrix
thomasSolve(sub: ScientificVector, diag: ScientificVector, sup: ScientificVector, d: ScientificVector): number[] | OutputMatrix
```

**See Also:** [`ldl`](../l-1/ldl.md) · [`solveBanded`](../s-2/solveBanded.md) · [`toeplitzSolve`](toeplitzSolve.md)
<!-- END GENERATED -->

Thomas tridiagonal solve.

## Details

- `thomasSolve(sub, diag, sup, b)` solves the tridiagonal system without pivoting in O(n); a zero pivot stops the method with an error, and `solveBanded` is the pivoting fallback.

## Examples

### Basic Examples

```ts
thomasSolve([-1, -1], [2, 2, 2], [-1, -1], [1, 0, 1]); // => [0.9999999999999999, 0.9999999999999998, 0.9999999999999999]
```

## See Also

[`solveBanded`](../s-2/solveBanded.md) pivots, and [`splder`](../s-2/splder.md)-style banded fits are built on the same elimination.
