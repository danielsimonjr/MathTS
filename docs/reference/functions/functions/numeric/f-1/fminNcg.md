# fminNcg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/unconstrained.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/unconstrained.ts)

**Surfaces:** functions export

**Usage**

```ts
fminNcg(f: (x: number[]) => number, x0: readonly number[], opts: FminNcgOptions = {}): OptimizeResult
```

**See Also:** [`fminCg`](fminCg.md) · [`fminLbfgsB`](fminLbfgsB.md) · [`fminPowell`](fminPowell.md) · [`fminTnc`](fminTnc.md) · [`fminunc`](../f-2/fminunc.md)
<!-- END GENERATED -->

Newton-CG minimization with truncated inner conjugate gradients (SciPy `fmin_ncg`).

## Details

- `fminNcg(f, x0, opts?)` runs the line-search Newton-CG method: each outer iteration solves the Newton system by a truncated inner conjugate gradient — using `opts.hess`/`opts.hessp` or directional finite differences of the gradient — followed by a strong Wolfe line search.
- `opts.grad` (alias `jac`) supplies the analytic gradient, `opts.avextol`/`gtol`/`tol` the tolerance, and `opts.maxiter` the budget.
- The Hessian product needs no full matrix, so the method handles objectives too large for a dense Hessian.

## Examples

### Basic Examples

```ts
const r = fminNcg((x) => (x[0] - 2) ** 2 + (x[1] + 1) ** 2, [0, 0], {
  hess: () => [
    [2, 0],
    [0, 2],
  ],
});
r.x; // => [2.000000000010439, -0.9999999999868854]
```

## See Also

[`fminCg`](fminCg.md) drops the Hessian, [`bfgs`](../b-1/bfgs.md) approximates it, and [`fmincon`](../f-2/fmincon.md) adds constraints.
