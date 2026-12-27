# fitacclife

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/survival-analysis/accelerated-life.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/survival-analysis/accelerated-life.ts)

**Surfaces:** functions export

**Usage**

```ts
fitacclife(times: readonly number[] | Float64Array, stress: readonly number[] | Float64Array | readonly (readonly number[])[], opts?: FitAccLifeOptions): AcceleratedLifeModel
```

**See Also:** [`accelfactor`](accelfactor.md) · [`distfcn`](distfcn.md) · [`meanfailtime`](meanfailtime.md)
<!-- END GENERATED -->

Parametric accelerated life (AFT) model fitted by right-censored maximum likelihood.

## Details

- `fitacclife(times, stress, opts?)` fits a lifetime law `distribution` whose scale depends on the stress through `stressModel`: 'arrhenius', 'inverse-power', 'exponential', 'eyring' or 'linear' (1 stress or an n x k matrix).
- `opts` takes `censoring` or `event`, `distribution`, `stressModel`, `maxIter` and `tol`; at least 3 strictly positive times are needed.

## Examples

### Basic Examples

```ts
const m = fitacclife([10, 12, 14, 100, 120, 140], [80, 80, 80, 40, 40, 40]);
meanfailtime(m, 80); // => 12.012467962095565
meanfailtime(m, 40); // => 120.12467962095565
```

## See Also

[`accelfactor`](accelfactor.md) reads the fitted stress effect; [`meanfailtime`](meanfailtime.md) predicts its mean; [`mle`](../../likelihood-estimation/m-p/mle.md) fits without a stress model.
