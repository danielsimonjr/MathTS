# randomEffects

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mixed-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mixed-models.ts)

**Surfaces:** functions export

**Usage**

```ts
randomEffects(model: MixedModelLike): RandomEffectsResult
```

**See Also:** [`GeneralizedLinearMixedModel`](../g-k/GeneralizedLinearMixedModel.md) · [`LinearMixedModel`](../l/LinearMixedModel.md) · [`covarianceParameters`](../a-c/covarianceParameters.md) · [`fitglme`](../f/fitglme.md) · [`fitlme`](../f/fitlme.md) · [`fitlmematrix`](../f/fitlmematrix.md) · [`fixedEffects`](../f/fixedEffects.md)
<!-- END GENERATED -->

Random-effect estimates of a mixed model.

## Details

- `randomEffects(model)` reads the BLUPs of the mixed model (a `LinearMixedModel` or `GeneralizedLinearMixedModel` object) and returns `{ b, groups, names, stats }`: the estimate vector, the group of each effect, its name, and the per-effect inference entries (`group`, `name`, `estimate`, `se`, `tStat`, `df`, `pValue` with `lower` and `upper`).

## Examples

### Basic Examples

```ts
const m = LinearMixedModel([[1], [2], [3], [4]], [2, 3.9, 6, 8.2], ['a', 'a', 'b', 'b'], {});
randomEffects(m).groups; // => ['a', 'b']
```

## See Also

[`fixedEffects`](../f/fixedEffects.md) and [`covarianceParameters`](../a-c/covarianceParameters.md) read the other fitted parts.
