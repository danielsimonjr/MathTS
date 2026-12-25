# colspace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
colspace(A: readonly (readonly number[])[] | DenseMatrix): number[][]
colspace(A: SymMatrixInput): string[][]
colspace(A: readonly (readonly number[])[] | DenseMatrix | SymMatrixInput): number[][] | string[][]
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symChol`](../s-2/symChol.md) · [`symColspace`](../s-2/symColspace.md) · [`symCond`](../s-2/symCond.md) · [`symCtranspose`](../s-2/symCtranspose.md)
<!-- END GENERATED -->

A basis of the column space (unified name).

## Details

- `colspace(A)` extracts an exact basis of the column space of the numeric or symbolic matrix `A`; the numeric entries give numbers, the symbolic ones exact texts.

## Examples

### Basic Examples

```ts
colspace([
  [1, 2],
  [2, 4],
]); // => [[1], [2]]
```

## See Also

[`symColspace`](../s-2/symColspace.md), [`symRank`](../s-3/symRank.md), [`symRref`](../s-3/symRref.md).
