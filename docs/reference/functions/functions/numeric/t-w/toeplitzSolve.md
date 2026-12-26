# toeplitzSolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/structured-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/structured-solvers.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
toeplitzSolve(c: number[], r: number[], b: number[]): number[]
toeplitzSolve(c: VectorMatrix, r: ScientificVector, b: ScientificVector): OutputMatrix
toeplitzSolve(c: ScientificVector, r: VectorMatrix, b: ScientificVector): OutputMatrix
toeplitzSolve(c: ScientificVector, r: ScientificVector, b: VectorMatrix): OutputMatrix
toeplitzSolve(c: ScientificVector, r: ScientificVector, b: ScientificVector): number[] | OutputMatrix
```

**See Also:** [`ldl`](../l-1/ldl.md) · [`solveBanded`](../s-2/solveBanded.md) · [`thomasSolve`](thomasSolve.md)
<!-- END GENERATED -->

Levinson-Durbin Toeplitz solve.

## Details

- `toeplitzSolve(c, r, b)` solves `T x = b` for the Toeplitz matrix whose first column is `c` and first row `r` — `c[0]` and `r[0]` must agree — by the Levinson-Durbin recursion in O(n^2); a breakdown (zero pivot) is an error.

## Examples

### Basic Examples

A symmetric system:

```ts
toeplitzSolve([-1, 4], [-1, 4], [1, 0]); // => [0.06666666666666665, 0.26666666666666666]
```

## See Also

[`thomasSolve`](thomasSolve.md) covers the tridiagonal band, and [`circulant`](../c-1/circulant.md) shares the displacement structure.
