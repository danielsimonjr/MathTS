# decompositionInputToNestedArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/as-packed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/as-packed.ts)

**Surfaces:** package root

**Usage**

```ts
decompositionInputToNestedArray(input: DecompositionMatrixInput): number[][]
```

**See Also:** [`decompositionInputToDenseMatrix`](decompositionInputToDenseMatrix.md) · [`isPackedMatrixDescriptor`](../i-j/isPackedMatrixDescriptor.md) · [`nestedMatrixShape`](../n-o/nestedMatrixShape.md)
<!-- END GENERATED -->

Convert one accepted decomposition input to a nested `number[][]`.

## Details

- `decompositionInputToNestedArray(input)` gives the SVD and the mathjs-style solvers a plain nested copy, from the same accepted set as [`decompositionInputToDenseMatrix`](decompositionInputToDenseMatrix.md): a `DenseMatrix`, a `SparseMatrix`, a boxed matrix, a nested array, a square `Float64Array` or a `{ data, rows, cols }` descriptor.
- Entries follow the implicit to-number rule of mathjs: a numeric string, a boolean, `null` and `undefined` convert; a `BigNumber`, `Fraction` or `Complex` entry keeps its type in mathjs and throws here.
- The shape checks run before the conversion: a 1-D array, a jagged array or an array whose entries are themselves arrays (a tensor) throws the error every decomposition reader raises, with the size of the input in the message.

## Examples

### Basic Examples

```ts
decompositionInputToNestedArray([
  [1, 2],
  [3, '4'],
]); // => [[1, 2], [3, 4]]
```

## See Also

[`decompositionInputToDenseMatrix`](decompositionInputToDenseMatrix.md) is the `DenseMatrix` reader, and [`nestedMatrixShape`](../n-o/nestedMatrixShape.md) reads only the shape.
