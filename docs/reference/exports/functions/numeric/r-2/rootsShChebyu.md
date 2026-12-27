# rootsShChebyu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/shifted-gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/shifted-gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
rootsShChebyu(n: number): GaussRule
```

**See Also:** [`rootsChebys`](../r-1/rootsChebys.md) · [`rootsGegenbauer`](../r-1/rootsGegenbauer.md) · [`rootsGenlaguerre`](../r-1/rootsGenlaguerre.md) · [`rootsHermitenorm`](../r-1/rootsHermitenorm.md) · [`rootsShChebyt`](../r-1/rootsShChebyt.md) · [`rootsShJacobi`](rootsShJacobi.md) · [`rootsShLegendre`](rootsShLegendre.md)
<!-- END GENERATED -->

Shifted second-kind
Chebyshev rule on [0, 1].

## Details

- `rootsShChebyu(n)` returns the nodes and weights of the shifted second-kind rule with weight `sqrt(x - x^2)` on `[0, 1]`.

## Examples

### Basic Examples

```ts
rootsShChebyu(3).nodes; // => [0.14644660940672627, 0.5, 0.8535533905932737]
```

## See Also

[`rootsChebyshevU`](../r-1/rootsChebyshevU.md) is the unshifted variant, and [`rootsShChebyt`](../r-1/rootsShChebyt.md) the first kind.
