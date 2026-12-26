# fminSlsqp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/constrained-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/constrained-solvers.ts)

**Surfaces:** functions export

**Usage**

```ts
fminSlsqp(func: (x: number[]) => number, x0: readonly number[], opts: FminSlsqpOptions = {}): OptimizeResult
```

**See Also:** [`fminCobyla`](fminCobyla.md) · [`fmincon`](../f-2/fmincon.md) · [`fseminf`](../f-2/fseminf.md)
<!-- END GENERATED -->

Sequential least-squares programming minimization (SciPy `fmin_slsqp`).

## Details

- `fminSlsqp(func, x0, opts?)` solves the nonlinear program by the SLSQP method: each iteration solves a quadratic program over a linearized constraint set with a BFGS model of the Lagrangian (an analytic `opts.hess` replaces the estimate), then steps.
- Equality (`opts.eqcons` or `{ type: 'eq', fun }`) and inequality (`opts.ieqcons`, SciPy `>= 0` convention) constraints, box `opts.bounds`, the analytic gradient `opts.fprime`, tolerances and the iteration budget complete the options.
- An `OptimizeResult` rides out with `x`, `fx`, the KKT `status` and the iteration count.

## Examples

### Basic Examples

```ts
fminSlsqp((x) => (x[0] - 1) ** 2, [-2]).x; // => [1.0000000000000004]
```

An inequality constraint pulls the result onto the allowed edge:

```ts
fminSlsqp((x) => (x[0] - 1) ** 2 + (x[1] - 1) ** 2, [0, 0], {
  ieqcons: [(x) => 1 - Math.abs(x[0] - x[1])],
}).x;
// => [0.9999999999868854, 0.9999999999868854]
```

## See Also

[`fmincon`](../f-2/fmincon.md) is the MATLAB-shaped equivalent, [`fminCobyla`](fminCobyla.md) works without gradients, and [`convexOptimization`](../c-1/convexOptimization.md) certifies global minima.
