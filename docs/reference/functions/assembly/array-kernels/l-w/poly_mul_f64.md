# poly_mul_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/poly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/poly.ts)

**Surfaces:** package root

**Usage**

```ts
poly_mul_f64(a: Float64Array, b: Float64Array): Float64Array
```

**See Also:** [`cheb_fit_f64`](../b-g/cheb_fit_f64.md) · [`legendre_fit_f64`](legendre_fit_f64.md) · [`poly_discriminant_f64`](poly_discriminant_f64.md) · [`poly_div_mod_f64`](poly_div_mod_f64.md) · [`poly_fit_f64`](poly_fit_f64.md) · [`poly_resultant_f64`](poly_resultant_f64.md)
<!-- END GENERATED -->

Multiplies two polynomials.

## Details

- `poly_mul_f64(a, b)` returns the convolution of the two coefficient arrays (constant term first), of length `a.length + b.length - 1`.
- An empty operand returns `[0]`, and the loops read an `O(n*m)` convolution, so a large product fits a later FFT-based multiplication instead.

## Examples

### Basic Examples

```ts
Array.from(poly_mul_f64(new Float64Array([1, 1]), new Float64Array([1, -1]))); // => [1, 0, -1]
```

## See Also

[poly_div_mod_f64](poly_div_mod_f64.md) inverts it, and [poly_resultant_f64](poly_resultant_f64.md) reads the common roots.
