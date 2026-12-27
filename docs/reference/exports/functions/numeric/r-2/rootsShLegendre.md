# rootsShLegendre

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/shifted-gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/shifted-gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
rootsShLegendre(n: number): GaussRule
```

**See Also:** [`rootsChebys`](../r-1/rootsChebys.md) · [`rootsGegenbauer`](../r-1/rootsGegenbauer.md) · [`rootsGenlaguerre`](../r-1/rootsGenlaguerre.md) · [`rootsHermitenorm`](../r-1/rootsHermitenorm.md) · [`rootsShChebyt`](../r-1/rootsShChebyt.md) · [`rootsShChebyu`](rootsShChebyu.md) · [`rootsShJacobi`](rootsShJacobi.md)
<!-- END GENERATED -->

Shifted Legendre rul
e on [0, 1].

## Details

- `rootsShLegendre(n)` returns the nodes and weights of the shifted Legendre rule — the Legendre polynomial in `[0, 1]` — used for probability-weighted integrals on the unit interval.

## Examples

### Basic Examples

```ts
rootsShLegendre(3).nodes; // => [0.1127016653792583, 0.5, 0.8872983346207417]
```

## See Also

[`rootsLegendre`](../r-1/rootsLegendre.md) is the [-1, 1] rule, and [`rootsShJacobi`](rootsShJacobi.md) adds the edge weights.
