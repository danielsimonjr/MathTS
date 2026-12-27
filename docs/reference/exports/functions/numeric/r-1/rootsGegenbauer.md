# rootsGegenbauer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/shifted-gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/shifted-gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
rootsGegenbauer(n: number, alpha: number): GaussRule
```

**See Also:** [`rootsChebys`](rootsChebys.md) · [`rootsGenlaguerre`](rootsGenlaguerre.md) · [`rootsHermitenorm`](rootsHermitenorm.md) · [`rootsShChebyt`](rootsShChebyt.md) · [`rootsShChebyu`](../r-2/rootsShChebyu.md) · [`rootsShJacobi`](../r-2/rootsShJacobi.md) · [`rootsShLegendre`](../r-2/rootsShLegendre.md)
<!-- END GENERATED -->

Gauss-Gegenbauer (ultraspherical) nodes.

## Details

- `rootsGegenbauer(n, lambda)` returns `{ nodes, weights }` of the ultraspherical rule for `f(x) (1 - x^2)^(lambda - 1/2)` over `[-1, 1]`, with `lambda > -1/2`; the Legendre weight is the `lambda = 1/2` case.

## Examples

### Basic Examples

Legendre weights from `lambda = 0.5`:

```ts
rootsGegenbauer(3, 0.5); // => { nodes: [-0.7745966692414834, 0, 0.7745966692414834], weights: [0.5555555555555558, 0.8888888888888896, 0.5555555555555558] }
```

## See Also

[`rootsJacobi`](rootsJacobi.md) generalizes to asymmetric weights, and [`rootsLegendre`](rootsLegendre.md) is the plain form.
