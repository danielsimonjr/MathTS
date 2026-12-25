# rank_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/sort.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/sort.ts)

**Surfaces:** package root

**Usage**

```ts
rank_f64(data: Float64Array): Int32Array
```

**See Also:** [`argsort_f64`](../a/argsort_f64.md) · [`sort_f64`](sort_f64.md)
<!-- END GENERATED -->

Ranks (0-indexed sorted positions) of a `Float64Array`.

## Details

- `rank_f64(data)` returns a fresh `Int32Array` `r` with `r[i]` the position of `data[i]` in the stable ascending order, with `NaN` last; it inverts the stable argsort of [argsort_f64](../a/argsort_f64.md).
- Equal values take distinct ranks in input order.

## Examples

### Basic Examples

```ts
Array.from(rank_f64(new Float64Array([30, 10, 20, 10]))); // => [3, 0, 2, 1]
```

## See Also

[argsort_f64](../a/argsort_f64.md) gives the permutation, and [sort_f64](sort_f64.md) sorts the values in place.
