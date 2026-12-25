# kmeans_assign_ptr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/distance.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/distance.ts)

**Surfaces:** package root

**Usage**

```ts
kmeans_assign_ptr(xPtr: usize, cPtr: usize, labelsPtr: usize, n: i32, k: i32, d: i32): f64
```

**See Also:** [`pairwise_sq_dist_ptr`](../n-v/pairwise_sq_dist_ptr.md) · [`pairwise_sq_dist_self_ptr`](../n-v/pairwise_sq_dist_self_ptr.md)
<!-- END GENERATED -->

Fused k-means assignment step over raw linear memory (pointer ABI).

## Details

- `kmeans_assign_ptr(xPtr, cPtr, labelsPtr, n, k, d)` assigns each of the `n × d` rows at `xPtr` to the nearest of the `k × d` centroids at `cPtr`, stores the `i32` cluster index of each point at `labelsPtr`, and returns the total squared-distance inertia of the assignment.
- The distance reads the `f64x2` SIMD row kernel of the file header, so the whole step runs with zero managed allocations.
- The label is the first centroid on ties, and the caller owns all three buffers.

## Examples

### Basic Examples

```ts
const xPtr = wasm.__pin(wasm.__new(24, 1));
const cPtr = wasm.__pin(wasm.__new(16, 1));
const lb = wasm.__pin(wasm.__new(12, 1));
new Float64Array(wasm.memory.buffer, xPtr, 3).set([0, 4, 100]);
new Float64Array(wasm.memory.buffer, cPtr, 2).set([0, 5]);
kmeans_assign_ptr(xPtr, cPtr, lb, 3, 2, 1); // => 9026
Array.from(new Int32Array(wasm.memory.buffer, lb, 3)); // => [0, 1, 1]
wasm.__unpin(xPtr);
wasm.__unpin(cPtr);
wasm.__unpin(lb);
```

## See Also

[pairwise_sq_dist_ptr](../n-v/pairwise_sq_dist_ptr.md) gives the whole distance matrix, and [pairwise_sq_dist_self_ptr](../n-v/pairwise_sq_dist_self_ptr.md) mirrors one point set.
