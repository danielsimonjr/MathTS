# transpose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/matrix-operations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/matrix-operations.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
transpose(data: Float64Array, rows: i32, cols: i32): Float64Array
transpose<T>(data: readonly (readonly T[])[]): T[][]
transpose<T>(data: readonly T[]): T[]
transpose(data: unknown): unknown
```

**See Also:** [`matmul`](../m-s/matmul.md) · [`outer`](../m-s/outer.md)
<!-- END GENERATED -->

Transpose a matrix, nested array, or flat typed array.

## Details

- `transpose(data)` returns the transpose with the same storage class as the input.
- `transpose(data, rows, cols)` transposes a flat row-major `Float64Array` and returns a `Float64Array`.
- A typed array without `rows` and `cols` throws `TypeError`.

## Examples

### Basic Examples

```ts
transpose([
  [1, 2, 3],
  [4, 5, 6],
]); // => [[1, 4], [2, 5], [3, 6]]
```

### Scope

```ts
Array.from(transpose(new Float64Array([1, 2, 3, 4]), 2, 2)); // => [1, 3, 2, 4]
```

### Properties and Relations

```ts
transpose([
  [1, 2],
  [3, 4],
]); // => [[1, 3], [2, 4]]
```

## See Also

[`matmul`](../m-s/matmul.md), [`multiply`](../m-s/multiply.md), [`reshape`](../../../functions/factories/m-r/reshape.md), and [`ctranspose`](../../../functions/factories/a-c/ctranspose.md).
