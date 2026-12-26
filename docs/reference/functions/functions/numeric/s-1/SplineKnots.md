# SplineKnots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/spline-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/spline-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
SplineKnots(spline: BSplineSurface): [number[], number[]]
SplineKnots(spline: BSpline | BSplineCurve | BSplineFunction): number[]
SplineKnots(spline: DescribedSpline): number[] | [number[], number[]]
```

**See Also:** [`SplineClosed`](SplineClosed.md) · [`SplineDegree`](SplineDegree.md) · [`SplineWeights`](SplineWeights.md)
<!-- END GENERATED -->

Read the knot vector of a spline.

## Details

- `SplineKnots(spline)` returns the full knot sequence; a surface answers a pair, one vector per axis.

## Examples

### Basic Examples

The clamped knots of the fitted spline:

```ts
const s = Spline2([0, 1, 2, 3, 4, 5, 6], [0, 1, 3.8, 9.2, 15.9, 25.2, 36.1], 2);
SplineKnots(s.spline); // => [0, 0, 0, 6, 6, 6]
```

## See Also

[`SplineDegree`](SplineDegree.md) and [`SplineWeights`](SplineWeights.md) read the other descriptors, and [`knt2brk`](../j-k/knt2brk.md) compresses the sequence.
