# lu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
lu(A: readonly (readonly number[])[] | DenseMatrix): ReturnType<typeof matrixLu>
lu(A: SymMatrixInput): SymbolicLuResult
lu(A: readonly (readonly number[])[] | DenseMatrix | SymMatrixInput): ReturnType<typeof matrixLu> | SymbolicLuResult
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](jordan.md) · [`logm`](logm.md) · [`symChol`](../s-2/symChol.md) · [`symColspace`](../s-2/symColspace.md) · [`symCond`](../s-2/symCond.md) · [`symCtranspose`](../s-2/symCtranspose.md)
<!-- END GENERATED -->

The LU factorization (unified name).

## Details

- `lu(A)` factors the numeric or symbolic square matrix; the numeric path returns `L`, `U` and `P` as matrices, and the symbolic path the exact texts.

## Examples

### Basic Examples

```ts
lu([
  [2, 1],
  [4, 3],
]).U.data; // => [4, 3, 0, -0.5]
```

## See Also

[`symLu`](../s-2/symLu.md), [`symChol`](../s-2/symChol.md), [`symQr`](../s-3/symQr.md).
