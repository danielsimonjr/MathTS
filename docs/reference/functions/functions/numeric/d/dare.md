# dare

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/control-equations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/control-equations.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
dare<Values extends [AInput: NativeMatrixInput<number[][]>, BInput: NativeMatrixInput<number[][]>, QInput: NativeMatrixInput<number[][]>, RInput: NativeMatrixInput<number[][]>, SInput?: OptionalInput | undefined, EInput?: OptionalInput | undefined]>(...args: Values): Extract<Values[number], VectorMatrix> extends never ? number[][] : OutputMatrix
```

**See Also:** [`care`](../c-1/care.md) · [`dlyap`](dlyap.md)
<!-- END GENERATED -->

Discrete-time algebraic Riccati equation via a structured doubling or sign iteration.

## Details

- `dare(A, B, Q, R)` solves `A^T X A - X - A^T X B (R + B^T X B)^-1 B^T X A + Q = 0` for the stabilizing symmetric `X`, the discrete LQR design equation.
- `A`, `Q`, `R` must be square with `A`'s size, `B` must have `A`'s row count, and `R` must match `B`'s column count.
- The discrete counterpart of `care` differs in the dynamics: the LQR gain of the discrete system and its Kalman-filter dual fall out of the same `X`.

## Examples

### Basic Examples

The double-integrator discrete problem, whose solution is the diagonal `[[1, 0], [0, 2]]`:

```ts
dare(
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
// => [[1, 0], [0, 2]]
```

## See Also

[`care`](../c-1/care.md) solves the continuous equation, [`dlyap`](dlyap.md) the discrete Lyapunov one, and [`icare`](../../control/i-k/icare.md) the generalized Riccati with gain output.
