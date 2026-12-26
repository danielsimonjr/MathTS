# rootsHermite

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/weighted-gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/weighted-gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
rootsHermite(n: number): GaussRule
```

**See Also:** [`gaussHermiteIntegrate`](../g-h/gaussHermiteIntegrate.md) · [`gaussLaguerreIntegrate`](../g-h/gaussLaguerreIntegrate.md) · [`rootsChebyshevC`](rootsChebyshevC.md) · [`rootsChebyshevT`](rootsChebyshevT.md) · [`rootsChebyshevU`](rootsChebyshevU.md) · [`rootsJacobi`](rootsJacobi.md) · [`rootsLaguerre`](rootsLaguerre.md)
<!-- END GENERATED -->

Gauss-Hermite quadrature on the Hermite roots.

## Details

- `rootsHermite(n)` returns `{ nodes, weights }` for `exp(-x^2) f(x)` integration over the whole line: the Hermite roots with their statistical weights, exact for polynomials up to degree `2n - 1`.

## Examples

### Basic Examples

The three-point rule:

```ts
rootsHermite(3).nodes; // => [-1.224744871391589, 0, 1.224744871391589]
```

## See Also

[`gaussHermiteIntegrate`](../g-h/gaussHermiteIntegrate.md) applies these nodes to a function directly, and [`rootsLaguerre`](rootsLaguerre.md) is the half-line counterpart.
