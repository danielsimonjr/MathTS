# fmincon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/constrained-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/constrained-solvers.ts)

**Surfaces:** functions export

**Usage**

```ts
fmincon(fun: (x: number[]) => number, x0: readonly number[], opts: FminconOptions = {}): OptimizeResult
```

**See Also:** [`fminCobyla`](../f-1/fminCobyla.md) · [`fminSlsqp`](../f-1/fminSlsqp.md) · [`fseminf`](fseminf.md)
<!-- END GENERATED -->

Constrained nonlinear minimization (MATLAB `fmincon`).

## Details

- `fmincon(fun, x0, opts)` minimizes the scalar objective subject to the linear constraints `A x <= b` and `Aeq x = beq`, the bounds `lb <= x <= ub`, and the nonlinear `c(x) <= 0` and `ceq(x) = 0` declared in `opts`.
- The solver blends interior-point and SQP steps on the active set, so the returned point satisfies the KKT conditions to the tolerance, and `opts` also carries the objective and constraint Jacobians, tolerances and iteration budget.
- An initial point outside the bounds is projected in before the first step.

## Examples

### Basic Examples

Minimize `x0^2 + x1^2` under the half-space `x0 <= x1`:

```ts
fmincon((x) => x[0] * x[0] + x[1] * x[1], [1, 1], {
  A: [[1, -1]],
  b: [1],
  lb: [-1, -1],
  ub: [1, 1],
}).x;
// => [1.3114620500687124e-11, 1.3114620500687124e-11]
```

## See Also

[`fminCobyla`](../f-1/fminCobyla.md) handles discontinuous constraints, [`fminSlsqp`](../f-1/fminSlsqp.md) is the SciPy-style SQP form, and [`convexOptimization`](../c-1/convexOptimization.md) demands convexity but certifies global optimality.
