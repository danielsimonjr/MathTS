# SpherePoints

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/bayesian-and-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/bayesian-and-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
SpherePoints(n: number): [number, number, number][]
```

**See Also:** [`BayesianMaximization`](../b-1/BayesianMaximization.md) · [`BayesianMinimization`](../b-1/BayesianMinimization.md) · [`GuidedFilter`](../g-h/GuidedFilter.md) · [`bayesianMaximization`](../b-1/bayesianMaximization-2.md) · [`bayesianMinimization`](../b-1/bayesianMinimization-2.md) · [`guidedFilter`](../g-h/guidedFilter-2.md) · [`spherePoints`](../s-2/spherePoints-2.md)
<!-- END GENERATED -->

Evenly distributed points on the unit sphere.

## Details

- `SpherePoints(n)` returns `n` representative points on the unit sphere, arranged in symmetric clusters (tetrahedral for `n = 4`, cube corners for `n = 8`, and so on) with unit norm.
- The points are deterministic; `spherePoints`, the lowercase export, evaluates the same function.

## Examples

### Basic Examples

The tetrahedral four:

```ts
SpherePoints(4)[0]; // => [0.5773502691896258, 0.5773502691896258, 0.5773502691896258]
```

## See Also

[`griddatan`](../g-h/griddatan.md) samples arbitrary scattered sets, and this function seeds multi-start searches over the sphere.
