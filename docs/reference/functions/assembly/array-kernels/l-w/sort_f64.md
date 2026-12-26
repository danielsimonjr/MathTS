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

- The kernel sorts in ascending numeric order. All `NaN` values follow the numbers.
- The JavaScript binding copies the sorted values back into `data`. The returned typed array holds the same values in a separate buffer.

## Examples

### Basic Examples

```ts
const a = new Float64Array([3, 1, 2, NaN, -1]);
const sorted = sort_f64(a);
Array.from(a); // => [-1, 1, 2, 3, NaN]
sorted.buffer === a.buffer; // => false
```

## See Also

[argsort_f64](../a/argsort_f64.md) returns the permutation instead, and [rank_f64](rank_f64.md) its inverse.
