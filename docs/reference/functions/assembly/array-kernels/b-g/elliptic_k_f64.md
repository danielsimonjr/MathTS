# elliptic_k_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/specfun/elliptic-carlson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/specfun/elliptic-carlson.ts)

**Surfaces:** package root

**Usage**

```ts
elliptic_k_f64(ms: Float64Array): Float64Array
```

**See Also:** [`carlson_rc_f64`](carlson_rc_f64.md) · [`carlson_rd_f64`](carlson_rd_f64.md) · [`carlson_rf_f64`](carlson_rf_f64.md) · [`carlson_rj_f64`](carlson_rj_f64.md) · [`elliptic_e_f64`](elliptic_e_f64.md) · [`elliptic_e_incomplete_f64`](elliptic_e_incomplete_f64.md) · [`elliptic_f_incomplete_f64`](elliptic_f_incomplete_f64.md) · [`elliptic_pi_incomplete_f64`](elliptic_pi_incomplete_f64.md)
<!-- END GENERATED -->

Complete elliptic integral of the first kind over an array.

## Details

- `elliptic_k_f64(ms)` computes the complete integral `K(m)` for each parameter. If the input is a modulus `k`, pass `m = k²`.
- The arithmetic–geometric mean gives `K(m) = π / (2 · agm(1, √(1-m)))` for finite `m < 1`, including negative values.
- `K(0)` is `π/2`. At `m = 1` the integral diverges to `Infinity`, and an entry above one gives `NaN`.

## Examples

### Basic Examples

```ts
Array.from(elliptic_k_f64(new Float64Array([0, 0.5, 1]))); // => [1.5707963267948966, 1.8540746773013717, Infinity]
```

## See Also

[elliptic_e_f64](elliptic_e_f64.md) is the second-kind companion, and [carlson_rf_f64](carlson_rf_f64.md) is the general form.
