# pairwise_sq_dist_ptr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/distance.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/distance.ts)

**Surfaces:** package root

**Usage**

```ts
pairwise_sq_dist_ptr(aPtr: usize, bPtr: usize, outPtr: usize, nA: i32, nB: i32, d: i32): void
```

**See Also:** [`kmeans_assign_ptr`](../d-l/kmeans_assign_ptr.md) · [`pairwise_sq_dist_self_ptr`](pairwise_sq_dist_self_ptr.md)
<!-- END GENERATED -->

Pairwise squared Euclidean distance matrix over raw linear memory (pointer ABI).

## Details

- `pairwise_sq_dist_ptr(aPtr, bPtr, outPtr, nA, nB, d)` writes the row-major `nA × nB` matrix of squared distances between every row of `A` (at `aPtr`, `nA × d`) and every row of `B` (at `bPtr`, `nB × d`); the pointers are byte offsets into linear memory and the caller owns all three buffers.
- The row loop uses the `f64x2` SIMD of the file header, and the squared form skips the square root, which the neighbor search of `kmeans` and `dbscan` reads directly.

## Examples

### Basic Examples

```ts
const aPtr = wasm.__pin(wasm.__new(32, 1));
const bPtr = wasm.__pin(wasm.__new(16, 1));
const oPtr = wasm.__pin(wasm.__new(16, 1));
new Float64Array(wasm.memory.buffer, aPtr, 4).set([0, 0, 3, 4]);
new Float64Array(wasm.memory.buffer, bPtr, 2).set([0, 1]);
pairwise_sq_dist_ptr(aPtr, bPtr, oPtr, 2, 1, 2);
Array.from(new Float64Array(wasm.memory.buffer, oPtr, 2)); // => [1, 18]
wasm.__unpin(aPtr);
wasm.__unpin(bPtr);
wasm.__unpin(oPtr);
```

## See Also

[pairwise_sq_dist_self_ptr](pairwise_sq_dist_self_ptr.md) fills the mirrored matrix, and [array_distance](../a-1/array_distance.md) is the managed-array norm form.
