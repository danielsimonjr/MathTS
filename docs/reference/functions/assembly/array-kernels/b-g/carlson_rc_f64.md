# carlson_rc_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/specfun/elliptic-carlson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/specfun/elliptic-carlson.ts)

**Surfaces:** package root

**Usage**

```ts
carlson_rc_f64(xs: Float64Array, ys: Float64Array): Float64Array
```

**See Also:** [`carlson_rd_f64`](carlson_rd_f64.md) · [`carlson_rf_f64`](carlson_rf_f64.md) · [`carlson_rj_f64`](carlson_rj_f64.md) · [`elliptic_e_f64`](elliptic_e_f64.md) · [`elliptic_e_incomplete_f64`](elliptic_e_incomplete_f64.md) · [`elliptic_f_incomplete_f64`](elliptic_f_incomplete_f64.md) · [`elliptic_k_f64`](elliptic_k_f64.md) · [`elliptic_pi_incomplete_f64`](elliptic_pi_incomplete_f64.md)
<!-- END GENERATED -->

Carlson degenerate symmetric integral `RC` over arrays.

## Details

- `carlson_rc_f64(xs, ys)` evaluates `RC(x, y) = RF(x, y, y)` at matching indices. Supply arrays of equal length.
- Each result goes into a fresh `Float64Array`. An entry is `NaN` if `x < 0` or `y <= 0`.

## Examples

### Basic Examples

```ts
Array.from(carlson_rc_f64(new Float64Array([1]), new Float64Array([2]))); // => [0.7853981633974484]
```

## See Also

[carlson_rf_f64](carlson_rf_f64.md) is the three-argument form, and [elliptic_k_f64](elliptic_k_f64.md) reads `RF(0, 1-m, 1)`.
