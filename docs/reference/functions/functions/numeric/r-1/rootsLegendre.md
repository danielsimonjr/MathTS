# rootsLegendre

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/gauss-nodes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/gauss-nodes.ts)

**Surfaces:** functions export

**Usage**

```ts
rootsLegendre(n: number): RootsLegendreResult
```

<!-- END GENERATED -->

Gauss-Legendre quadrature nodes and weights on [-1, 1].

## Details

- `rootsLegendre(n)` returns the `n` nodes (ascending) and weights of the Gauss-Legendre rule: the roots of `P_n` refined by Newton from the asymptotic guess, with weights `2 / ((1 - x^2) P'_n(x)^2)` corrected in double-double at each node (about `1e-15` relative for `n` up to 64).

## Examples

### Basic Examples

```ts
rootsLegendre(4); // => { nodes: [-0.8611363115940526, -0.3399810435848563, 0.3399810435848563, 0.8611363115940526], weights: [0.3478548451374538, 0.6521451548625462, 0.6521451548625462, 0.3478548451374538] }
```

## See Also

[`rootsJacobi`](rootsJacobi.md) generalizes the alpha-beta weights, [`rootsChebyshevT`](rootsChebyshevT.md) is the Chebyshev case, and [`fixedQuad`](../f-1/fixedQuad.md) consumes a rule.
