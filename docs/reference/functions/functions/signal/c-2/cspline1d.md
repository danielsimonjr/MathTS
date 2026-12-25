# cspline1d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spline-filters/bspline-coefficients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spline-filters/bspline-coefficients.ts)

**Surfaces:** functions export

**Usage**

```ts
cspline1d(signal: SignalInput, lamb = 0): number[]
```

**See Also:** [`cspline1dEval`](cspline1dEval.md) · [`cspline2d`](cspline2d.md) · [`gaussSpline`](../g-h/gaussSpline.md) · [`qspline1d`](../q/qspline1d.md) · [`qspline1dEval`](../q/qspline1dEval.md) · [`qspline2d`](../q/qspline2d.md) · [`smoothingSplineFilter`](../s-1/smoothingSplineFilter.md)
<!-- END GENERATED -->

Cubic B-spline coefficients of equidistant samples.

## Details

- `cspline1d(signal, lamb?)` computes the spline coefficients of the cubic B-spline through the samples, matching `scipy.signal.cspline1d`; the samples are mirrored at both ends.
- `lamb > 0` smooths the samples (SciPy 1.18.1 approximates its start values there, and takes unstable poles below `lamb < 1 / 24`).

## Examples

### Basic Examples

```ts
cspline1d([1, 2, 3, 2, 1]); // => [0.8177681803786863, 1.9092017328042012, 3.5454248884045105, 1.909098713577761, 0.8181802572844481]
```

## See Also

[`cspline1dEval`](cspline1dEval.md) evaluates the spline from these coefficients.
