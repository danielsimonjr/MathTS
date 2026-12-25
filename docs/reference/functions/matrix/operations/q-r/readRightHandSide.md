# readRightHandSide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/right-hand-side.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/right-hand-side.ts)

**Surfaces:** package root

**Usage**

```ts
readRightHandSide(name: string, b: unknown, m: number): RightHandSide
```

<!-- END GENERATED -->

Read the right-hand side `b` of a linear solve in one rule.

## Details

- `readRightHandSide(name, b, m)` returns `{ kind, rows/values, cols }` for the shapes every matrix-package solver accepts: a vector (a 1-D array or a numeric typed array), a nested matrix, a `DenseMatrix`, a matrix-package `SparseMatrix` (densified through [`densifyForSolver`](../d/densifyForSolver.md)), or an object with a `toArray` method.
- A `DenseMatrix` counts as a 1-D row-vector when it holds one row and `A` does not, so a narrow right-hand side still reads as a vector.
- Entries follow the implicit to-number rule of [`implicitNumber`](../i-j/implicitNumber.md), except a `BigNumber`, `Fraction` or `Complex` entry, which keeps its type and sets `typedEntry`.
- The solver name `name` appears in the error of a rejected shape; the caller checks the length against the row count `m` of `A`.

## Examples

### Basic Examples

```ts
readRightHandSide('linsolve', [1, 2, 3], 3).values; // => [1, 2, 3]
readRightHandSide(
  'linsolve',
  [
    [1, 2],
    [3, 4],
  ],
  2
).kind; // => 'matrix'
readRightHandSide(
  'linsolve',
  [
    [1, 2],
    [3, 4],
  ],
  2
).cols; // => 2
```

## See Also

[`luSolve`](../l/luSolve.md) is one solve that pairs this reader with the LU factors.
