# decompositionInputToDenseMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/as-packed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/as-packed.ts)

**Surfaces:** package root

**Usage**

```ts
decompositionInputToDenseMatrix(input: DecompositionMatrixInput): DenseMatrix
```

**See Also:** [`decompositionInputToNestedArray`](decompositionInputToNestedArray.md) · [`isPackedMatrixDescriptor`](../i-j/isPackedMatrixDescriptor.md) · [`nestedMatrixShape`](../n-o/nestedMatrixShape.md)
<!-- END GENERATED -->

Convert one accepted decomposition input to a `DenseMatrix`.

## Details

- `decompositionInputToDenseMatrix(input)` accepts every matrix shape the dense decompositions take: a `DenseMatrix`, a `SparseMatrix`, a boxed matrix, a nested `number[][]`, a square `Float64Array` or a `{ data, rows, cols }` descriptor.
- A `DenseMatrix` passes through unchanged. A `SparseMatrix` is densified with [`densifyForSolver`](densifyForSolver.md) and its element limit. A packed descriptor copies its buffer.
- A nested array takes the entry rule of mathjs: a numeric string, a boolean, `null` and `undefined` convert to numbers, and a `BigNumber`, `Fraction` or `Complex` entry refuses here (this package computes in floating point).
- [The one conversion each](decompositionInputToNestedArray.md) shares the shape checks, so a jagged or higher-rank array throws the same error in every reader.

## Examples

### Basic Examples

```ts
decompositionInputToDenseMatrix([
  [1, 2],
  [3, 4],
]).get(1, 0); // => 3
decompositionInputToDenseMatrix(new Float64Array([1, 2, 3, 4])).get(0, 1); // => 2
```

## See Also

[`decompositionInputToNestedArray`](decompositionInputToNestedArray.md) is the corresponding nested-array reader, and [`isPackedMatrixDescriptor`](../i-j/isPackedMatrixDescriptor.md) tests the descriptor shape.
