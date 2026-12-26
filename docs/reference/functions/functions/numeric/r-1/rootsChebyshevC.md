# rootsChebyshevC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/weighted-gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/weighted-gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
rootsChebyshevC(n: number): GaussRule
```

**See Also:** [`gaussHermiteIntegrate`](../g-h/gaussHermiteIntegrate.md) · [`gaussLaguerreIntegrate`](../g-h/gaussLaguerreIntegrate.md) · [`rootsChebyshevT`](rootsChebyshevT.md) · [`rootsChebyshevU`](rootsChebyshevU.md) · [`rootsHermite`](rootsHermite.md) · [`rootsJacobi`](rootsJacobi.md) · [`rootsLaguerre`](rootsLaguerre.md)
<!-- END GENERATED -->

Gauss rule for the rational-weight Chebyshev polynomial.

## Details

- `rootsChebyshevC(n, beta)` returns `{ nodes, weights }` for the weight `((1 - x) / 2)^beta / sqrt(1 - x^2)`-style rule of the `C_n` family over `[-1, 1]`; the parameter `beta` shapes the edge singularity.

## Examples

### Basic Examples

Three nodes with a half-weight edge:

```ts
rootsChebyshevC(3, 0.5).nodes; // => [-1.7320508075688772, 0, 1.7320508075688772]
```

## See Also

[`rootsChebyshevT`](rootsChebyshevT.md) is the classic first-kind rule, and [`rootsJacobi`](rootsJacobi.md) the general asymmetry.
