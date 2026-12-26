# curveFit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/least-squares.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/least-squares.ts)

**Surfaces:** functions export

**Usage**

```ts
curveFit(f: (x: number, params: number[]) => number, xdata: readonly number[], ydata: readonly number[], p0: readonly number[], opts: CurveFitOptions = {}): CurveFitResult
```

**See Also:** [`leastSquaresNonlinear`](../l-1/leastSquaresNonlinear.md) · [`lsqLinear`](../l-1/lsqLinear.md) · [`lsqcurvefit`](../l-1/lsqcurvefit.md) · [`lsqlin`](../l-1/lsqlin.md) · [`lsqnonlin`](../l-2/lsqnonlin.md) · [`minerr`](../m/minerr.md)
<!-- END GENERATED -->

Nonlinear least-squares curve fit (SciPy `curve_fit`).

## Details

- `curveFit(f, xdata, ydata, p0, opts?)` fits the model `f(x, params)` to the observations by minimizing the residuals with trust-region or Levenberg-Marquardt least squares from the guess `p0`, returning `{ popt, pcov, infodict, mesg, ier, success }`.
- `opts.sigma` holds per-point standard deviations (1-D) or an m-by-m covariance, whitened into the residual; `absSigma` (default `false`) treats a 1-D `sigma` as an absolute scale for the covariance instead of a relative one.
- Weighting, covariance scaling, bounds, method, loss and tolerances sit in `opts`; `m` must equal the `ydata` length and every value must be finite.

## Examples

### Basic Examples

Fit the line `y = p0 x + p1`, which recovers `(3, -1)` up to convergence:

```ts
curveFit((x, p) => p[0] * x + p[1], [0, 1, 2, 3], [0, 1, 4, 9], [1, 0]).popt; // => [2.9999999920285374, -0.9999999858406501]
```

The covariance of the estimate:

```ts
curveFit((x, p) => p[0] * x + p[1], [0, 1, 2, 3], [0, 1, 4, 9], [1, 0]).pcov;
// => [[0.4000000000266442, -0.6000000000372377], [-0.6000000000372376, 1.400000000041405]]
```

## See Also

[`fitCurve`](../f-1/fitCurve.md) fits named MATLAB models over the same data, [`leastSquaresNonlinear`](../l-1/leastSquaresNonlinear.md) is the plain least-squares engine, and [`genfit`](../g-h/genfit.md) is the Mathcad form.
