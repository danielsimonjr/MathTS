# nlparci

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/nonlinear-regression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/nonlinear-regression.ts)

**Surfaces:** functions export

**Usage**

```ts
nlparci(beta: SplineVectorInput, resid: SplineVectorInput, options: NlparciOptions): [number, number][]
```

**See Also:** [`fitnlm`](../f-1/fitnlm.md) · [`nlinfit`](nlinfit.md) · [`nlpredci`](nlpredci.md) · [`profileLikelihood`](../p/profileLikelihood.md)
<!-- END GENERATED -->

Coefficient confidence intervals of a nonlinear regression (MATLAB `nlparci`).

## Details

- `nlparci(beta, resid, options)` builds the t-based `[lower, upper]` rows per coefficient from the covariance `options.covar` (or the Jacobian `options.jacobian`); `alpha` shifts the level from the `0.95` default.
- `NaN` residuals do not count against the degrees of freedom; the residual argument is the fit's `R` diag.

## Examples

### Basic Examples

Intervals of the line fit's coefficients:

```ts
const r = nlinfit([0, 1, 2, 3], [0, 1, 4, 9], (b, x) => b[0] * x + b[1], [1, 0]);
nlparci(r.beta, r.R, { covar: r.CovB }); // => [[0.2787634786478974, 5.721236521349491], [-6.090967365634035, 4.090967365639595]]
```

## See Also

[`nlpredci`](nlpredci.md) bounds predictions instead, and [`nlinfit`](nlinfit.md) produces the inputs.
