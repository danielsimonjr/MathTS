# dlyap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/control-equations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/control-equations.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
dlyap<Values extends [AInput: EquationInput, QInput: EquationInput, CInput?: OptionalInput, EInput?: OptionalInput]>(...args: Values): Extract<Values[number], VectorMatrix> extends never ? number[][] : OutputMatrix
```

**See Also:** [`care`](../c-1/care.md) · [`dare`](dare.md)
<!-- END GENERATED -->

Discrete-time algebraic Lyapunov equation.

## Details

- `dlyap(A, Q)` solves `A X A^T - X + Q = 0` for the symmetric `X`, the covariance propagation equation of a stable discrete linear system, by the exact Kronecker-product linear solve.
- `A` and `Q` must be square of the same size; the dense solve costs `O(n^6)`, which suits the small matrices this targets.
- The continuous-time form is `lyap` of the core; `dare` adds the Riccati cross term.

## Examples

### Basic Examples

For `A = 0.5 I` the solution doubles `Q`:

```ts
dlyap(
  [
    [0.5, 0],
    [0, 0.5],
  ],
  [
    [1, 0],
    [0, 1],
  ]
).map((r) => r.map((v) => +v.toFixed(6))); // => [[1.333333, 0], [0, 1.333333]]
```

## See Also

[`dare`](dare.md) and [`icare`](../../control/i-k/icare.md) carry the Riccati terms, and [`lyap`](../../factories/i-l/lyap.md) of the core package solves the continuous equation.
