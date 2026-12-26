# fminPowell

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/unconstrained.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/unconstrained.ts)

**Surfaces:** functions export

**Usage**

```ts
fminPowell(f: (x: number[]) => number, x0: readonly number[], opts: FminPowellOptions = {}): OptimizeResult
```

**See Also:** [`fminCg`](fminCg.md) · [`fminLbfgsB`](fminLbfgsB.md) · [`fminNcg`](fminNcg.md) · [`fminTnc`](fminTnc.md) · [`fminunc`](../f-2/fminunc.md)
<!-- END GENERATED -->

Powell's conjugate-direction minimization, derivative-free (SciPy `fmin_powell`).

## Details

- `fminPowell(f, x0, opts?)` minimizes the objective by cycling 1-D Brent line searches along a set of conjugate directions, refreshed each sweep from the accumulated progress — no gradient, no Hessian.
- `opts.xtol`/`ftol`/`tol` set the tolerances, `opts.maxiter`/`maxfev` the budgets, `opts.direc` the starting directions, and optional `opts.bounds` clip the iterates.
- The result is an `OptimizeResult` like the other SciPy-form solvers.

## Examples

### Basic Examples

```ts
const r = fminPowell((x) => (x[0] - 2) ** 2 + (x[1] + 1) ** 2, [0, 0]);
r.x; // => [2, -1]
r.success; // => true
```

## See Also

[`fminsearch`](../f-2/fminsearch.md) runs Nelder-Mead instead, [`fminLbfgsB`](fminLbfgsB.md) uses gradients on boxes, and [`fminbnd`](fminbnd.md) is the one-direction case.
