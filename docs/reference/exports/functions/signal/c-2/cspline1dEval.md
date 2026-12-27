# cspline1dEval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/spline-filters/bspline-coefficients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/spline-filters/bspline-coefficients.ts)

**Surfaces:** functions export

**Usage**

```ts
cspline1dEval(cj: SignalInput, newx: SignalInput, dx?: number, x0?: number): number[]
```

**See Also:** [`cspline1d`](cspline1d.md) · [`cspline2d`](cspline2d.md) · [`gaussSpline`](../g-h/gaussSpline.md) · [`qspline1d`](../q/qspline1d.md) · [`qspline1dEval`](../q/qspline1dEval.md) · [`qspline2d`](../q/qspline2d.md) · [`smoothingSplineFilter`](../s-1/smoothingSplineFilter.md)
<!-- END GENERATED -->

Values of a cubic spline from its coefficients.

## Details

- `cspline1dEval(cj, newx, dx?, x0?)` evaluates the cubic spline with the coefficients `cspline1d` gave, at the points `newx = x0 + i · dx`, matching `scipy.signal.cspline1d_eval`.
- Outside the samples the spline continues by mirror symmetry.

## Examples

### Basic Examples

```ts
cspline1dEval(cspline1d([1, 2, 3, 2, 1]), [0.5]); // => [1.3975729389997833]
```

## See Also

[`cspline1d`](cspline1d.md) computes the coefficients.
