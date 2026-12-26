# guidedFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/bayesian-and-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/bayesian-and-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
guidedFilter(input: readonly number[], opts?: GuidedFilterOptions): number[]
guidedFilter(input: readonly (readonly number[])[], opts?: GuidedFilterOptions): number[][]
guidedFilter(input: readonly number[] | readonly (readonly number[])[], opts: GuidedFilterOptions = {}): number[] | number[][]
```

**See Also:** [`BayesianMaximization`](../b-1/BayesianMaximization.md) · [`BayesianMinimization`](../b-1/BayesianMinimization.md) · [`GuidedFilter`](GuidedFilter.md) · [`SpherePoints`](../s-1/SpherePoints.md) · [`bayesianMaximization`](../b-1/bayesianMaximization-2.md) · [`bayesianMinimization`](../b-1/bayesianMinimization-2.md) · [`spherePoints`](../s-2/spherePoints-2.md)
<!-- END GENERATED -->

Edge-preserving guided filter (Mathematica `guidedFilter`).

## Details

- `guidedFilter(input, opts?)` runs the O(N) guided filter of He, Sun and Tang 2013 on a 1-D signal or a 2-D grayscale image, preserving the edges the guide image carries.
- Self-guided by default; `opts.guide` of identical shape steers the filter, `opts.radius` (default `2`) sets the window and `opts.eps` (default `0.01`) the ridge regularization.
- The output matches the input's shape, flat or matrix.

## Examples

### Basic Examples

A linear ramp stays a ramp:

```ts
guidedFilter([1, 2, 3, 4, 5], { radius: 1 }).map((v) => Math.round(v * 1000) / 1000); // => [1.017, 1.999, 3, 4.001, 4.983]
```

## See Also

[`guidedFilter`](guidedFilter-2.md) is the same function at the SciPy-named spelling, and the spline smoothers [`csaps`](../c-1/csaps.md) and [`spaps`(../s-2/spaps.md) trade edges for smoothness.
