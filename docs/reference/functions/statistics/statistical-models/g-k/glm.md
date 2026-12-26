# glm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/glm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/glm.ts)

**Surfaces:** functions export

**Usage**

```ts
glm(XInput: NativeMatrixInput<number[][]>, response: ScientificVector, opts: GlmOptions): GlmResult
```

**See Also:** [`glmfit`](glmfit.md)
<!-- END GENERATED -->

Generalized linear model fit with coefficient inference.

## Details

- `glm(X, response, opts)` requires `opts.family` (one of `'poisson'`, `'gamma'`, `'binomial'`, `'normal'`, `'gaussian'`, `'inversegaussian'`) and fits the IRLS maximum-likelihood coefficients of that error law with its canonical link.
- The result carries `coefficients`, `deviance`, and the inference statistics of the fit (per-coefficient standard errors, t/z statistics and p-values).

## Examples

### Basic Examples

```ts
const r = glm([[1], [2], [3], [4]], [0, 0, 1, 1], { family: 'binomial' });
Math.round(r.coefficients[1] * 1e6) / 1e6; // => 35.012146
```

## See Also

[`glmfit`](glmfit.md) is the MATLAB [`glmfit`](glmfit.md)-shaped version.
