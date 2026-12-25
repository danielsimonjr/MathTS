# permutationTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/confidence-and-resampling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/confidence-and-resampling.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
permutationTest(samples: readonly ScientificVector[], statistic: (...samples: f64[][]) => f64, opts?: PermutationOptions | PermutationMethod): { statistic: f64; pValue: f64; }
permutationTest(sampleA: ScientificVector, sampleB: ScientificVector, statistic: (x: f64[], y: f64[]) => f64, opts?: PermutationOptions | PermutationMethod): { statistic: f64; pValue: f64; }
```

**See Also:** [`bootstrapCI`](bootstrapCI.md) · [`meanCI`](meanCI.md) · [`proportionCI`](proportionCI.md)
<!-- END GENERATED -->

Permutation test of an arbitrary statistic, by an exact or resampled permutation scheme.

## Details

- The two-sample signature `permutationTest(x, y, statistic, opts?)` and the multi-sample form `permutationTest([...], statistic, opts?)` both run; `permutationType` is 'independent', 'samples' or 'pairings', and the two-sample call needs two samples.
- `alternative` is 'two-sided', 'less' or 'greater', and `resamples` limits the permutations (a `PermutationMethod` instance works too); the statistic is recomputed on every permutation.

## Examples

### Basic Examples

```ts
permutationTest(
  [
    [1, 2, 3, 4],
    [7, 8, 9, 10],
  ],
  (x, y) => x[0] + y[0] - (x[1] + y[1]),
  { alternative: 'greater', seed: 1, resamples: 100 }
); // => { statistic: -2, pValue: 0.6732673267326733 }
```

## See Also

[`monteCarloTest`](../../distribution-api/l-t/monteCarloTest.md) simulates from a law instead; [`bootstrapCI`](bootstrapCI.md) resamples.
