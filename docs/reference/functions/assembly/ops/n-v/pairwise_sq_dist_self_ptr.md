# pairwise_sq_dist_self_ptr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/distance.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/distance.ts)

**Surfaces:** package root

**Usage**

```ts
pairwise_sq_dist_self_ptr(aPtr: usize, outPtr: usize, n: i32, d: i32): void
```

**See Also:** [`kmeans_assign_ptr`](../d-l/kmeans_assign_ptr.md) · [`pairwise_sq_dist_ptr`](pairwise_sq_dist_ptr.md)
<!-- END GENERATED -->

Symmetric pairwise squared distance matrix of one point set (pointer ABI).

## Details

- `pairwise_sq_dist_self_ptr(aPtr, outPtr, n, d)` computes the `n × n` row-major squared distance matrix of the `n × d` row-major buffer at `aPtr`, filling only the upper triangle and mirroring each value into the lower triangle.
- The diagonal is set to exactly `0.0`, and the halved work mirrors the symmetric definition.

## Examples

### Basic Examples

```ts
const sPtr = wasm.__pin(wasm.__new(24, 1));
const oPtr = wasm.__pin(wasm.__new(72, 1));
new Float64Array(wasm.memory.buffer, sPtr, 3).set([0, 2, 5]);
pairwise_sq_dist_self_ptr(sPtr, oPtr, 3, 1);
Array.from(new Float64Array(wasm.memory.buffer, oPtr, 9)); // => [0, 4, 25, 4, 0, 9, 25, 9, 0]
wasm.__unpin(sPtr);
wasm.__unpin(oPtr);
```

## See Also

[pairwise_sq_dist_ptr](pairwise_sq_dist_ptr.md) is the two-set form, and [kmeans_assign_ptr](../d-l/kmeans_assign_ptr.md) assigns the nearest center.
