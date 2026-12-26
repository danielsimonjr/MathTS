# minimizeResult

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/minimize-dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/minimize-dispatch.ts)

**Surfaces:** functions export

**Usage**

```ts
minimizeResult(f: (x: number[]) => number, x0: readonly number[], opts: MinimizeDispatchOptions = {}): OptimizeResult
```

**See Also:** [`fminsearch`](../f-2/fminsearch.md)
<!-- END GENERATED -->

SciPy-style method-dispatching minimizer (SciPy `minimize`).

## Details

- `minimizeResult(f, x0, opts?)` runs one of the 13 SciPy optimization methods on a scalar objective and always returns a standardized `OptimizeResult` ({ x, fun, success, nit, nfev, ... }); with `opts.method` omitted, it mirrors `scipy.optimize.minimize` — `'SLSQP'` when `constraints` are supplied, `'L-BFGS-B'` when `bounds` are, `'BFGS'` otherwise.
- `opts.grad`, `opts.hess`/`opts.hessp` carry the derivatives, `opts.bounds` the box, and `opts.tol`/`opts.maxIter` the tolerances and budget.

## Examples

### Basic Examples

The unconstrained default (BFGS) on a scalar parabola:

```ts
minimizeResult((x) => (x - 2) ** 2, [0]).x; // => [2]
```

## See Also

[`minimizeScalar`](minimizeScalar.md) handles the strictly 1-D case, and [`fmincon`](../f-2/fmincon.md) the constrained MATLAB form.
