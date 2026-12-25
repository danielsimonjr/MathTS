# copulafit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/copulas/copula-fit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/copulas/copula-fit.ts)

**Surfaces:** functions export

**Usage**

```ts
copulafit(family: 'Gaussian', u: readonly ArrayLike<number>[], options?: CopulafitOptions): GaussianCopulaFit
copulafit(family: 't', u: readonly ArrayLike<number>[], options?: CopulafitOptions): StudentCopulaFit
copulafit(family: 'Clayton' | 'Frank' | 'Gumbel', u: readonly ArrayLike<number>[], options?: CopulafitOptions): ArchimedeanCopulaFit
```

<!-- END GENERATED -->

Maximum-likelihood copula fit of points in the unit cube.

## Details

- The coordinates must be uniform: apply each marginal law's distribution function (a fitted one, or the ranks over `n + 1`) before calling. For `family` 'Gaussian' the result carries the `rho` matrix; 't' adds `nu`; the Archimedean families give the single `param` — each with `paramci` limits (with `alpha`) and the `negativeLogLikelihood`.
- `method` shapes the t fit; for negative dependence the Clayton and Gumbel fits fall to the independence copula.

## Examples

### Basic Examples

```ts
const u = copularnd('Clayton', 2, 500, { seed: 1 });
const f = copulafit('Clayton', u);
f.paramci[0] < f.param && f.param < f.paramci[1]; // => true
```

## See Also

[`copulaparam`](copulaparam.md) reads the parameter from a rank correlation directly.
