# matrix_multiply_simd_ptr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/matrix.ts)

**Surfaces:** package root

**Usage**

```ts
matrix_multiply_simd_ptr(aPtr: usize, aRows: i32, aCols: i32, bPtr: usize, bCols: i32, cPtr: usize): void
```

**See Also:** [`matrix_add`](../m-1/matrix_add.md) · [`matrix_add_inplace`](../m-1/matrix_add_inplace.md) · [`matrix_add_scalar`](../m-1/matrix_add_scalar.md) · [`matrix_add_scalar_inplace`](../m-1/matrix_add_scalar_inplace.md) · [`matrix_axpy`](../m-1/matrix_axpy.md) · [`matrix_copy`](../m-1/matrix_copy.md) · [`matrix_diag`](../m-1/matrix_diag.md) · [`matrix_div_elementwise`](../m-1/matrix_div_elementwise.md)
<!-- END GENERATED -->

SIMD matrix product over raw linear memory (pointer ABI).

## Details

- `matrix_multiply_simd_ptr(aPtr, aRows, aCols, bPtr, bCols, cPtr)` computes `C = A * B` in the cache-friendly `i-k-j` order, with an `f64x2` inner loop that covers two columns per instruction.
- The three pointers name row-major `f64` blocks of `aRows*aCols`, `aCols*bCols` and `aRows*bCols` elements; the caller owns them and the kernel allocates nothing. Overlapping `c` with `a` or `b` traps with the range check.
- Allocate with the runtime pair of this package (`__pin` + `__new`), view through `wasm.memory.buffer`, and unpin when done.

## Examples

### Basic Examples

```ts
const aPtr = wasm.__pin(wasm.__new(32, 1));
const bPtr = wasm.__pin(wasm.__new(32, 1));
const cPtr = wasm.__pin(wasm.__new(32, 1));
new Float64Array(wasm.memory.buffer, aPtr, 4).set([1, 2, 3, 4]);
new Float64Array(wasm.memory.buffer, bPtr, 4).set([5, 6, 7, 8]);
new Float64Array(wasm.memory.buffer, cPtr, 4).fill(0);
matrix_multiply_simd_ptr(aPtr, 2, 2, bPtr, 2, cPtr);
Array.from(new Float64Array(wasm.memory.buffer, cPtr, 4)); // => [19, 22, 43, 50]
wasm.__unpin(aPtr);
wasm.__unpin(bPtr);
wasm.__unpin(cPtr);
```

## See Also

[matrix_multiply](../m-1/matrix_multiply.md) is the managed-array form of the same product.
