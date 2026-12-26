# care

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/control-equations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/control-equations.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
care<Values extends [AInput: NativeMatrixInput<number[][]>, BInput: NativeMatrixInput<number[][]>, QInput: NativeMatrixInput<number[][]>, RInput: NativeMatrixInput<number[][]>, SInput?: OptionalInput | undefined, EInput?: OptionalInput | undefined]>(...args: Values): Extract<Values[number], VectorMatrix> extends never ? number[][] : OutputMatrix
```

**See Also:** [`dare`](../d/dare.md) · [`dlyap`](../d/dlyap.md)
<!-- END GENERATED -->

Continuous-time algebraic Riccati equation via the matrix sign function.

## Details

- `care(A, B, Q, R)` solves `A^T X + X A - X B R^-1 B^T X + Q = 0` for the stabilizing symmetric `X`, the design equation of the linear-quadratic regulator.
- The method Newton-iterates the matrix sign function of the Hamiltonian `H = [[A, -B R^-1 B^T], [-Q, -A^T]]` and extracts `X` from its stable invariant subspace in real arithmetic, so no stabilizing initial gain is needed.
- `care(A, B, Q, R, S, E)` solves the generalized equation with cross weight `S` (n x m) and descriptor `E` (n x n); pass `[]` or `null` for `S = 0` or `E = I`.
- `A`, `Q`, `R` must be square, `B` must have `A`'s row count, and `R` must match `B`'s column count.

## Examples

### Basic Examples

The double-integrator case whose solution is `[[sqrt(3), 1], [1, sqrt(3)]]`:

```ts
care(
  [
    [0, 1],
    [0, 0],
  ],
  [[0], [1]],
  [
    [1, 0],
    [0, 1],
  ],
  [[1]]
).map((r) => r.map((v) => +v.toFixed(6)));
// => [[1.732051, 1], [1, 1.732051]]
```

## See Also

[`dare`](../d/dare.md) solves the discrete counterpart, [`dlyap`](../d/dlyap.md) the discrete Lyapunov equation, and [`icare`](../../control/i-k/icare.md) also returns the gain and closed-loop eigenvalues.
