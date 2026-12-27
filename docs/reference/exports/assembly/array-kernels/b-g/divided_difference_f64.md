# divided_difference_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/tridiag.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/tridiag.ts)

**Surfaces:** package root

**Usage**

```ts
divided_difference_f64(xs: Float64Array, ys: Float64Array): Float64Array
```

**See Also:** [`tridiag_solve_f64`](../l-w/tridiag_solve_f64.md)
<!-- END GENERATED -->

Newton divided-difference coefficients.

## Details

- `divided_difference_f64(xs, ys)` returns the `n` Newton-form coefficients `c_0 … c_(n-1)` of the interpolating polynomial through all `n` nodes, so `P(x) = c_0 + c_1*(x - x_0) + c_2*(x - x_0)*(x - x_1) + ...`.
- Two equal `x` values make the kernel return the empty array, matching the degenerate rule of [tridiag_solve_f64](../l-w/tridiag_solve_f64.md).

## Examples

### Basic Examples

```ts
Array.from(divided_difference_f64(new Float64Array([0, 1, 2]), new Float64Array([1, 3, 7]))); // => [1, 2, 1]
```

## See Also

[poly_fit_f64](../l-w/poly_fit_f64.md) fits the monomial form, and [tridiag_solve_f64](../l-w/tridiag_solve_f64.md) shares the degenerate-empty rule.
