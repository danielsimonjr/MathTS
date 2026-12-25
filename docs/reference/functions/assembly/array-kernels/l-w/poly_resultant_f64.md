# poly_resultant_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/poly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/poly.ts)

**Surfaces:** package root

**Usage**

```ts
poly_resultant_f64(p: Float64Array, q: Float64Array): f64
```

**See Also:** [`cheb_fit_f64`](../b-g/cheb_fit_f64.md) · [`legendre_fit_f64`](legendre_fit_f64.md) · [`poly_discriminant_f64`](poly_discriminant_f64.md) · [`poly_div_mod_f64`](poly_div_mod_f64.md) · [`poly_fit_f64`](poly_fit_f64.md) · [`poly_mul_f64`](poly_mul_f64.md)
<!-- END GENERATED -->

Resultant of two polynomials.

## Details

- `poly_resultant_f64(p, q)` returns the determinant of the Sylvester matrix of the two coefficient arrays (constant term first), after the kernel trims trailing zero coefficients.
- A common root makes the resultant exactly `0`, and an empty operand gives `NaN`.

## Examples

### Basic Examples

```ts
poly_resultant_f64(new Float64Array([1, -3, 2]), new Float64Array([1, 0])); // => 1
```

## See Also

[poly_discriminant_f64](poly_discriminant_f64.md) builds its own case on the same determinant.
