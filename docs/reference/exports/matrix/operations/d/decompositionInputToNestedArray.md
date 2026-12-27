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

Convert any accepted decomposition input to a nested `number[][]`.

## Details

- The entry rule is mathjs's implicit to-number rule: numeric strings, booleans and holes convert, and a `BigNumber`, `Fraction` or `Complex` entry throws in this floating-point package.
- A jagged nested array throws a `TypeError` naming the first row with the wrong length, and an entry that is itself an array throws a `RangeError` (the tensor case).
- The `DenseMatrix` path copies through `toArray()`; the sparse path densifies under the solver element limit.

## Examples

### Basic Examples

```ts
decompositionInputToNestedArray([
  [2, 0],
  [0, 3],
]); // => [[2, 0], [0, 3]]
decompositionInputToNestedArray(Float64Array.of(2, 0, 0, 3)); // => [[2, 0], [0, 3]]
```

## See Also

[`nestedMatrixShape`](../n-o/nestedMatrixShape.md), [`decompositionInputToDenseMatrix`](decompositionInputToDenseMatrix.md), [`implicitNumber`](../i-j/implicitNumber.md).
