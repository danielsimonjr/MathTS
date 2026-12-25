# meanfailtime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/survival-analysis/accelerated-life.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/survival-analysis/accelerated-life.ts)

**Surfaces:** functions export

**Usage**

```ts
meanfailtime(model: AcceleratedLifeModel, stress: StressInput): number
```

**See Also:** [`accelfactor`](accelfactor.md) · [`distfcn`](distfcn.md) · [`fitacclife`](fitacclife.md)
<!-- END GENERATED -->

Mean time to failure of a fitted ALT model at a stress level.

## Details

- `meanfailtime(model, stress)` is the mean `E[T | stress]` of the fitted lifetime law; a log-logistic law with `scale >= 1` gives `Infinity`.
- For the 'linear' stress model the stress may be a covariate vector.

## Examples

### Basic Examples

```ts
const m = fitacclife([10, 12, 14, 100, 120, 140], [80, 80, 80, 40, 40, 40]);
meanfailtime(m, 80); // => 12.012467962095565
```

## See Also

{accelfactor@survival-analysis} compares two stress levels; {fitacclife@survival-analysis} fits the model.
