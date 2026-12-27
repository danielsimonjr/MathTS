# fminCobyla

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/constrained-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/constrained-solvers.ts)

**Surfaces:** functions export

**Usage**

```ts
fminCobyla(func: (x: number[]) => number, x0: readonly number[], opts: FminCobylaOptions = {}): OptimizeResult
```

**See Also:** [`fminSlsqp`](fminSlsqp.md) · [`fmincon`](../f-2/fmincon.md) · [`fseminf`](../f-2/fseminf.md)
<!-- END GENERATED -->

Derivative-free constrained minimization by COBYLA (SciPy `fmin_cobyla`).

## Details

- `fminCobyla(func, x0, opts?)` optimizes with linear trust-region approximations: `n + 1` simplex points build a local linear model, the quadratic trust-region subproblem picks the step, and the radius shrinks from `opts.rhobeg` (default `1`) down to `opts.rhoend` (default `1e-4`).
- The inequality constraints ride on `opts.cons` (alias `constraints`, SciPy `ineq` convention `c(x) >= 0`), with optional box `bounds`, budget `opts.maxfun` and the violation tolerance `opts.catol` — no gradient calls ever happen.
- The result is an `OptimizeResult` whose `maxcv` reports the constraint violation of the returned point.

## Examples

### Basic Examples

Minimize the quadratic on the plane `|x0 - x1| <= 1`:

```ts
const r = fminCobyla((x) => (x[0] - 1) ** 2 + (x[1] - 1) ** 2, [0, 0], {
  constraints: { type: 'ineq', fun: (x) => 1 - Math.abs(x[0] - x[1]) },
});
r.x; // => [0.999946591385801, 0.999946591385801]
r.success; // => true
```

## See Also

[`fmincon`](../f-2/fmincon.md) and [`fminSlsqp`](fminSlsqp.md) use gradients and smoother models, and [`fminPowell`](fminPowell.md) is the unconstrained derivative-free alternative.
