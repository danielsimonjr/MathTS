# coneprog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mathprog/cone-programming.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mathprog/cone-programming.ts)

**Surfaces:** functions export

**Usage**

```ts
coneprog(f: ProgramVector, cones: SecondOrderConeConstraint | readonly SecondOrderConeConstraint[], opts: ConeprogOptions = {}): ConeprogResult
```

**See Also:** [`conicOptimization`](conicOptimization.md) · [`secondOrderConeOptimization`](../s-1/secondOrderConeOptimization.md) · [`secondordercone`](../s-1/secondordercone.md) · [`semidefiniteOptimization`](../s-1/semidefiniteOptimization.md)
<!-- END GENERATED -->

Second-order cone programming (MATLAB `coneprog`).

## Details

- `coneprog(f, cones)` minimizes `f^T x` subject to the second-order cone constraints `‖A_i x - b_i‖ <= d_i^T x - gamma_i` built with [`secondordercone`](../s-1/secondordercone.md), plus optional linear constraints and bounds in `opts` (`A`, `b`, `Aeq`, `beq`, `lb`, `ub`).
- The result `{ x, fun, success, status, exitflag, lambda, nit }` reports the solution and the multipliers; an infeasible problem has `exitflag: -2` and an unbounded one `-3`, and `NaN` in the solution fields.
- All problem vectors must be finite; an empty `cones` list means an unbounded problem from the objective alone.

## Examples

### Basic Examples

Minimize `-x0 - x1` over the unit disk, which touches at `(1/sqrt(2), 1/sqrt(2))`:

```ts
const ball = secondordercone(
  [
    [1, 0],
    [0, 1],
  ],
  [0, 0],
  [0, 0],
  -1
);
coneprog([-1, -1], ball).x; // => [0.707106781186546, 0.707106781186546]
coneprog([-1, -1], ball).exitflag; // => 1
```

### Possible Issues

A linear objective without any cone on the box is unbounded:

```ts
coneprog([1, 0], []).exitflag; // => -3
```

## See Also

[`secondordercone`](../s-1/secondordercone.md) builds the constraints, [`conicOptimization`](conicOptimization.md) and [`semidefiniteOptimization`](../s-1/semidefiniteOptimization.md) are the Wolfram-style front ends, and [`fmincon`](../f-2/fmincon.md) handles general nonlinear programs.
