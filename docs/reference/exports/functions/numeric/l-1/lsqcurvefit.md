# lsqcurvefit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/least-squares.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/least-squares.ts)

**Surfaces:** functions export

**Usage**

```ts
lsqcurvefit(f: (x: number, params: number[]) => number, x0: readonly number[], xdata: readonly number[], ydata: readonly number[], lb?: readonly (number | null | undefined)[], ub?: readonly (number | null | undefined)[], opts?: LsqnonlinOptions): MatlabLsqResult
```

**See Also:** [`curveFit`](../c-2/curveFit.md) · [`leastSquaresNonlinear`](leastSquaresNonlinear.md) · [`lsqLinear`](lsqLinear.md) · [`lsqlin`](lsqlin.md) · [`lsqnonlin`](../l-2/lsqnonlin.md) · [`minerr`](../m/minerr.md)
<!-- END GENERATED -->

Nonlinear least-squares curve fit with bounds (MATLAB `lsqcurvefit`).

## Details

- `lsqcurvefit(f, p0, xdata, ydata, lb?, ub?, opts?)` fits the model `f(x, p)` to the data by nonlinear least squares over the optional parameter box, running the `lsqnonlin` engine on the residuals `f(x_i, p) - y_i`.
- The result carries `x` (the parameters), `resnorm`, the residuals, `exitflag`, the Jacobian and iteration counts; the method, robust loss and tolerances ride on `opts`.

## Examples

### Basic Examples

Fit the line through `y = x^2` points:

```ts
lsqcurvefit((x, p) => p[0] * x + p[1], [0, 0], [0, 1, 2, 3], [0, 1, 4, 9]).x; // => [2.9999999916484676, -0.9999999844048894]
```

## See Also

[`lsqnonlin`](../l-2/lsqnonlin.md) takes residual functions directly, and [`curveFit`](../c-2/curveFit.md) returns the SciPy-shaped output.
