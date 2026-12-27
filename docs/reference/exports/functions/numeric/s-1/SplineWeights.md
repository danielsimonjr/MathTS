# SplineWeights

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/spline-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/spline-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
SplineWeights(spline: BSplineSurface): number[][]
SplineWeights(spline: BSpline | BSplineCurve | BSplineFunction): number[]
SplineWeights(spline: DescribedSpline): number[] | number[][]
```

**See Also:** [`SplineClosed`](SplineClosed.md) · [`SplineDegree`](SplineDegree.md) · [`SplineKnots`](SplineKnots.md)
<!-- END GENERATED -->

Read the basis weights of a spline.

## Details

- `SplineWeights(spline)` returns the positive weights of the (possibly rational) spline; a plain polynomial spline answers all ones.

## Examples

### Basic Examples

All ones on a plain fit:

```ts
const s = Spline2([0, 1, 2, 3, 4, 5, 6], [0, 1, 3.8, 9.2, 15.9, 25.2, 36.1], 2);
SplineWeights(s.spline); // => [1, 1, 1]
```

## See Also

[`SplineKnots`](SplineKnots.md) and [`SplineDegree`](SplineDegree.md) read the other descriptors, and [`rsmak`](../r-2/rsmak.md) presets rational weights.
