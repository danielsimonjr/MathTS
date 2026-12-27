# fixedEffects

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mixed-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mixed-models.ts)

**Surfaces:** functions export

**Usage**

```ts
fixedEffects(model: MixedModelLike): FixedEffectsResult
```

**See Also:** [`GeneralizedLinearMixedModel`](../g-k/GeneralizedLinearMixedModel.md) · [`LinearMixedModel`](../l/LinearMixedModel.md) · [`covarianceParameters`](../a-c/covarianceParameters.md) · [`fitglme`](fitglme.md) · [`fitlme`](fitlme.md) · [`fitlmematrix`](fitlmematrix.md) · [`randomEffects`](../p-r/randomEffects.md)
<!-- END GENERATED -->

Fixed-effect estimates of a mixed model.

## Details

- `fixedEffects(model)` reads the fixed effects of the mixed model (a `LinearMixedModel` or `GeneralizedLinearMixedModel` object) and returns `{ beta, names, stats }`: the estimate vector, the term names, and the per-term inference entries (`name`, `estimate`, `se`, `tStat`, `df`, `pValue` with `lower` and `upper`).

## Examples

### Basic Examples

```ts
const m = LinearMixedModel([[1], [2], [3], [4]], [2, 3.9, 6, 8.2], ['a', 'a', 'b', 'b'], {});
fixedEffects(m).names; // => ['(Intercept)', 'x1']
```

## See Also

[`randomEffects`](../p-r/randomEffects.md) and [`covarianceParameters`](../a-c/covarianceParameters.md) read the random part.
