# distfcn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/survival-analysis/accelerated-life.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/survival-analysis/accelerated-life.ts)

**Surfaces:** functions export

**Usage**

```ts
distfcn(model: AcceleratedLifeModel | CoxModel | Distribution, fnType: DistFcnType, values: number, stressOrCovariates?: StressInput): number
distfcn(model: AcceleratedLifeModel | CoxModel | Distribution, fnType: DistFcnType, values: readonly number[], stressOrCovariates?: StressInput): number[]
```

**See Also:** [`accelfactor`](accelfactor.md) · [`fitacclife`](fitacclife.md) · [`meanfailtime`](meanfailtime.md)
<!-- END GENERATED -->

Evaluates a probability or reliability function of a fitted survival model or distribution.

## Details

- `fnType` is 'cdf', 'pdf', 'sf', 'survival', 'hazard', 'cumhazard', 'icdf' or 'quantile'; the result matches the shape of `values` (a number or an array).
- An `AcceleratedLifeModel` needs the `stressOrCovariates` stress; a `CoxModel` takes the covariate profile; a plain distribution takes none.

## Examples

### Basic Examples

```ts
const pd = fitdist([1, 2, 3, 4, 5], 'Normal');
distfcn(pd, 'cdf', 1); // => 0.10295160536603415
distfcn(normalDist(0, 1), 'sf', [0, 1]); // => [0.5, 0.15865525393145719]
```

## See Also

[`survivalModelFit`](survivalModelFit.md) fits the model that [`distfcn`](distfcn.md) reads; [`makedist`](../../likelihood-estimation/m-p/makedist.md) builds plain distributions.
