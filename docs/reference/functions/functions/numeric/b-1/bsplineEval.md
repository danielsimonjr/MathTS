# bsplineEval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/elementwise-and-fitting/bspline.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/elementwise-and-fitting/bspline.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bsplineEval(spline: SplineInput, xnew: number): number
bsplineEval(spline: SplineInput, xnew: readonly number[]): number[]
bsplineEval(spline: SplineInput, xnew: VectorMatrix): OutputMatrix
```

**See Also:** [`bsplineFit`](bsplineFit.md)
<!-- END GENERATED -->

Evaluation of a B-spline tuple in SciPy `tck` form.

## Details

- `bsplineEval(spline, xnew)` evaluates the B-spline `{ t, c, k }` (knot vector, coefficients, degree — the shape [`bsplineFit`](bsplineFit.md) returns) at `xnew`; the arguments are `(spline, x)`, in this order.
- A number `xnew` gives a number; an array gives one value per element, wrapped for matrix-like inputs.
- Evaluation is the de Boor recursion `sum_j N[j] * c[span - k + j]`, so a tuple of degree `k` over knots `t` covers only `[t[k], t[t.length - k - 1]]`; outside that range the result is undefined.

## Examples

### Basic Examples

```ts
const tck = bsplineFit([0, 1, 2, 3], [0, 1, 4, 9]);
bsplineEval(tck, 0.5); // => 0.25
bsplineEval(tck, [0.5, 1]); // => [0.25, 1]
```

## See Also

[`bsplineFit`](bsplineFit.md) builds the tuple this evaluates, and [`splev`](../s-2/splev.md) evaluates the same tuple with the MATLAB argument order `(x, tck)`.
