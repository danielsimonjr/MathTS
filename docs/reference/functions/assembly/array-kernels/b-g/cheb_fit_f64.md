# cheb_fit_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/poly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/poly.ts)

**Surfaces:** package root

**Usage**

```ts
cheb_fit_f64(xs: Float64Array, ys: Float64Array, degree: i32): Float64Array
```

**See Also:** [`legendre_fit_f64`](../l-w/legendre_fit_f64.md) · [`poly_discriminant_f64`](../l-w/poly_discriminant_f64.md) · [`poly_div_mod_f64`](../l-w/poly_div_mod_f64.md) · [`poly_fit_f64`](../l-w/poly_fit_f64.md) · [`poly_mul_f64`](../l-w/poly_mul_f64.md) · [`poly_resultant_f64`](../l-w/poly_resultant_f64.md)
<!-- END GENERATED -->

Least-squares fit in the Chebyshev basis.

## Details

- `cheb_fit_f64(xs, ys, degree)` builds the Chebyshev Vandermonde `T_0, T_1, ..., T_degree` by the three-term recurrence and solves it with the Householder QR of the file header; the result is the Chebyshev coefficients `[c0 .. c_d]`.
- The basis recursions only stay stable on a well-scaled `x` range, so a fit on `[-1, 1]` is the intended shape; the same rank rules as [poly_fit_f64](../l-w/poly_fit_f64.md) return `[NaN]`.

## Examples

### Basic Examples

```ts
Array.from(cheb_fit_f64(new Float64Array([-1, 0, 1]), new Float64Array([2, 1, 2]), 2)); // => [1.5, 0, 0.5]
```

## See Also

[poly_fit_f64](../l-w/poly_fit_f64.md) fits monomials, and [chebyshev_t_ptr](chebyshev_t_ptr.md) evaluates the basis itself over pointers.
