# rootsJacobi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/weighted-gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/weighted-gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
rootsJacobi(n: number, alpha: number, beta: number): GaussRule
```

**See Also:** [`gaussHermiteIntegrate`](../g-h/gaussHermiteIntegrate.md) · [`gaussLaguerreIntegrate`](../g-h/gaussLaguerreIntegrate.md) · [`rootsChebyshevC`](rootsChebyshevC.md) · [`rootsChebyshevT`](rootsChebyshevT.md) · [`rootsChebyshevU`](rootsChebyshevU.md) · [`rootsHermite`](rootsHermite.md) · [`rootsLaguerre`](rootsLaguerre.md)
<!-- END GENERATED -->

Gauss-Jacobi nodes on the beta-weighted interval.

## Details

- `rootsJacobi(n, alpha, beta)` returns `{ nodes, weights }` of the Jacobi polynomial `P_(alpha, beta)_n` rule for `f(x) (1 - x)^alpha (1 + x)^beta` over `[-1, 1]`; the Legendre, Chebyshev and Gegenbauer weights are its special cases.

## Examples

### Basic Examples

Symmetric weights with equal parameters:

```ts
rootsJacobi(3, 0.5, 0.5).nodes; // => [-0.7071067811865477, -1.348317467665882e-64, 0.7071067811865475]
```

## See Also

[`rootsLegendre`](rootsLegendre.md) is the plain case, and [`rootsGegenbauer`](rootsGegenbauer.md) fixes `alpha = beta`.
