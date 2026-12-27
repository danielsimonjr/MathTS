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

- `carlson_rf_f64(xs, ys, zs)` evaluates the symmetric integral of the first kind `RF(x, y, z)` at matching indices. Supply arrays of equal length.
- Each result goes into a fresh `Float64Array`. An entry is `NaN` if any argument is negative.

## Examples

### Basic Examples

```ts
Array.from(carlson_rf_f64(new Float64Array([1]), new Float64Array([2]), new Float64Array([3]))); // => [0.7269459354689083]
```

### Properties and Relations

With all three arguments equal and positive, `RF(x, x, x) = 1/√x`.

```ts
const x = Float64Array.of(1, 4, 9);
Array.from(carlson_rf_f64(x, x, x)); // => [1, 0.5, 0.3333333333333333]
```

## See Also

[carlson_rd_f64](carlson_rd_f64.md) and [carlson_rc_f64](carlson_rc_f64.md) are the degenerate forms, and [elliptic_k_f64](elliptic_k_f64.md) is the complete elliptic case.
