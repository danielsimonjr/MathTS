# tridiag_solve_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/tridiag.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/tridiag.ts)

**Surfaces:** package root

**Usage**

```ts
tridiag_solve_f64(diag: Float64Array, lower: Float64Array, upper: Float64Array, rhs: Float64Array): Float64Array
```

**See Also:** [`divided_difference_f64`](../b-g/divided_difference_f64.md)
<!-- END GENERATED -->

Solves a tridiagonal linear system by the Thomas algorithm.

## Details

- `tridiag_solve_f64(diag, lower, upper, rhs)` solves `A*x = rhs` in `O(n)`: `diag` holds the `n` main-diagonal entries, `lower` the `n - 1` sub-diagonal entries (row `i + 1`, col `i`), `upper` the super-diagonal entries, and the result is a fresh length-`n` array.
- A singular zero pivot returns the empty array; a length-1 system divides directly.

## Examples

### Basic Examples

```ts
Array.from(
  tridiag_solve_f64(
    new Float64Array([4, 3, 4]),
    new Float64Array([-1, 1]),
    new Float64Array([1, -1]),
    new Float64Array([1, 2, 3])
  )
); // => [0.035714285714285726, 0.8571428571428571, 0.5357142857142857]
```

## See Also

[divided_difference_f64](../b-g/divided_difference_f64.md) is the interpolation kernel of the same file, and [matrix_lu_decompose](../../matrix-kernels/m/matrix_lu_decompose.md) solves the dense form.
