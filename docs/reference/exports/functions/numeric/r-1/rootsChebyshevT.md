# rootsChebyshevT

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/weighted-gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/weighted-gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
rootsChebyshevT(n: number): GaussRule
```

**See Also:** [`gaussHermiteIntegrate`](../g-h/gaussHermiteIntegrate.md) · [`gaussLaguerreIntegrate`](../g-h/gaussLaguerreIntegrate.md) · [`rootsChebyshevC`](rootsChebyshevC.md) · [`rootsChebyshevU`](rootsChebyshevU.md) · [`rootsHermite`](rootsHermite.md) · [`rootsJacobi`](rootsJacobi.md) · [`rootsLaguerre`](rootsLaguerre.md)
<!-- END GENERATED -->

Gauss-Chebyshev nodes (first kind) and weights.

## Details

- `rootsChebyshev(n)` returns the `n` cosine nodes and equal weights `pi / n` of the first-kind Chebyshev rule for `f(x) / sqrt(1 - x^2)` over `[-1, 1]`; the nodes are the roots of `T_n`.

## Examples

### Basic Examples

Four cosine nodes:

```ts
rootsChebyshevT(4).nodes; // => [-0.9238795325112867, -0.3826834323650897, 0.38268343236508984, 0.9238795325112867]
```

## See Also

[`rootsChebys`](rootsChebys.md) is the combined alias entry, and [`clenshawCurtis`](../c-1/clenshawCurtis.md) uses the extrema instead of the roots.
