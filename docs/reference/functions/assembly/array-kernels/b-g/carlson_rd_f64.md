# carlson_rd_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/specfun/elliptic-carlson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/specfun/elliptic-carlson.ts)

**Surfaces:** package root

**Usage**

```ts
carlson_rd_f64(xs: Float64Array, ys: Float64Array, zs: Float64Array): Float64Array
```

**See Also:** [`carlson_rc_f64`](carlson_rc_f64.md) · [`carlson_rf_f64`](carlson_rf_f64.md) · [`carlson_rj_f64`](carlson_rj_f64.md) · [`elliptic_e_f64`](elliptic_e_f64.md) · [`elliptic_e_incomplete_f64`](elliptic_e_incomplete_f64.md) · [`elliptic_f_incomplete_f64`](elliptic_f_incomplete_f64.md) · [`elliptic_k_f64`](elliptic_k_f64.md) · [`elliptic_pi_incomplete_f64`](elliptic_pi_incomplete_f64.md)
<!-- END GENERATED -->

Carlson symmetric integral `RD` over arrays.

## Details

- `carlson_rd_f64(xs, ys, zs)` returns a fresh `Float64Array` with `RD(x, y, z)` for each triple, the symmetric form with one doubled argument, computed by the duplication theorem with the additive `c_k²` sum of the file header.
- A negative argument gives `NaN`.

## Examples

### Basic Examples

```ts
Array.from(carlson_rd_f64(new Float64Array([1]), new Float64Array([2]), new Float64Array([3]))); // => [0.2904602810289906]
```

## See Also

[carlson_rf_f64](carlson_rf_f64.md) is the three-equal-weight form, and [elliptic_e_f64](elliptic_e_f64.md) builds its complete case.
