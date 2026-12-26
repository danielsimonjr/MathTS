# leastSquaresNonlinear

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/least-squares.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/least-squares.ts)

**Surfaces:** functions export

**Usage**

```ts
leastSquaresNonlinear(fun: (x: number[]) => number[], x0: readonly number[], opts: LeastSquaresNonlinearOptions = {}): OptimizeResult
```

**See Also:** [`curveFit`](../c-2/curveFit.md) · [`lsqLinear`](lsqLinear.md) · [`lsqcurvefit`](lsqcurvefit.md) · [`lsqlin`](lsqlin.md) · [`lsqnonlin`](../l-2/lsqnonlin.md) · [`minerr`](../m/minerr.md)
<!-- END GENERATED -->

Plain nonlinear least-squares engine.

## Details

- `leastSquaresNonlinear(fun, x0, opts?)` minimizes the squared norm of the residual map `fun` with the trust-region family — TRF by default, `'dogbox'` and `'lm'` selectable — without bounds.
- An analytic `opts.jac` replaces the finite-difference Jacobian; `opts.tol` (default `1e-8`) and `opts.maxIter` bound the run, and the robust `opts.loss` reweights outliers.
- `lsqnonlin` is the MATLAB-shaped wrapper; this is the bare engine.

## Examples

### Basic Examples

```ts
leastSquaresNonlinear((x) => [x[0] - 1], [0]).x; // => [0.9999999999630164]
```

## See Also

[`lsqnonlin`](../l-2/lsqnonlin.md) and [`lsqcurvefit`](../l-1/lsqcurvefit.md) add the MATLAB interface, and [`curveFit`](../c-2/curveFit.md) the SciPy shape.
