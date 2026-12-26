# lsqnonlin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/least-squares.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/least-squares.ts)

**Surfaces:** functions export

**Usage**

```ts
lsqnonlin(fun: (x: number[]) => number[], x0: readonly number[], lb?: readonly (number | null | undefined)[], ub?: readonly (number | null | undefined)[], opts: LsqnonlinOptions = {}): MatlabLsqResult
```

**See Also:** [`curveFit`](../c-2/curveFit.md) · [`leastSquaresNonlinear`](../l-1/leastSquaresNonlinear.md) · [`lsqLinear`](../l-1/lsqLinear.md) · [`lsqcurvefit`](../l-1/lsqcurvefit.md) · [`lsqlin`](../l-1/lsqlin.md) · [`minerr`](../m/minerr.md)
<!-- END GENERATED -->

Minimize the sum of squared residuals for a nonlinear model.

## Details

- `lsqnonlin(fun, x0, lb?, ub?, opts?)` minimizes `||fun(x)||_2^2` for the vector residual map over the optional box, by the trust-region (default), dogbox or Levenberg-Marquardt method of the module; `opts.method`, a robust `opts.loss`, an analytic `opts.jac` and the tolerances tune it.
- The result `{ x, resnorm, residual, exitflag, jacobian, iterations, nfev, success }` is the MATLAB shape.
- `curveFit` and [`lsqcurvefit`](../l-1/lsqcurvefit.md) wrap the same engine behind model signatures.

## Examples

### Basic Examples

```ts
lsqnonlin((x) => [x[0] - 1, x[0] + x[1] - 3], [0, 0]).x; // => [1.000000000294809, 1.9999999995576856]
```

## See Also

[`lsqcurvefit`](../l-1/lsqcurvefit.md) adds the data model, and [`lsqLinear`](../l-1/lsqLinear.md) is the linear special case.
