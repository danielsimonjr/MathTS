# adjoint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
adjoint(A: readonly (readonly number[])[] | DenseMatrix): number[][]
adjoint(A: SymMatrixInput): string[][]
adjoint(A: readonly (readonly number[])[] | DenseMatrix | SymMatrixInput): number[][] | string[][]
```

**See Also:** [`colspace`](../c-1/colspace.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symChol`](../s-2/symChol.md) · [`symColspace`](../s-2/symColspace.md) · [`symCond`](../s-2/symCond.md) · [`symCtranspose`](../s-2/symCtranspose.md)
<!-- END GENERATED -->

The adjugate matrix of a square matrix.

## Details

- `adjoint(A)` returns the adjugate (the transpose of the cofactor matrix) for a square numeric `number[][]`, `DenseMatrix` or symbolic matrix: `number[][]` for numeric input, `string[][]` for symbolic input.
- Symbolic callers that want the conjugate transpose use `symCtranspose`.

## Examples

### Basic Examples

```ts
adjoint([
  [1, 2],
  [3, 4],
]); // => [[4, -2], [-3, 1]]
```

## See Also

[`symCtranspose`](../s-2/symCtranspose.md), [`symTranspose`](../s-3/symTranspose.md), [`symInv`](../s-2/symInv.md).
