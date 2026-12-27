# poly_div_mod_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/poly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/poly.ts)

**Surfaces:** package root

**Usage**

```ts
poly_div_mod_f64(num: Float64Array, den: Float64Array): Float64Array
```

**See Also:** [`cheb_fit_f64`](../b-g/cheb_fit_f64.md) · [`legendre_fit_f64`](legendre_fit_f64.md) · [`poly_discriminant_f64`](poly_discriminant_f64.md) · [`poly_fit_f64`](poly_fit_f64.md) · [`poly_mul_f64`](poly_mul_f64.md) · [`poly_resultant_f64`](poly_resultant_f64.md)
<!-- END GENERATED -->

Long division of two polynomials.

## Details

- `poly_div_mod_f64(num, den)` returns one concatenated `Float64Array`: the quotient coefficients followed by the remainder coefficients (constant term first, remainder left untrimmed with `den.length - 1` slots).
- A `num` of lower degree than `den` returns a copy of `num` as the total answer, and an empty `den` returns `[NaN]`.

## Examples

### Basic Examples

```ts
Array.from(poly_div_mod_f64(new Float64Array([2, -3, 1]), new Float64Array([-1, 1]))); // => [-2, 1, 0]
```

## See Also

[poly_mul_f64](poly_mul_f64.md) builds the product back, and [poly_resultant_f64](poly_resultant_f64.md) reads common roots.
