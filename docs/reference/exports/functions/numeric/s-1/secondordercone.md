# secondordercone

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mathprog/cone-programming.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mathprog/cone-programming.ts)

**Surfaces:** functions export

**Usage**

```ts
secondordercone(A: ProgramMatrix, b: ProgramVector, d: ProgramVector, gamma: number): SecondOrderConeConstraint
```

**See Also:** [`coneprog`](../c-1/coneprog.md) · [`conicOptimization`](../c-1/conicOptimization.md) · [`secondOrderConeOptimization`](secondOrderConeOptimization.md) · [`semidefiniteOptimization`](semidefiniteOptimization.md)
<!-- END GENERATED -->

Build a second-order cone constraint for a conic optimization problem.

## Details

- `secondordercone(A, b, d, gamma)` builds the constraint `‖A x - b‖2 <= d^T x - gamma` for [`coneprog`](../c-1/coneprog.md): the `2`-norm distance `A x - b` from `b` is bounded by the linear form of `d` minus the constant `gamma`.
- The returned constraint object carries `A`, `b`, `d`, `gamma`; `coneprog` reads them by instance, so a plain object with the same fields is rejected.
- A unit-ball example: `A = I`, `b = 0`, `d = 0`, `gamma = -1` encodes `‖x‖2 <= 1`.

## Examples

### Basic Examples

The plane unit ball as a cone constraint:

```ts
secondordercone(
  [
    [1, 0],
    [0, 1],
  ],
  [0, 0],
  [0, 0],
  -1
); // => { A: [[1, 0], [0, 1]], b: [0, 0], d: [0, 0], gamma: -1 }
```

## See Also

[`coneprog`](../c-1/coneprog.md) optimizes subject to these constraints.
