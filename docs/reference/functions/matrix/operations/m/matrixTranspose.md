# matrixTranspose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/stack-transpose.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/stack-transpose.ts)

**Surfaces:** package root

**Usage**

```ts
matrixTranspose(a: StackInput): unknown[]
```

<!-- END GENERATED -->

The transpose of the last two axes of a matrix or of a stack of matrices.

## Details

- `matrixTranspose(a)` exchanges the last two axes of the input, the NumPy `matrix_transpose` convention: a `(..., m, n)` shape comes back `(..., n, m)`.
- The entries keep their types: numbers, strings, BigIntegers and any other values pass through the swap untouched.
- The input is a nested array, or an object with a `toArray` method. A square `Float64Array` input is not accepted here; take the nested array first.
- A non-array input throws a `TypeError`; fewer than two axes, a ragged shape or a non-rectangular array throws a `RangeError`.

## Examples

### Basic Examples

```ts
matrixTranspose([
  [1, 2],
  [3, 4],
]); // => [[1, 3], [2, 4]]
matrixTranspose([
  [
    [1, 2],
    [3, 4],
  ],
  [
    [5, 6],
    [7, 8],
  ],
]); // => [[[1, 3], [2, 4]], [[5, 7], [6, 8]]]
```

## See Also

[`transposeNestedArray`](../t-u/transposeNestedArray.md) transposes a plain 2-D number array.
