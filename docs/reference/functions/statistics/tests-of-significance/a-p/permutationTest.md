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
