# argsort_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/sort.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/sort.ts)

**Surfaces:** package root

**Usage**

```ts
argsort_f64(data: Float64Array): Int32Array
```

**See Also:** [`rank_f64`](../l-w/rank_f64.md) · [`sort_f64`](../l-w/sort_f64.md)
<!-- END GENERATED -->

Stable argsort permutation of a `Float64Array`.

## Details

- `argsort_f64(data)` returns a fresh `Int32Array` `p` with `data[p[0]] <= data[p[1]] <= ...`, sorted ascending with `NaN` last.
- The sort is stable: equal values keep their original input order, because the comparator breaks value ties by the smaller index; the `(value, index)` key is a total order, so every algorithm yields the same permutation.
- An empty array gives an empty permutation.

## Examples

### Basic Examples

```ts
Array.from(argsort_f64(new Float64Array([30, 10, 20, 10]))); // => [1, 3, 2, 0]
```

## See Also

[sort_f64](../l-w/sort_f64.md) sorts the values in place, and [rank_f64](../l-w/rank_f64.md) inverts the permutation.
