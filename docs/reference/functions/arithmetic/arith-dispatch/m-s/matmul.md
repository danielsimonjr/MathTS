# matmul

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/matrix-operations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/matrix-operations.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WASM (matrix multiplication). Availability depends on the input and runtime policy.

**Usage**

```ts
matmul(a: Float64Array, aRows: i32, aCols: i32, b: Float64Array, bCols: i32): Float64Array
```

**See Also:** [`outer`](outer.md) · [`transpose`](../t-v/transpose.md)
<!-- END GENERATED -->

Synchronous matrix multiplication of row-major `Float64Array` data.

## Details

- `matmul(a, aRows, aCols, b, bCols)` returns `A * B` as a row-major `Float64Array` of length `aRows * bCols`.
- The call is synchronous at every size; large products may use the initialized WASM SIMD kernel.
- Shape arguments must match the data lengths; mismatches throw.

## Examples

### Basic Examples

```ts
Array.from(matmul(new Float64Array([1, 2, 3, 4]), 2, 2, new Float64Array([1, 0, 0, 1]), 2)); // => [1, 2, 3, 4]
```

### Scope

```ts
Array.from(matmul(new Float64Array([1, 2]), 1, 2, new Float64Array([3, 4]), 1)); // => [11]
```

### Properties and Relations

```ts
matmul(new Float64Array([1, 2, 3, 4]), 2, 2, new Float64Array([1, 0, 0, 1]), 2).length; // => 4
```

## See Also

[`multiply`](multiply.md), [`dot`](../a-l/dot.md), [`transpose`](../t-v/transpose.md), and [`outer`](outer.md).
