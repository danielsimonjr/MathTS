# csr_matvec_ptr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/spmv.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/spmv.ts)

**Surfaces:** package root

**Usage**

```ts
csr_matvec_ptr(valPtr: usize, colPtr: usize, rowPtr: usize, xPtr: usize, yPtr: usize, rows: i32): void
```

**See Also:** [`csr_eigenvector_centrality_ptr`](csr_eigenvector_centrality_ptr.md) · [`csr_pagerank_ptr`](csr_pagerank_ptr.md)
<!-- END GENERATED -->

CSR sparse matrix-vector multiply over raw linear memory (pointer ABI).

## Details

- `csr_matvec_ptr(valPtr, colPtr, rowPtr, xPtr, yPtr, rows)` computes `y = A * x`: `valPtr` holds the `nnz` non-zero values, `colPtr` their `i32` column indices, `rowPtr` the `rows + 1` row-start offsets, `xPtr` the `cols` inputs and `yPtr` the `rows` outputs, all as byte offsets into linear memory.
- The kernel reads `nnz` from the last row offset and checks every range before it reads; a malformed CSR layout traps.

## Examples

### Basic Examples

```ts
const vPtr = wasm.__pin(wasm.__new(24, 1));
const cPtr = wasm.__pin(wasm.__new(12, 1));
const rPtr = wasm.__pin(wasm.__new(12, 1));
const xPtr = wasm.__pin(wasm.__new(16, 1));
const yPtr = wasm.__pin(wasm.__new(16, 1));
new Float64Array(wasm.memory.buffer, vPtr, 3).set([4, 1, 2]);
new Int32Array(wasm.memory.buffer, cPtr, 3).set([0, 1, 1]);
new Int32Array(wasm.memory.buffer, rPtr, 3).set([0, 2, 3]);
new Float64Array(wasm.memory.buffer, xPtr, 2).set([1, 1]);
csr_matvec_ptr(vPtr, cPtr, rPtr, xPtr, yPtr, 2);
Array.from(new Float64Array(wasm.memory.buffer, yPtr, 2)); // => [5, 2]
wasm.__unpin(vPtr);
wasm.__unpin(cPtr);
wasm.__unpin(rPtr);
wasm.__unpin(xPtr);
wasm.__unpin(yPtr);
```

## See Also

[csr_pagerank_ptr](csr_pagerank_ptr.md) and [csr_eigenvector_centrality_ptr](csr_eigenvector_centrality_ptr.md) drive the same layout in a power iteration, and [matrix_multiply](../m-1/matrix_multiply.md) is the dense form.
