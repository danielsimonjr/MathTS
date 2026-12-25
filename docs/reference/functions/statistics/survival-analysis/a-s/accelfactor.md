# accelfactor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/survival-analysis/accelerated-life.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/survival-analysis/accelerated-life.ts)

**Surfaces:** functions export

**Usage**

```ts
accelfactor(model: AcceleratedLifeModel, useStress: StressInput, testStress: StressInput): number
```

**See Also:** [`distfcn`](distfcn.md) · [`fitacclife`](fitacclife.md) · [`meanfailtime`](meanfailtime.md)
<!-- END GENERATED -->

Acceleration factor between a use stress and a test stress of a fitted ALT model.

## Details

- `accelfactor(model, useStress, testStress)` is the life at the use stress over the life at the test stress; it is greater than 1 when the test stress accelerates failure.
- The model must be an `AcceleratedLifeModel` (a fit of `fitacclife`).

## Examples

### Basic Examples

```ts
const m = fitacclife([10, 12, 14, 100, 120, 140], [80, 80, 80, 40, 40, 40]);
accelfactor(m, 40, 80); // => 9.999999999999998
```

## See Also

{fitacclife@survival-analysis} fits the model; {meanfailtime@survival-analysis} gives the absolute times the factor scales.
