# dirichletPdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/multivariate-sampling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/multivariate-sampling.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
dirichletPdf(point: readonly number[] | ScientificVector, parameters: readonly number[] | ScientificVector): number
```

**See Also:** [`dirichletSample`](dirichletSample.md) · [`wishartSample`](../r-w/wishartSample.md)
<!-- END GENERATED -->

Dirichlet density at a point `x` on the simplex for concentrations `alpha` (`scipy.stats.dirichlet.pdf` parity).

## Details

- `pdf(x) = (1/B(α))·Π xᵢ^(αᵢ−1)` with `B(α) = ΠΓ(αᵢ)/Γ(Σα)`.
- `x` must have the same length as `alpha` and lie on the simplex (non-negative entries summing to 1).

## Examples

### Basic Examples

```ts
dirichletPdf([0.2, 0.3, 0.5], [1, 1, 1]); // => 2
```

## See Also

[`dirichletSample`](dirichletSample.md) draws from the same law.
