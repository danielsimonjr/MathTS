# condest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/triangular/condest.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/triangular/condest.ts)

**Surfaces:** package root

**Usage**

```ts
condest(input: DenseMatrix | SparseMatrix, p?: number): number
```

<!-- END GENERATED -->

Estimate the 1-norm condition number of a square matrix.

## Details

- Hager/Higham power-iteration estimate of `‖A‖₁ · ‖A⁻¹‖₁`. It applies `A⁻¹` and `A⁻ᵀ` through the LU factors of `lu`, never forms `A⁻¹`, and usually returns a close lower bound — not the exact value that a full SVD condition number gives.
- `p` must be `1` (the default); any other norm order throws, because only the 1-norm estimator is implemented.
- A non-square input throws a square-matrix error; a singular input returns `Infinity`.
- The input is scaled into a safe exponent window before the Householder and back-substitution steps, so the estimate covers very small and very large magnitudes.

## Examples

### Basic Examples

```ts
condest(
  parallelMatrix([
    [1, 0],
    [0, 1],
  ])
); // => 1
condest(
  parallelMatrix([
    [4, 0],
    [0, 2],
  ])
); // => 2
(() => {
  try {
    condest(
      parallelMatrix([
        [1, 2],
        [3, 4],
        [5, 6],
      ])
    );
    return 'ok';
  } catch (e) {
    return /square/.test(e.message);
  }
})(); // => true
```

## See Also

[`luSolve`](../l/luSolve.md), [`eig`](../e/eig.md).
