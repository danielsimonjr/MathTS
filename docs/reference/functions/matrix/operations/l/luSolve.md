# luSolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/triangular/lu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/triangular/lu.ts)

**Surfaces:** package root

**Usage**

```ts
luSolve(fac: LUResult, b: ArrayLike<number>): number[]
```

<!-- END GENERATED -->

Solve `A x = b` from the LU factors of `lu`.

## Details

- The factors carry the row permutation `P` (`P · A = L · U`), so the solve is forward substitution `L y = P b` and back substitution `U x = y`, both `O(n²)`.
- `b` must have one entry per factor row; a shorter or longer right-hand side throws with both lengths named.
- `b` accepts any `ArrayLike<number>`, including a `Float64Array`.

## Examples

### Basic Examples

```ts
(() => {
  const f = lu(
    parallelMatrix([
      [2, 0],
      [0, 3],
    ])
  );
  return luSolve(f, [6, 6]);
})(); // => [3, 2]
```

## See Also

[`chol`](../c-1/chol.md), [`condest`](../c-2/condest.md), [`mpower`](../m/mpower.md).
