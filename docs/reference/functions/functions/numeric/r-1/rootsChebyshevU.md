# rootsChebyshevU

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/weighted-gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/weighted-gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
rootsChebyshevU(n: number): GaussRule
```

**See Also:** [`gaussHermiteIntegrate`](../g-h/gaussHermiteIntegrate.md) · [`gaussLaguerreIntegrate`](../g-h/gaussLaguerreIntegrate.md) · [`rootsChebyshevC`](rootsChebyshevC.md) · [`rootsChebyshevT`](rootsChebyshevT.md) · [`rootsHermite`](rootsHermite.md) · [`rootsJacobi`](rootsJacobi.md) · [`rootsLaguerre`](rootsLaguerre.md)
<!-- END GENERATED -->

Gauss-Chebyshev nodes (second kind).

## Details

- `rootsChebyshevU(n)` returns the nodes and `(pi / n) sin^2` weights of the second-kind rule for `f(x) sqrt(1 - x^2)` over `[-1, 1]`; the nodes are the roots of `U_n`.

## Examples

### Basic Examples

```ts
rootsChebyshevU(3).nodes; // => [-0.7071067811865475, 6.123233995736766e-17, 0.7071067811865476]
```

## See Also

[`rootsChebyshevT`](rootsChebyshevT.md) is the first-kind pair, and [`rootsChebys`](rootsChebys.md) the alias entry that carries both.
