# poly_discriminant_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/poly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/poly.ts)

**Surfaces:** package root

**Usage**

```ts
poly_discriminant_f64(p: Float64Array): f64
```

**See Also:** [`cheb_fit_f64`](../b-g/cheb_fit_f64.md) · [`legendre_fit_f64`](legendre_fit_f64.md) · [`poly_div_mod_f64`](poly_div_mod_f64.md) · [`poly_fit_f64`](poly_fit_f64.md) · [`poly_mul_f64`](poly_mul_f64.md) · [`poly_resultant_f64`](poly_resultant_f64.md)
<!-- END GENERATED -->

Discriminant of a polynomial.

## Details

- `poly_discriminant_f64(p)` returns `disc(p)` for the coefficient array (constant term first): the closed forms for degrees 1 to 3, and `(-1)^(m(m-1)/2) / a_m` times the resultant with the derivative for degree 4 and above.
- A degree below `1` gives `NaN`, and a linear polynomial gives `1`.

## Examples

### Basic Examples

```ts
poly_discriminant_f64(new Float64Array([-3, 2, 1])); // => 16
```

## See Also

[poly_resultant_f64](poly_resultant_f64.md) computes the determinant the higher degrees read.
