# glmfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/glm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/glm.ts)

**Surfaces:** functions export

**Usage**

```ts
glmfit(XInput: NativeMatrixInput<number[][]>, yInput: ScientificVector | readonly (readonly number[])[], distr?: GlmFamily, options?: GlmFitOptions): GlmFitResult
```

**See Also:** [`glm`](glm.md)
<!-- END GENERATED -->

MATLAB-shaped generalized linear model fit.

## Details

- `glmfit(X, y, distr?, options?)` fits the GLM of the design `X` (rows are observations) against the response `y` with family `distr` — a family name string (default `'normal'`; one of `'poisson'`, `'gamma'`, `'binomial'`, `'normal'`, `'gaussian'`, `'inversegaussian'`) — by iteratively reweighted least squares.
- The result is `{ b, dev, stats }`: `b` the coefficient vector (intercept first), `dev` the residual deviance, and `stats` with `beta`, `dfe`, `s`, `se`, `t`, `p`, `covb`, `coeffcorr`, `resid`, `link` and `family`.
- `options` follows `GlmFitOptions` (tolerance, iteration cap, link overrides).

## Examples

### Basic Examples

```ts
const r = glmfit([[1], [2], [3], [4]], [0, 0, 1, 1], 'binomial');
r.b[1]; // => 35.01214611668037
```

## See Also

[`glm`](glm.md) shares the IRLS machinery in the Mathematica-shaped result.
