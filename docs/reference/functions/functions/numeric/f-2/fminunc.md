# fminunc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/unconstrained.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/unconstrained.ts)

**Surfaces:** functions export

**Usage**

```ts
fminunc(fun: (x: number[]) => number, x0: readonly number[], opts: FminuncOptions = {}): OptimizeResult
```

**See Also:** [`fminCg`](../f-1/fminCg.md) · [`fminLbfgsB`](../f-1/fminLbfgsB.md) · [`fminNcg`](../f-1/fminNcg.md) · [`fminPowell`](../f-1/fminPowell.md) · [`fminTnc`](../f-1/fminTnc.md)
<!-- END GENERATED -->

Unconstrained nonlinear minimization (MATLAB `fminunc`).

## Details

- `fminunc(fun, x0, opts?)` minimizes the smooth objective with one of three algorithms: `'quasi-newton'` (BFGS with strong Wolfe lines, the default), `'trust-region'` (Newton with an analytic `opts.hess`/`opts.hessp`, exact or Steihaug-Toint dogleg), or `'l-bfgs'`.
- `opts.grad` supplies the analytic gradient, `opts.tol` the gradient-norm tolerance (default `1e-6`) and `opts.maxIter` (default `400`) the budget.
- Supplying a Hessian switches the default algorithm to `'trust-region'`; the result is an `OptimizeResult` tagged with the method that ran.

## Examples

### Basic Examples

```ts
fminunc((x) => (x[0] - 2) ** 2, [0]).x; // => [2]
```

The trust-region Newton path uses the Hessian:

```ts
fminunc((x) => (x[0] - 2) ** 2 + (x[1] + 1) ** 2, [0, 0], {
  algorithm: 'trust-region',
  hess: () => [
    [2, 0],
    [0, 2],
  ],
}).success; // => true
```

## See Also

[`fminsearch`](fminsearch.md) is derivative-free, [`bfgs`](../b-1/bfgs.md) is the plain BFGS form, and [`fmincon`](fmincon.md) adds constraints.
