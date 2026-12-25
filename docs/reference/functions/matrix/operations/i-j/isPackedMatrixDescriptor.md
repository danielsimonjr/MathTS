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

Test for a `{ data, rows, cols }` packed matrix descriptor.

## Details

- `isPackedMatrixDescriptor(value)` is the type guard for the packed descriptor that the decomposition inputs accept.
- A descriptor holds a `Float64Array` `data` with integer `rows` and `cols` such that `data.length = rows · cols`.
- The LUP result objects (whose keys include `L`, `U` or `p`, `P`) are rejected, so the solver result of an earlier decomposition is never read as a raw packed buffer.

## Examples

### Basic Examples

```ts
isPackedMatrixDescriptor({ data: new Float64Array(4), rows: 2, cols: 2 }); // => true
isPackedMatrixDescriptor({ L: new Float64Array(4), rows: 2, cols: 2 }); // => false
```

## See Also

[`decompositionInputToDenseMatrix`](../d/decompositionInputToDenseMatrix.md) is the reader this guard serves.
