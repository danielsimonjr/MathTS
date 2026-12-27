# gaussLaguerreIntegrate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/weighted-gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/weighted-gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
gaussLaguerreIntegrate(f: (x: number) => number, n: number): number
```

**See Also:** [`gaussHermiteIntegrate`](gaussHermiteIntegrate.md) · [`rootsChebyshevC`](../r-1/rootsChebyshevC.md) · [`rootsChebyshevT`](../r-1/rootsChebyshevT.md) · [`rootsChebyshevU`](../r-1/rootsChebyshevU.md) · [`rootsHermite`](../r-1/rootsHermite.md) · [`rootsJacobi`](../r-1/rootsJacobi.md) · [`rootsLaguerre`](../r-1/rootsLaguerre.md)
<!-- END GENERATED -->

Gauss-Laguerre quadrature with the exponential decay weight.

## Details

- `gaussLaguerreIntegrate(f, n)` approximates the integral over `[0, Infinity)` of `exp(-x) f(x)` with `n` Laguerre-node weights, exact for polynomials up to degree `2n - 1`.
- Only `f` is passed; the decay weight is part of the rule.

## Examples

### Basic Examples

Integrate `x^2 e^{-x}`, which equals `2`:

```ts
gaussLaguerreIntegrate((x) => x * x, 5); // => 2.0000000000000036
```

## See Also

[`gaussHermiteIntegrate`](gaussHermiteIntegrate.md) weights the whole line, and [`definiteIntegral`](../d/definiteIntegral.md) reaches `[0, Infinity)` with general integrands.
