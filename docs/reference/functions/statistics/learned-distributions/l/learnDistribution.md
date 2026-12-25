# learnDistribution

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/learned-distributions/learn-distribution.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/learned-distributions/learn-distribution.ts)

**Surfaces:** functions export

**Usage**

```ts
learnDistribution(examples: ArrayLike<number> | readonly (readonly number[])[], options?: LearnDistributionOptions): LearnedDistribution
```

<!-- END GENERATED -->

A distribution fitted to examples of one or more variables, with its density, a sampler and a rareness statistic.

## Details

- Fit one of five density models: a multivariate normal law (`'multinormal'`), a Gaussian mixture fitted by the EM algorithm (`'gaussianMixture'`; `components` defaults to the count with the least BIC), a Gaussian product kernel at every example (`'kernelDensity'`; `bandwidth` defaults to the Silverman rule), a tree of boxes with constant densities (`'decisionTree'`; `minLeaf`) and a table of equal bins (`'contingencyTable'`; `bins`, `smoothing` defaults to 1).
- Without a `method`, five-fold cross-validation selects the model with the largest likelihood of the examples a fold leaves out; `seed` (default 0) drives the folds and the mixture starts.
- The result carries `method`, `dimension`, `sampleCount`, `details` (the settings the fit used), `meanLogLikelihood`, `logpdf`/`pdf`, `mean`, `cov`, `entropy` (the mean of `-ln f` over 10,000 draws of the model, because no closed form exists), `sampleWith(rng, size)` and `rarerProbability(x, { samples, seed })`.

## Examples

### Basic Examples

```ts
const d = learnDistribution(
  [
    [0, 1],
    [1, 3],
    [2, 2],
  ],
  { method: 'multinormal' }
);
d.method; // => 'multinormal'
d.mean; // => [1, 2]
d.pdf([1, 2]); // => 0.27566444771089604
const d1 = learnDistribution([0, 1, 2, 3, 4, 5, 6]);
d1.method; // => 'kernelDensity'
d1.rarerProbability([3], { samples: 100 }); // => 1
```

## See Also

Cross-validated selection compares the same models [`fitdist`](../../named-distributions/b-h/fitdist.md) fits. [`rarerProbability`](../../distribution-api/l-t/rarerProbability.md) is the share-of-draws form of the same statistic; [`ksdensity`](../../smoothed-densities/k-m/ksdensity.md) smooths one variable.
