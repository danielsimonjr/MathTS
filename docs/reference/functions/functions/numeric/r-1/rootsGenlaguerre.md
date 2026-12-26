# rootsGenlaguerre

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/shifted-gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/shifted-gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
rootsGenlaguerre(n: number, alpha: number): GaussRule
```

**See Also:** [`rootsChebys`](rootsChebys.md) · [`rootsGegenbauer`](rootsGegenbauer.md) · [`rootsHermitenorm`](rootsHermitenorm.md) · [`rootsShChebyt`](rootsShChebyt.md) · [`rootsShChebyu`](../r-2/rootsShChebyu.md) · [`rootsShJacobi`](../r-2/rootsShJacobi.md) · [`rootsShLegendre`](../r-2/rootsShLegendre.md)
<!-- END GENERATED -->

Generalized Laguerre quadrature nodes.

## Details

- `rootsGenlaguerre(n, alpha)` returns `{ nodes, weights }` of the generalized Laguerre rule for `f(x) x^alpha e^(-x)` over `[0, Infinity)`, with `alpha > -1`; the plain Laguerre weight is `alpha = 0`.

## Examples

### Basic Examples

Three nodes with a linear weight:

```ts
rootsGenlaguerre(3, 1).nodes; // => [0.9358222275240878, 3.305407289332279, 7.758770483143634]
```

## See Also

[`rootsLaguerre`](rootsLaguerre.md) is the plain case, and [`gaussLaguerreIntegrate`](../g-h/gaussLaguerreIntegrate.md) applies the nodes directly.
