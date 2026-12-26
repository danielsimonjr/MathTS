# qspline1dEval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/spline-filters/bspline-coefficients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/spline-filters/bspline-coefficients.ts)

**Surfaces:** functions export

**Usage**

```ts
qspline1dEval(cj: SignalInput, newx: SignalInput, dx?: number, x0?: number): number[]
```

**See Also:** [`cspline1d`](../c-2/cspline1d.md) · [`cspline1dEval`](../c-2/cspline1dEval.md) · [`cspline2d`](../c-2/cspline2d.md) · [`gaussSpline`](../g-h/gaussSpline.md) · [`qspline1d`](qspline1d.md) · [`qspline2d`](qspline2d.md) · [`smoothingSplineFilter`](../s-1/smoothingSplineFilter.md)
<!-- END GENERATED -->

Values of a quadratic spline from its coefficients.

## Details

- `qspline1dEval(cj, newx, dx?, x0?)` evaluates the quadratic spline with the coefficients that `qspline1d` gave, at the points `x0 + i · dx`, matching `scipy.signal.qspline1d_eval`.
- Outside the samples the spline continues by mirror symmetry.

## Examples

### Basic Examples

```ts
qspline1dEval(qspline1d([1, 2, 3, 2, 1]), [0.5]); // => [1.4137821082233704]
```

## See Also

[`qspline1d`](qspline1d.md) computes the coefficients.
