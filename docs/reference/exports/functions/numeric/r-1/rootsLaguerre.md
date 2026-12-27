# rootsLaguerre

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/weighted-gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/weighted-gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
rootsLaguerre(n: number, alpha = 0): GaussRule
```

**See Also:** [`gaussHermiteIntegrate`](../g-h/gaussHermiteIntegrate.md) · [`gaussLaguerreIntegrate`](../g-h/gaussLaguerreIntegrate.md) · [`rootsChebyshevC`](rootsChebyshevC.md) · [`rootsChebyshevT`](rootsChebyshevT.md) · [`rootsChebyshevU`](rootsChebyshevU.md) · [`rootsHermite`](rootsHermite.md) · [`rootsJacobi`](rootsJacobi.md)
<!-- END GENERATED -->

Gauss-Laguerre quadrature nodes.

## Details

- `rootsLaguerre(n)` returns `{ nodes, weights }` of the plain Laguerre rule for `f(x) e^(-x)` over `[0, Infinity)`, exact for polynomials up to degree `2n - 1`.

## Examples

### Basic Examples

Three analytic nodes:

```ts
rootsLaguerre(3).nodes; // => [0.4157745567834791, 2.294280360279042, 6.2899450829374794]
```

## See Also

[`gaussLaguerreIntegrate`](../g-h/gaussLaguerreIntegrate.md) applies them, and [`rootsGenlaguerre`](rootsGenlaguerre.md) adds the `x^alpha` weight.
