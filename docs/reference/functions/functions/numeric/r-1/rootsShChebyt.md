# rootsShChebyt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/shifted-gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/shifted-gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
rootsShChebyt(n: number): GaussRule
```

**See Also:** [`rootsChebys`](rootsChebys.md) · [`rootsGegenbauer`](rootsGegenbauer.md) · [`rootsGenlaguerre`](rootsGenlaguerre.md) · [`rootsHermitenorm`](rootsHermitenorm.md) · [`rootsShChebyu`](../r-2/rootsShChebyu.md) · [`rootsShJacobi`](../r-2/rootsShJacobi.md) · [`rootsShLegendre`](../r-2/rootsShLegendre.md)
<!-- END GENERATED -->

Shifted first-kind Chebyshev rule on [0, 1].

## Details

- `rootsShChebyt(n)` returns the nodes and weights of the shifted Chebyshev rule with weight `1 / sqrt(x - x^2)` on `[0, 1]`; the three-point nodes sit at the half-shifted cosines.

## Examples

### Basic Examples

```ts
rootsShChebyt(3).nodes; // => [0.06698729810778065, 0.5, 0.9330127018922194]
```

## See Also

[`rootsChebyshevT`](rootsChebyshevT.md) is the unshifted variant, and [`rootsShChebyu`](../r-2/rootsShChebyu.md) the second kind.
