# isPackedMatrixDescriptor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/as-packed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/as-packed.ts)

**Surfaces:** package root

**Usage**

```ts
isPackedMatrixDescriptor(value: unknown): value is PackedMatrixDescriptor
```

**See Also:** [`decompositionInputToDenseMatrix`](../d/decompositionInputToDenseMatrix.md) · [`decompositionInputToNestedArray`](../d/decompositionInputToNestedArray.md) · [`nestedMatrixShape`](../n-o/nestedMatrixShape.md)
<!-- END GENERATED -->

Type guard for the explicit `{ data, rows, cols }` row-major matrix descriptor.

## Details

- `true` only when `data` is a `Float64Array` of exactly `rows * cols` non-negative integer dimensions.
- A shape object of an LU result (`L`, `U`, `p` keys present) is rejected, so a factor record is never read as a packed matrix.
- The descriptor is one accepted input of every matrix-package dense decomposition reader.

## Examples

### Basic Examples

```ts
isPackedMatrixDescriptor({ data: Float64Array.of(1, 2, 3, 4), rows: 2, cols: 2 }); // => true
isPackedMatrixDescriptor({ data: Float64Array.of(1, 2), rows: 2, cols: 2 }); // => false
isPackedMatrixDescriptor({ data: Float64Array.of(1, 2, 3, 4), rows: 2, cols: 2, L: 1 }); // => false
isPackedMatrixDescriptor([1, 2]); // => false
```

## See Also

[`decompositionInputToDenseMatrix`](../d/decompositionInputToDenseMatrix.md), [`decompositionInputToNestedArray`](../d/decompositionInputToNestedArray.md), [`isNativeMatrix`](../../types/a-t/isNativeMatrix.md).
