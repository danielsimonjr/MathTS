# carlson_rf_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/specfun/elliptic-carlson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/specfun/elliptic-carlson.ts)

**Surfaces:** package root

**Usage**

```ts
carlson_rf_f64(xs: Float64Array, ys: Float64Array, zs: Float64Array): Float64Array
```

**See Also:** [`carlson_rc_f64`](carlson_rc_f64.md) · [`carlson_rd_f64`](carlson_rd_f64.md) · [`carlson_rj_f64`](carlson_rj_f64.md) · [`elliptic_e_f64`](elliptic_e_f64.md) · [`elliptic_e_incomplete_f64`](elliptic_e_incomplete_f64.md) · [`elliptic_f_incomplete_f64`](elliptic_f_incomplete_f64.md) · [`elliptic_k_f64`](elliptic_k_f64.md) · [`elliptic_pi_incomplete_f64`](elliptic_pi_incomplete_f64.md)
<!-- END GENERATED -->

Carlson symmetric integral `RF` over arrays.

## Details

- `carlson_rf_f64(xs, ys, zs)` returns a fresh `Float64Array` with `RF(x, y, z)` for each triple, the base symmetric form, computed by the duplication theorem of the file header to at most 50 steps.
- A negative argument gives `NaN`.

## Examples

### Basic Examples

```ts
Array.from(carlson_rf_f64(new Float64Array([1]), new Float64Array([2]), new Float64Array([3]))); // => [0.7269459354689083]
```

## See Also

[carlson_rd_f64](carlson_rd_f64.md) and [carlson_rc_f64](carlson_rc_f64.md) are the degenerate forms, and [elliptic_k_f64](elliptic_k_f64.md) is the complete elliptic case.
