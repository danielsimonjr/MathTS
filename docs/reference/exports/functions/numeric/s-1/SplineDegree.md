# SplineDegree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/spline-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/spline-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
SplineDegree(spline: BSplineSurface): [number, number]
SplineDegree(spline: BSpline | BSplineCurve | BSplineFunction): number
SplineDegree(spline: DescribedSpline): number | [number, number]
```

**See Also:** [`SplineClosed`](SplineClosed.md) · [`SplineKnots`](SplineKnots.md) · [`SplineWeights`](SplineWeights.md)
<!-- END GENERATED -->

Read the degree of a spline.

## Details

- `SplineDegree(spline)` returns the polynomial degree; a surface answers a pair per axis.

## Examples

### Basic Examples

```ts
const s = Spline2([0, 1, 2, 3, 4, 5, 6], [0, 1, 3.8, 9.2, 15.9, 25.2, 36.1], 2);
SplineDegree(s.spline); // => 2
```

## See Also

[`SplineKnots`](SplineKnots.md) and [`SplineClosed`](SplineClosed.md) read the other descriptors.
