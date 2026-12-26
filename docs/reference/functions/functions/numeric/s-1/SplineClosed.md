# SplineClosed

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/spline-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/spline-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
SplineClosed(spline: BSplineSurface): [boolean, boolean]
SplineClosed(spline: BSpline | BSplineCurve | BSplineFunction): boolean
SplineClosed(spline: DescribedSpline): boolean | [boolean, boolean]
```

**See Also:** [`SplineDegree`](SplineDegree.md) · [`SplineKnots`](SplineKnots.md) · [`SplineWeights`](SplineWeights.md)
<!-- END GENERATED -->

Read the closure flag of a spline.

## Details

- `SplineClosed(spline)` reports whether the B-spline wraps at its end knot (the periodic boundary condition); a surface answers a pair, one flag per axis.

## Examples

### Basic Examples

A plain fit is not closed:

```ts
const s = Spline2([0, 1, 2, 3, 4, 5, 6], [0, 1, 3.8, 9.2, 15.9, 25.2, 36.1], 2);
SplineClosed(s.spline); // => false
```

## See Also

[`SplineDegree`](SplineDegree.md), [`SplineKnots`](SplineKnots.md) and [`SplineWeights`](SplineWeights.md) read the other descriptors.
