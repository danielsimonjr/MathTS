# rootsHermitenorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/shifted-gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/shifted-gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
rootsHermitenorm(n: number): GaussRule
```

**See Also:** [`rootsChebys`](rootsChebys.md) · [`rootsGegenbauer`](rootsGegenbauer.md) · [`rootsGenlaguerre`](rootsGenlaguerre.md) · [`rootsShChebyt`](rootsShChebyt.md) · [`rootsShChebyu`](../r-2/rootsShChebyu.md) · [`rootsShJacobi`](../r-2/rootsShJacobi.md) · [`rootsShLegendre`](../r-2/rootsShLegendre.md)
<!-- END GENERATED -->

Normalized Hermite quadrature nodes (SciPy `roots_hermitenorm`).

## Details

- `rootsHermitenorm(n)` returns the nodes and weights of the probabilists' Hermite rule for `exp(-x^2/2) f(x)` over the whole line — the normalized-weight variant behind expectation integrals.

## Examples

### Basic Examples

Three normalized nodes:

```ts
rootsHermitenorm(3).nodes; // => [-1.7320508075688772, 0, 1.7320508075688772]
```

## See Also

[`rootsHermite`](rootsHermite.md) uses the physicists' weight, and [`gaussHermiteIntegrate`](../g-h/gaussHermiteIntegrate.md) applies the nodes.
