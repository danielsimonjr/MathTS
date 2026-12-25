# GuidedFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/bayesian-and-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/bayesian-and-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
GuidedFilter(input: readonly number[], opts?: GuidedFilterOptions): number[]
GuidedFilter(input: readonly (readonly number[])[], opts?: GuidedFilterOptions): number[][]
```

**See Also:** [`BayesianMaximization`](../b-1/BayesianMaximization.md) · [`BayesianMinimization`](../b-1/BayesianMinimization.md) · [`SpherePoints`](../s-1/SpherePoints.md) · [`bayesianMaximization`](../b-1/bayesianMaximization-2.md) · [`bayesianMinimization`](../b-1/bayesianMinimization-2.md) · [`guidedFilter`](guidedFilter-2.md) · [`spherePoints`](../s-2/spherePoints-2.md)
<!-- END GENERATED -->

Edge-preserving guided filter (Mathematica `GuidedFilter`).

## Details

- `GuidedFilter(input, opts?)` runs the O(N) guided filter of He, Sun and Tang 2013 on a 1-D signal or a 2-D grayscale image, preserving the edges the guide image carries.
- Self-guided by default; `opts.guide` of identical shape steers the filter, `opts.radius` (default `2`) sets the window and `opts.eps` (default `0.01`) the ridge regularization.
- The output matches the input's shape, flat or matrix.

## Examples

### Basic Examples

A linear ramp stays a ramp:

```ts
GuidedFilter([1, 2, 3, 4, 5], { radius: 1 }).map((v) => Math.round(v * 1e6) / 1e6); // => [1.017005, 1.998516, 3, 4.001484, 4.982995]
```

## See Also

[`guidedFilter`](guidedFilter-2.md) is the same function at the SciPy-named spelling, and the spline smoothers [`csaps`](../c-1/csaps.md) and [`spaps`(../s-2/spaps.md) trade edges for smoothness.
