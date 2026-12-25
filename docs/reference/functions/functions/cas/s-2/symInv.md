# symInv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
symInv(A: SymMatrixInput): string[][]
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symChol`](symChol.md) · [`symColspace`](symColspace.md) · [`symCond`](symCond.md)
<!-- END GENERATED -->

The exact inverse of a symbolic matrix.

## Details

- `symInv(A)` returns the exact inverse of the square matrix as `string[][]`.
- Throws a RangeError when the matrix is non-square or symbolically singular.

## Examples

### Basic Examples

```ts
symInv([
  [2, 0],
  [0, 4],
]); // => [['1/2', '0'], ['0', '1/4']]
```

## See Also

[`symDet`](symDet.md), [`adjoint`](../a-1/adjoint.md), [`symPinv`](../s-3/symPinv.md).
