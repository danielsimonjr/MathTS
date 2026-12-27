# spherePoints

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/bayesian-and-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/bayesian-and-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
spherePoints(n: number): [number, number, number][]
```

**See Also:** [`BayesianMaximization`](../b-1/BayesianMaximization.md) · [`BayesianMinimization`](../b-1/BayesianMinimization.md) · [`GuidedFilter`](../g-h/GuidedFilter.md) · [`SpherePoints`](../s-1/SpherePoints.md) · [`bayesianMaximization`](../b-1/bayesianMaximization-2.md) · [`bayesianMinimization`](../b-1/bayesianMinimization-2.md) · [`guidedFilter`](../g-h/guidedFilter-2.md)
<!-- END GENERATED -->

Evenly distributed points on the unit sphere.

## Details

- `spherePoints(n)` returns `n` representative points on the unit sphere in symmetric clusters (tetrahedral for 4), deterministic across calls.
- `SpherePoints` is this function at the Mathematica-named spelling.

## Examples

### Basic Examples

```ts
spherePoints(4)[0]; // => [0.5773502691896258, 0.5773502691896258, 0.5773502691896258]
```

## See Also

[`griddatan`](../g-h/griddatan.md) samples arbitrary scattered sets, and [`SpherePoints`](../s-1/SpherePoints.md) is the same function capitalized.
