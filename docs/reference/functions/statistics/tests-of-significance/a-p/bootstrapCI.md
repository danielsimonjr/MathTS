# bootstrapCI

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/confidence-and-resampling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/confidence-and-resampling.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bootstrapCI(sample: ScientificVector | readonly ScientificVector[], statistic: (...samples: f64[][]) => f64, opts?: BootstrapCIOptions | BootstrapMethod): ConfidenceInterval
```

**See Also:** [`meanCI`](meanCI.md) · [`permutationTest`](permutationTest.md) · [`proportionCI`](proportionCI.md)
<!-- END GENERATED -->

Bootstrap confidence interval of an arbitrary statistic (the SciPy form).

## Details

- `bootstrapCI(sample, statistic, opts?)` supports the 'percentile' (default), 'basic' and 'BCa' methods, a `BootstrapMethod` instance, multi-sample and `paired` resampling, and `resamples` (default 1,000) with a `seed` for a deterministic run.

## Examples

### Basic Examples

```ts
bootstrapCI([1, 2, 3, 4, 5], (x) => x[0] * x[1], { seed: 1, resamples: 100 }); // => { estimate: 2, lower: 1, upper: 25, confidence: 0.95 }
```

## See Also

[`bootci`](../../matlab-fitting/b-w/bootci.md) is the MATLAB form; [`permutationTest`](permutationTest.md) permutes instead of resampling.
