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

Convert any accepted decomposition input to a `DenseMatrix`.

## Details

- Accepts the decomposition reader's input union: `DenseMatrix`, `SparseMatrix`, boxed matrices with `toArray`, nested `number[][]`, a square `Float64Array`, or a `{ data, rows, cols }` descriptor.
- A `DenseMatrix` input is returned as it is (no copy); a `SparseMatrix` is densified under the solver element limit; a `Float64Array` or descriptor is rebuilt in one copy that never aliases the caller's storage.

## Examples

### Basic Examples

```ts
decompositionInputToDenseMatrix([
  [2, 0],
  [0, 3],
]).toArray(); // => [[2, 0], [0, 3]]
decompositionInputToDenseMatrix(Float64Array.of(2, 0, 0, 3)).toArray(); // => [[2, 0], [0, 3]]
decompositionInputToDenseMatrix({ data: Float64Array.of(2, 0, 0, 3), rows: 2, cols: 2 }).toArray(); // => [[2, 0], [0, 3]]
```

## See Also

[`decompositionInputToNestedArray`](decompositionInputToNestedArray.md), [`densifyForSolver`](densifyForSolver.md), [`isPackedMatrixDescriptor`](../i-j/isPackedMatrixDescriptor.md).
