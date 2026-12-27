# rationalNullspace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/rational-nullspace.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/rational-nullspace.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rationalNullspace(matrix: ReadonlyArray<ReadonlyArray<number | bigint | Fraction>>, options?: RationalNullspaceOptions): RationalNullspaceResult
```

<!-- END GENERATED -->

Exact rational nullspace of an integer or rational matrix.

## Details

- `rationalNullspace(A)` computes the nullspace of the matrix exactly over the rationals (exact fraction arithmetic — no pivoting round-off), returning `{ basis, rank }` with the basis vectors as `Fraction` arrays and the matrix rank.
- Singular integer matrices are its natural input; a full-rank matrix gets an empty basis.

## Examples

### Basic Examples

The rank-1 matrix's one-dimensional nullspace:

```ts
const r = rationalNullspace([
  [1, 2],
  [2, 4],
]);
r.basis[0].map(Number); // => [2, -1]
r.rank; // => 1
```

## See Also

The matrix package's [`nullspace`](../../typed/n-2/nullspace.md) runs in floats, and `Fraction` of the core carries the exact type these vectors use.
