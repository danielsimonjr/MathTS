# symLu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
symLu(A: SymMatrixInput): SymbolicLuResult
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symChol`](symChol.md) · [`symColspace`](symColspace.md) · [`symCond`](symCond.md)
<!-- END GENERATED -->

The LU factorization of a symbolic matrix.

## Details

- `symLu(A)` returns `{ L, U, P }` with unit lower-triangular `L`, upper-triangular `U`, and the permutation matrix `P` satisfying `P*A = L*U`, all exact.

## Examples

### Basic Examples

```ts
symLu([
  [2, 1],
  [4, 3],
]).U; // => [['2', '1'], ['0', '1']]
```

## See Also

[`symChol`](symChol.md), [`symRref`](../s-3/symRref.md), [`lu`](../j-l/lu.md).
