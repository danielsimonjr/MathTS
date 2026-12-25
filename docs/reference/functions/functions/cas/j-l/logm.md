# logm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
logm(A: readonly (readonly number[])[]): number[][]
logm(A: DenseMatrix): DenseMatrix
logm(A: SymMatrixInput): string[][]
logm(A: readonly (readonly number[])[] | DenseMatrix | SymMatrixInput): number[][] | DenseMatrix | string[][]
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](jordan.md) · [`lu`](lu.md) · [`symChol`](../s-2/symChol.md) · [`symColspace`](../s-2/symColspace.md) · [`symCond`](../s-2/symCond.md) · [`symCtranspose`](../s-2/symCtranspose.md)
<!-- END GENERATED -->

The matrix logarithm (unified name).

## Details

- `logm(A)` computes the matrix logarithm of the numeric or symbolic square matrix: `number[][]` or `DenseMatrix` for numeric input, exact `string[][]` for symbolic input.

## Examples

### Basic Examples

```ts
logm([
  [4, 0],
  [0, 16],
]); // => [[1.386294361119891, 0], [0, 2.7725887222397807]]
```

## See Also

[`symLogm`](../s-2/symLogm.md), [`symExpm`](../s-2/symExpm.md), [`jordan`](jordan.md).
