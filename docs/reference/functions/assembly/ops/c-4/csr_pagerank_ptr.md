# csr_pagerank_ptr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/spmv.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/spmv.ts)

**Surfaces:** package root

**Usage**

```ts
csr_pagerank_ptr(valPtr: usize, colPtr: usize, rowPtr: usize, outDegPtr: usize, rankPtr: usize, nextPtr: usize, n: i32, d: f64, maxIter: i32, tol: f64): i32
```

**See Also:** [`csr_eigenvector_centrality_ptr`](csr_eigenvector_centrality_ptr.md) · [`csr_matvec_ptr`](csr_matvec_ptr.md)
<!-- END GENERATED -->

PageRank power iteration over raw linear memory (pointer ABI).

## Details

- `csr_pagerank_ptr(valPtr, colPtr, rowPtr, outDegPtr, rankPtr, nextPtr, n, d, maxIter, tol)` runs the damped iteration in linear memory: `rankPtr` holds the starting ranks on entry and the converged ranks on exit, `nextPtr` is scratch of `n` elements, `outDegPtr` holds each node's outgoing degree sum, and the return value is the iteration count.
- The kernel teleports with `(1 - d) / n`, routes `d * rank[i] / outDeg[i]` along the edges, adds the dangling mass, and stops when the total change falls under `tol` or at `maxIter`.
- All `n` buffers and the CSR layout of [csr_matvec_ptr](csr_matvec_ptr.md) live in linear memory; the kernel allocates nothing.

## Examples

### Basic Examples

```ts
const vPtr = wasm.__pin(wasm.__new(24, 1));
const cPtr = wasm.__pin(wasm.__new(12, 1));
const rPtr = wasm.__pin(wasm.__new(12, 1));
const od = wasm.__pin(wasm.__new(16, 1));
const rk = wasm.__pin(wasm.__new(16, 1));
const nx = wasm.__pin(wasm.__new(16, 1));
new Float64Array(wasm.memory.buffer, vPtr, 3).set([1, 1, 1]);
new Int32Array(wasm.memory.buffer, cPtr, 3).set([0, 1, 1]);
new Int32Array(wasm.memory.buffer, rPtr, 3).set([0, 2, 3]);
new Float64Array(wasm.memory.buffer, od, 2).set([2, 1]);
new Float64Array(wasm.memory.buffer, rk, 2).set([0.5, 0.5]);
csr_pagerank_ptr(vPtr, cPtr, rPtr, od, rk, nx, 2, 0.85, 50, 1e-9); // => 25
Array.from(new Float64Array(wasm.memory.buffer, rk, 2)); // => [0.13043478279811066, 0.8695652172018893]
wasm.__unpin(vPtr);
wasm.__unpin(cPtr);
wasm.__unpin(rPtr);
wasm.__unpin(od);
wasm.__unpin(rk);
wasm.__unpin(nx);
```

## See Also

[csr_matvec_ptr](csr_matvec_ptr.md) is the single-pass form, and [csr_eigenvector_centrality_ptr](csr_eigenvector_centrality_ptr.md) is the sibling power iteration.
