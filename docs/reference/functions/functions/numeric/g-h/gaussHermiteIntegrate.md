# gaussHermiteIntegrate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/weighted-gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/weighted-gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
gaussHermiteIntegrate(f: (x: number) => number, n: number): number
```

**See Also:** [`gaussLaguerreIntegrate`](gaussLaguerreIntegrate.md) · [`rootsChebyshevC`](../r-1/rootsChebyshevC.md) · [`rootsChebyshevT`](../r-1/rootsChebyshevT.md) · [`rootsChebyshevU`](../r-1/rootsChebyshevU.md) · [`rootsHermite`](../r-1/rootsHermite.md) · [`rootsJacobi`](../r-1/rootsJacobi.md) · [`rootsLaguerre`](../r-1/rootsLaguerre.md)
<!-- END GENERATED -->

Gauss-Hermite quadrature with the exponential weight.

## Details

- `gaussHermiteIntegrate(f, n)` approximates the integral over the whole real line of `exp(-x^2) f(x)` with `n` nodes on the Hermite roots, exact for `f` a polynomial up to degree `2n - 1`.
- The function `f` alone is integrated; the weight `exp(-x^2)` is built into the nodes and weights.

## Examples

### Basic Examples

Integrate `x^2 e^{-x^2}`, which equals `sqrt(pi)/2` exactly for 5 points or more:

```ts
gaussHermiteIntegrate((x) => x * x, 5); // => 0.8862269254527579
Math.sqrt(Math.PI) / 2; // => 0.8862269254527579
```

## See Also

[`gaussLaguerreIntegrate`](gaussLaguerreIntegrate.md) carries the half-line weight, and [`gaussLegendre4`](gaussLegendre4.md) is the unweighted fixed rule.
