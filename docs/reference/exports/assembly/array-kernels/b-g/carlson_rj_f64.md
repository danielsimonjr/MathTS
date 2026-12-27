# carlson_rj_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/specfun/elliptic-carlson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/specfun/elliptic-carlson.ts)

**Surfaces:** package root

**Usage**

```ts
carlson_rj_f64(xs: Float64Array, ys: Float64Array, zs: Float64Array, ps: Float64Array): Float64Array
```

**See Also:** [`carlson_rc_f64`](carlson_rc_f64.md) · [`carlson_rd_f64`](carlson_rd_f64.md) · [`carlson_rf_f64`](carlson_rf_f64.md) · [`elliptic_e_f64`](elliptic_e_f64.md) · [`elliptic_e_incomplete_f64`](elliptic_e_incomplete_f64.md) · [`elliptic_f_incomplete_f64`](elliptic_f_incomplete_f64.md) · [`elliptic_k_f64`](elliptic_k_f64.md) · [`elliptic_pi_incomplete_f64`](elliptic_pi_incomplete_f64.md)
<!-- END GENERATED -->

Carlson symmetric integral `RJ` over arrays.

## Details

- `carlson_rj_f64(xs, ys, zs, ps)` evaluates the symmetric integral of the third kind `RJ(x, y, z, p)` at matching indices. Supply arrays of equal length.
- Each result goes into a fresh `Float64Array`. An entry is `NaN` if any of `x`, `y` and `z` is negative or `p <= 0`.

## Examples

### Basic Examples

```ts
Array.from(
  carlson_rj_f64(
    new Float64Array([1]),
    new Float64Array([2]),
    new Float64Array([3]),
    new Float64Array([4])
  )
); // => [0.23984809974956772]
```

## See Also

[carlson_rd_f64](carlson_rd_f64.md) is the equal-characteristic form, and [elliptic_pi_incomplete_f64](elliptic_pi_incomplete_f64.md) is its angular integral.
