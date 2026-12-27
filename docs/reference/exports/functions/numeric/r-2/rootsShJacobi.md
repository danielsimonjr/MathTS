# rootsShJacobi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/shifted-gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/shifted-gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
rootsShJacobi(n: number, p: number, q: number): GaussRule
```

**See Also:** [`rootsChebys`](../r-1/rootsChebys.md) · [`rootsGegenbauer`](../r-1/rootsGegenbauer.md) · [`rootsGenlaguerre`](../r-1/rootsGenlaguerre.md) · [`rootsHermitenorm`](../r-1/rootsHermitenorm.md) · [`rootsShChebyt`](../r-1/rootsShChebyt.md) · [`rootsShChebyu`](rootsShChebyu.md) · [`rootsShLegendre`](rootsShLegendre.md)
<!-- END GENERATED -->

Shifted Jacobi rule
on [0, 1].

## Details

- `rootsShJacobi(n, p, q)` returns the nodes and weights of the shifted Jacobi rule `G_n^(p, q)` with weight `(1 - x)^(p - q) x^(q - 1)` on `[0, 1]`, the SciPy `roots_sh_jacobi` convention.

## Examples

### Basic Examples

Three nodes under the `p = 2, q = 3` weight:

```ts
rootsShJacobi(3, 3, 2).nodes; // => [0.17267316464601146, 0.5, 0.8273268353539885]
```

## See Also

[`rootsJacobi`](../r-1/rootsJacobi.md) is the [-1, 1] form, and [`rootsShLegendre`](rootsShLegendre.md) is the plain shifted weight.
