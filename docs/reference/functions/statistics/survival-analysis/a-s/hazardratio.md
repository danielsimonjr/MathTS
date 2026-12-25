# hazardratio

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/survival-analysis/cox-model.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/survival-analysis/cox-model.ts)

**Surfaces:** functions export

**Usage**

```ts
hazardratio(model: CoxModel, opts?: HazardRatioOptions): HazardRatioResult[]
hazardratio(model: CoxModel, x1: readonly number[], x2?: readonly number[], opts?: HazardRatioOptions): HazardRatioResult
```

**See Also:** [`coxModelFit`](coxModelFit.md) · [`coxphfit`](coxphfit.md) · [`fitcox`](fitcox.md)
<!-- END GENERATED -->

Hazard ratio and its confidence interval between two covariate profiles of a fitted Cox model.

## Details

- `hazardratio(model, x1, x2?, opts?)` compares profile `x1` against `x2` (default 0) and returns `{ ratio, logRatio, seLogRatio, ci, zStat, pValue }`; `hazardratio(model, contrast, opts?)` takes a contrast vector instead.
- `alpha` (default 0.05) sets the interval level; the ratio is `exp(beta . (x1 - x2))`.

## Examples

### Basic Examples

```ts
const m = fitcox(
  [
    [1, 0.2],
    [1, -0.5],
    [0, 1.1],
    [0, -0.3],
    [1, 0.8],
    [0, 0.4],
    [1, -1],
    [0, -0.7],
    [0, 0.1],
    [0, -1.2],
  ],
  [2, 3, 3, 5, 7, 8, 10, 12, 14, 16],
  { event: [1, 1, 1, 0, 1, 1, 0, 1, 1, 0] }
);
hazardratio(m, [1, 0], [0, 0]).ratio; // => 3.9820900770780807
hazardratio(m, [1, 0], [0, 0]).logRatio; // => 1.3818068264504617
```

## See Also

{fitcox@survival-analysis} fits the model; {coxModelFit@survival-analysis} carries `hazardRatios` directly.
