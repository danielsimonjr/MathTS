# csr_eigenvector_centrality_ptr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/spmv.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/spmv.ts)

**Surfaces:** package root

**Usage**

```ts
csr_eigenvector_centrality_ptr(valPtr: usize, colPtr: usize, rowPtr: usize, vecPtr: usize, nextPtr: usize, n: i32, maxIter: i32, tol: f64): i32
```

**See Also:** [`csr_matvec_ptr`](csr_matvec_ptr.md) · [`csr_pagerank_ptr`](csr_pagerank_ptr.md)
<!-- END GENERATED -->

Eigenvector centrality power iteration over raw linear memory (pointer ABI).

## Details

- `csr_eigenvector_centrality_ptr(valPtr, colPtr, rowPtr, vecPtr, nextPtr, n, maxIter, tol)` iterates `next = A^T * x` and re-normalizes by the L2 norm: `vecPtr` holds the starting vector on entry and the converged eigenvector on exit, `nextPtr` is scratch of `n` elements, and the return value is the iteration count.
- The kernel stops when the total change falls under `tol` or at `maxIter`, and the converged vector points along the dominant eigenvector of the graph.
- The CSR layout of [csr_matvec_ptr](csr_matvec_ptr.md) feeds the same buffers in linear memory.

## Examples

### Basic Examples

```ts
const vPtr = wasm.__pin(wasm.__new(24, 1));
const cPtr = wasm.__pin(wasm.__new(12, 1));
const rPtr = wasm.__pin(wasm.__new(12, 1));
const vec = wasm.__pin(wasm.__new(16, 1));
const nx = wasm.__pin(wasm.__new(16, 1));
new Float64Array(wasm.memory.buffer, vPtr, 3).set([4, 1, 2]);
new Int32Array(wasm.memory.buffer, cPtr, 3).set([0, 1, 1]);
new Int32Array(wasm.memory.buffer, rPtr, 3).set([0, 2, 3]);
new Float64Array(wasm.memory.buffer, vec, 2).set([1, 1]);
csr_eigenvector_centrality_ptr(vPtr, cPtr, rPtr, vec, nx, 2, 100, 1e-9); // => 29
Array.from(new Float64Array(wasm.memory.buffer, vec, 2)); // => [0.8944271906667158, 0.44721359616635814]
wasm.__unpin(vPtr);
wasm.__unpin(cPtr);
wasm.__unpin(rPtr);
wasm.__unpin(vec);
wasm.__unpin(nx);
```

## See Also

[csr_pagerank_ptr](csr_pagerank_ptr.md) is the damped sibling, and [csr_matvec_ptr](csr_matvec_ptr.md) is the single-pass form.
