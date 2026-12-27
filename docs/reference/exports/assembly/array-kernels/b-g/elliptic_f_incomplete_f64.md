# elliptic_f_incomplete_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/specfun/elliptic-carlson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/specfun/elliptic-carlson.ts)

**Surfaces:** package root

**Usage**

```ts
elliptic_f_incomplete_f64(phis: Float64Array, ms: Float64Array): Float64Array
```

**See Also:** [`carlson_rc_f64`](carlson_rc_f64.md) · [`carlson_rd_f64`](carlson_rd_f64.md) · [`carlson_rf_f64`](carlson_rf_f64.md) · [`carlson_rj_f64`](carlson_rj_f64.md) · [`elliptic_e_f64`](elliptic_e_f64.md) · [`elliptic_e_incomplete_f64`](elliptic_e_incomplete_f64.md) · [`elliptic_k_f64`](elliptic_k_f64.md) · [`elliptic_pi_incomplete_f64`](elliptic_pi_incomplete_f64.md)
<!-- END GENERATED -->

Incomplete elliptic integral of the first kind over arrays.

## Details

- `elliptic_f_incomplete_f64(phis, ms)` returns a fresh `Float64Array` with `F(φ | m) = ∫_0^φ dθ / √(1 - m·sin²θ)` for each `(φ, m)` pair.
- At `φ = π/2` it coincides with `K(m)`: the pair `(π/2, 0)` gives exactly `π/2`.

## Examples

### Basic Examples

```ts
Array.from(elliptic_f_incomplete_f64(new Float64Array([0]), new Float64Array([0.5]))); // => [0]
```

## See Also

[elliptic_k_f64](elliptic_k_f64.md) at `π/2` is the complete form, and [elliptic_e_incomplete_f64](elliptic_e_incomplete_f64.md) is the second-kind companion.
