# profileLikelihood

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/nonlinear-regression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/nonlinear-regression.ts)

**Surfaces:** functions export

**Usage**

```ts
profileLikelihood(mdl: NonLinearModel, coef: string | number, options: ProfileLikelihoodOptions = {}): ProfileLikelihoodResult
```

**See Also:** [`fitnlm`](../f-1/fitnlm.md) · [`nlinfit`](../n/nlinfit.md) · [`nlparci`](../n/nlparci.md) · [`nlpredci`](../n/nlpredci.md)
<!-- END GENERATED -->

Profile likelihood of a nonlinear regression coefficient (MATLAB `profileLikelihood`).

## Details

- `profileLikelihood(mdl, coef, options?)` re-estimates the other coefficients and the error variance at a grid of values of the named (or zero-based indexed) coefficient, returning `{ LV, PV, CI }` — the profile log-likelihood values, the coefficient values and the likelihood-ratio interval (an open side is `-Infinity`).
- The interval holds the values whose log-likelihood sits at most `chi2(1 - alpha) / 2` below the maximum; `options.alpha` (default `0.05`), `coefficientValues` and `scale` shape the grid.

## Examples

### Basic Examples

The interval brackets the coefficient estimate of the Michaelis-Menten fit:

```ts
const mdl = fitnlm([1, 2, 3, 4, 5], [2.9, 4.2, 4.8, 5.4, 5.6], 'b1*x/(b2+x)', [7, 1]);
profileLikelihood(mdl, 0).CI; // => [7.078238663007564, 7.6581947434326505]
```

## See Also

[`fitnlm`](../f-1/fitnlm.md) produces the model, and [`nlparci`](../n/nlparci.md) reads the Wald bands off the same fit.
