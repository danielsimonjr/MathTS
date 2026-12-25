# sort_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/sort.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/sort.ts)

**Surfaces:** package root

**Usage**

```ts
sort_f64(data: Float64Array): Float64Array
```

**See Also:** [`argsort_f64`](../a/argsort_f64.md) · [`rank_f64`](rank_f64.md)
<!-- END GENERATED -->

Sorts a `Float64Array` in place, ascending, `NaN` last.

## Details

- `sort_f64(data)` returns the same buffer sorted ascending; the order is the introsort of the file header: a 3-way quicksort with a median-of-three pivot, an insertion-sort cutoff below 17 elements, and a heapsort fallback once the recursion depth exceeds `2 * log2(n)`.
- `NaN` sorts after every finite value, matching `Array.prototype.sort`, and the kernel never allocates on the stub heap.

## Examples

### Basic Examples

```ts
const a = new Float64Array([3, 1, 2, NaN, -1]);
sort_f64(a);
Array.from(a); // => [-1, 1, 2, 3, NaN]
```

## See Also

[argsort_f64](../a/argsort_f64.md) returns the permutation instead, and [rank_f64](rank_f64.md) its inverse.
