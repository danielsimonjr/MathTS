# elliptic_pi_incomplete_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/specfun/elliptic-carlson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/specfun/elliptic-carlson.ts)

**Surfaces:** package root

**Usage**

```ts
elliptic_pi_incomplete_f64(ns: Float64Array, phis: Float64Array, ms: Float64Array): Float64Array
```

**See Also:** [`carlson_rc_f64`](carlson_rc_f64.md) · [`carlson_rd_f64`](carlson_rd_f64.md) · [`carlson_rf_f64`](carlson_rf_f64.md) · [`carlson_rj_f64`](carlson_rj_f64.md) · [`elliptic_e_f64`](elliptic_e_f64.md) · [`elliptic_e_incomplete_f64`](elliptic_e_incomplete_f64.md) · [`elliptic_f_incomplete_f64`](elliptic_f_incomplete_f64.md) · [`elliptic_k_f64`](elliptic_k_f64.md)
<!-- END GENERATED -->

Incomplete elliptic integral of the third kind over arrays.

## Details

- `elliptic_pi_incomplete_f64(ns, phis, ms)` returns a fresh `Float64Array` with `Π(n; φ | m)` for each `(n, φ, m)` triple; `n` is the characteristic.
- At `n = 0` it reduces to the first-kind form: the triple `(0, π/2, 0.5)` gives `K(0.5)` = `1.8540746773013717`.

## Examples

### Basic Examples

```ts
Array.from(
  elliptic_pi_incomplete_f64(new Float64Array([0]), new Float64Array([0]), new Float64Array([0.5]))
); // => [0]
```

## See Also

[elliptic_f_incomplete_f64](elliptic_f_incomplete_f64.md) is the first-kind companion, and [carlson_rj_f64](carlson_rj_f64.md) is its Carlson form.
